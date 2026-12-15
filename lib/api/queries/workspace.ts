"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { endpoints, type WsRequestBody, type WsRequestFilters } from "../endpoints";
import { errorToast, useInvalidateModule } from "./core";

// Workspace side sheet (any generic screen). Keys sit under the screen's module key, so
// useInvalidateModule(slug) reloads the sheet along with the screen.

export const wsKeys = {
  all: (screen: string) => ["module", screen, "workspace"] as const,
  actions: (screen: string) => ["module", screen, "workspace", "actions"] as const,
  sheet: (screen: string, action: string, record?: string) => ["module", screen, "workspace", "sheet", action, record ?? ""] as const,
  lookup: (screen: string, action: string, q: string, extra: Record<string, string>) => ["module", screen, "workspace", "lookup", action, q, extra] as const,
  requests: (screen: string, f: WsRequestFilters) => ["module", screen, "workspace", "requests", f] as const,
};

/** Action keys the screen's workspace takes; buttons and row actions with these keys open the sheet. */
export const useWorkspaceActionKeys = (screen: string | undefined) =>
  useQuery({
    queryKey: wsKeys.actions(screen ?? ""),
    queryFn: () => endpoints.workspaceActionKeys(screen!),
    enabled: !!screen,
    staleTime: 10 * 60_000,
    select: (keys) => new Set(keys),
  });

/** The sheet for one action (and record). Off until an action is known. */
export const useWorkspace = (screen: string | undefined, action: string | undefined, record?: string) =>
  useQuery({
    queryKey: wsKeys.sheet(screen ?? "", action ?? "", record),
    queryFn: () => endpoints.workspace(screen!, action!, record),
    enabled: !!screen && !!action,
    placeholderData: keepPreviousData,
  });

/** "Find a record". An empty query returns the first records; `extra` adds screen filters (Ledger `transaction`). */
export const useWorkspaceLookup = (screen: string, action: string, q: string, enabled = true, extra: Record<string, string> = {}) =>
  useQuery({
    queryKey: wsKeys.lookup(screen, action, q, extra),
    queryFn: () => endpoints.workspaceLookup(screen, q, action, extra),
    enabled: enabled && !!action,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });

export const useWorkspaceRequests = (screen: string, f: WsRequestFilters = {}, enabled = true) =>
  useQuery({
    queryKey: wsKeys.requests(screen, f),
    queryFn: () => endpoints.workspaceRequests(screen, f),
    enabled,
    placeholderData: keepPreviousData,
  });

/** "Run local scenario check". Nothing is saved, so nothing is refreshed; the sheet shows the result. */
export const useWorkspaceCheck = () => useMutation({ mutationFn: (v: { screen: string; body: WsRequestBody }) => endpoints.workspaceCheck(v.screen, v.body) });

/**
 * Save or send a request. With no `reference` it creates one (with `submit`, also sends it); with one it
 * saves the edits, then submits when asked. Errors are left to the form, which marks `data.missing`.
 */
export function useWorkspaceSave() {
  const invalidate = useInvalidateModule();
  return useMutation({
    mutationFn: async (v: { screen: string; reference?: string; body: WsRequestBody; submit: boolean }) => {
      if (!v.reference) return endpoints.workspaceCreateRequest(v.screen, { ...v.body, ...(v.submit ? { submit: true } : {}) });
      if (!v.submit) return endpoints.workspaceUpdateRequest(v.screen, v.reference, v.body);
      // Submit takes no body: save the edits first.
      if (Object.keys(v.body).length) await endpoints.workspaceUpdateRequest(v.screen, v.reference, v.body);
      return endpoints.workspaceSubmitRequest(v.screen, v.reference);
    },
    onSuccess: (r, v) => {
      const ref = r.data.request.reference;
      toast.success(r.message && r.message !== "OK" ? `${ref}: ${r.message}` : v.submit ? `${ref} sent for review.` : `Draft ${ref} saved.`);
      // A submitted request also opens an approval.
      return Promise.all([invalidate(v.screen), v.submit && invalidate("approvals")]);
    },
    // A failed send may still have saved the draft (create + submit), so refresh the list either way.
    onError: (_e, v) => invalidate(v.screen),
  });
}

export function useWorkspaceDiscard() {
  const invalidate = useInvalidateModule();
  return useMutation({
    mutationFn: (v: { screen: string; reference: string }) => endpoints.workspaceDeleteRequest(v.screen, v.reference),
    onSuccess: (_r, v) => {
      toast.success(`Draft ${v.reference} discarded.`);
      return invalidate(v.screen);
    },
    onError: errorToast,
  });
}
