"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/lib/stores/auth";
import { endpoints, type AIAsk, type RecordQuery } from "./endpoints";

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

const errorToast = (e: Error) => toast.error(e.message);

/** Stores the session from MFA verify or the demo workspace. */
function useStartSession() {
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

// ---------------------------------------------------------------- writes

/** After any write: refresh the screen, shell badges and overview. */
function useInvalidateModule() {
  const client = useQueryClient();
  return (slug: string) =>
    Promise.all([
      client.invalidateQueries({ queryKey: qk.module(slug) }),
      client.invalidateQueries({ queryKey: qk.shell }),
      client.invalidateQueries({ queryKey: qk.overview }),
    ]);
}

/** 202 means the server queued the change for a second approver. */
const doneMessage = (r: { status: number; message: string }, fallback: string) =>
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

export const useAIAsk = () => useMutation({ mutationFn: (body: AIAsk) => endpoints.aiAsk(body) });
