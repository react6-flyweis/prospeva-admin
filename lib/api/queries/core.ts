"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/lib/stores/auth";
import { endpoints, type AIAsk, type RecordQuery } from "../endpoints";
import { failedDelivery, type MailDelivery } from "../schemas";

/** Query keys in one place. Invalidate `qk.module(slug)` to refresh everything for a screen. */
export const qk = {
  me: ["me"] as const,
  shell: ["shell"] as const,
  overview: ["overview"] as const,
  aiScreen: ["aiScreen"] as const,
  search: (q: string) => ["search", q] as const,
  viewAsUser: (q: string) => ["viewAsUser", q] as const,
  module: (slug: string) => ["module", slug] as const,
  screen: (slug: string) => ["module", slug, "screen"] as const,
  records: (slug: string, q: RecordQuery = {}) => ["module", slug, "records", q] as const,
  record: (slug: string, ref: string) => ["module", slug, "record", ref] as const,
  /** Under the Feature Controls module key, so a module refresh reloads the sheet too. */
  fcWorkspace: (serviceRef: string) => ["module", "feature-controls", "workspace", serviceRef] as const,
  fcLookup: (q: string) => ["module", "feature-controls", "lookup", q] as const,
};

// ---------------------------------------------------------------- reads

export const useMe = () => useQuery({ queryKey: qk.me, queryFn: endpoints.me, staleTime: 5 * 60_000 });
/** Shell data (nav badges, notifications, environment). Refreshed every minute. */
export const useShell = () => useQuery({ queryKey: qk.shell, queryFn: endpoints.shell, refetchInterval: 60_000 });
export const useOverview = () => useQuery({ queryKey: qk.overview, queryFn: endpoints.overview });
export const useAIScreen = (enabled = true) =>
  useQuery({ queryKey: qk.aiScreen, queryFn: endpoints.aiScreen, enabled, staleTime: 10 * 60_000 });

export const useScreen = (slug: string | null | undefined) =>
  useQuery({ queryKey: qk.screen(slug ?? ""), queryFn: () => endpoints.screen(slug!), enabled: !!slug });

export const useModuleRecords = (slug: string, query: RecordQuery = {}, options: { enabled?: boolean } = {}) =>
  useQuery({
    queryKey: qk.records(slug, query),
    queryFn: () => endpoints.records(slug, query),
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
  });

export const useRecord = (slug: string | undefined, ref: string | undefined, enabled = true) =>
  useQuery({ queryKey: qk.record(slug ?? "", ref ?? ""), queryFn: () => endpoints.record(slug!, ref!), enabled: enabled && !!slug && !!ref });

export const useSearch = (q: string) =>
  useQuery({ queryKey: qk.search(q), queryFn: () => endpoints.search(q), enabled: q.length >= 2, staleTime: 60_000 });

export const useViewAsUserSearch = (q: string) =>
  useQuery({ queryKey: qk.viewAsUser(q), queryFn: () => endpoints.viewAsUserSearch(q), enabled: q.length >= 2 });

// ---------------------------------------------------------------- auth

export const errorToast = (e: Error) => toast.error(e.message);

/** Stores the session from MFA verify or the demo workspace. */
export function useStartSession() {
  const signIn = useAuth((s) => s.signIn);
  const client = useQueryClient();
  return ({ accessToken, staff }: { accessToken: string; staff: Parameters<typeof signIn>[1] }) => {
    client.clear();
    signIn(accessToken, staff);
  };
}

/** Step 1: password → challenge token. Errors show inline on the form. */
export const useSignin = () =>
  useMutation({ mutationFn: (v: { identifier: string; password: string }) => endpoints.signin(v.identifier, v.password) });

/** Step 2: authenticator code → session. */
export function useVerifyMfa() {
  const start = useStartSession();
  return useMutation({
    mutationFn: (v: { challengeToken: string; code: string }) => endpoints.verifyMfa(v.challengeToken, v.code),
    onSuccess: start,
  });
}

export function useStartDemo() {
  const start = useStartSession();
  return useMutation({ mutationFn: endpoints.startDemo, onSuccess: start });
}

export function useSignOut() {
  const signOut = useAuth((s) => s.signOut);
  const client = useQueryClient();
  return () => {
    // End the server session too; the local sign-out doesn't wait for it.
    endpoints.signout().catch(() => {});
    signOut();
    client.clear();
  };
}

/** Demo acting role or reset: every screen may change, so refetch everything. */
export function useDemoAction() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (v: { kind: "role"; role: string } | { kind: "reset" }) => (v.kind === "role" ? endpoints.demoActingRole(v.role) : endpoints.demoReset()),
    onSuccess: (r) => {
      toast.success(r.message);
      return client.invalidateQueries();
    },
    onError: errorToast,
  });
}

/** Top bar refresh: stamps the refresh on the server (`POST /refresh`), then refetches every screen. */
export function useRefreshData() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: endpoints.refresh,
    onSuccess: (r) => {
      toast.success(r.data.label || r.message || "Refreshed.");
      return client.invalidateQueries();
    },
    onError: errorToast,
  });
}

/** Leaves the demo: ends it on the server, then signs out here. */
export function useDemoExit() {
  const signOut = useAuth((s) => s.signOut);
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => endpoints.demoExit().catch(() => null),
    onSettled: () => {
      signOut();
      client.clear();
    },
  });
}

// ---------------------------------------------------------------- generic list and write (area screens)

/**
 * A list for an area screen. `key` goes under the module key so writes on that screen refresh it.
 * `fetch` is an `endpoints.*` function; paging is 1-based.
 */
export function useApiList<T>(slug: string, key: string, fetch: (page: number) => Promise<T>, page = 1, enabled = true) {
  return useQuery({ queryKey: ["module", slug, key, page], queryFn: () => fetch(page), placeholderData: keepPreviousData, enabled });
}

/** A read with no paging (detail, summary). */
export function useApiRead<T>(slug: string, key: readonly unknown[], fetch: () => Promise<T>, enabled = true) {
  return useQuery({ queryKey: ["module", slug, ...key], queryFn: fetch, enabled });
}

/**
 * Runs one write (`() => endpoints.x(...)`) for an area screen: toasts the server's message, refreshes the
 * screen. Errors toast unless `inlineErrors` (forms and dialogs show them themselves).
 */
export function useApiWrite(slug: string, opts: { inlineErrors?: boolean } = {}) {
  const invalidate = useInvalidateModule();
  return useMutation({
    mutationFn: (call: () => Promise<{ status: number; message: string; data: unknown }>) => call(),
    onSuccess: (r) => {
      // Invitations are saved even when their email fails; say so instead of "sent".
      const failed = failedDelivery(r.data);
      if (failed) toast.error(deliveryMessage(failed));
      else toast.success(doneMessage(r, "Done."));
      return invalidate(slug);
    },
    onError: opts.inlineErrors ? undefined : errorToast,
  });
}

// ---------------------------------------------------------------- writes

/** After any write: refresh the screen, shell badges and overview. */
export function useInvalidateModule() {
  const client = useQueryClient();
  return (slug: string) =>
    Promise.all([
      client.invalidateQueries({ queryKey: qk.module(slug) }),
      client.invalidateQueries({ queryKey: qk.shell }),
      client.invalidateQueries({ queryKey: qk.overview }),
    ]);
}

export const deliveryMessage = (d: MailDelivery) =>
  `Saved, but the email${d.to ? ` to ${d.to}` : ""} was not sent${d.reason ? `: ${d.reason}` : "."}`;

/** 202 means the server queued the change for a second approver. */
export const doneMessage = (r: { status: number; message: string }, fallback: string) =>
  r.status === 202 ? r.message || "Sent for approval. A second approver must confirm it." : r.message || fallback;

export function useRecordAction() {
  const invalidate = useInvalidateModule();
  return useMutation({
    mutationFn: (v: { module: string; reference: string; action: string; label: string; note?: string }) =>
      endpoints.recordAction(v.module, v.reference, v.action, v.note ? { note: v.note } : {}),
    onSuccess: (r, v) => {
      toast.success(doneMessage(r, `${v.label}: done.`));
      return invalidate(v.module);
    },
    onError: errorToast,
  });
}

export function useScreenAction() {
  const invalidate = useInvalidateModule();
  return useMutation({
    mutationFn: (v: { module: string; action: string; label: string; route?: string; body?: Record<string, unknown> }) =>
      v.route ? endpoints.route(v.route, v.body) : endpoints.screenAction(v.module, v.action, v.body),
    onSuccess: (r, v) => {
      toast.success(doneMessage(r, `${v.label}: done.`));
      return invalidate(v.module);
    },
    onError: errorToast,
  });
}

export function useToggle() {
  const invalidate = useInvalidateModule();
  return useMutation({
    mutationFn: (v: { module: string; key: string; enabled: boolean; label: string }) => endpoints.toggle(v.module, v.key, v.enabled),
    onSuccess: (r, v) => {
      toast.success(doneMessage(r, `${v.label}: ${v.enabled ? "on" : "off"}`));
      return invalidate(v.module);
    },
    onError: errorToast,
  });
}

/** Each ask is saved as a thread, so the ProspevaAI screen's thread list refreshes. */
export function useAIAsk() {
  const invalidate = useInvalidateModule();
  return useMutation({ mutationFn: (body: AIAsk) => endpoints.aiAsk(body), onSuccess: () => invalidate("prospeva-ai") });
}
