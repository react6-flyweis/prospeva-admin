"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { endpoints, type RegisterQuery, type RestrictionRequestBody } from "../endpoints";
import { errorToast, useInvalidateModule } from "./core";

// Account Restrictions. Keys sit under the module key, so any write refreshes the whole screen.

const SLUG = "account-restrictions";
export const restrictionKeys = {
  // Not "screen": the page head caches the generic screen payload under that key.
  screen: ["module", SLUG, "area-screen"] as const,
  options: (userType: string) => ["module", SLUG, "options", userType] as const,
  register: (q: RegisterQuery) => ["module", SLUG, "register", q] as const,
  history: ["module", SLUG, "history"] as const,
};

export const useRestrictionScreen = () => useQuery({ queryKey: restrictionKeys.screen, queryFn: endpoints.restrictionScreen });

export const useRestrictionOptions = (userType: string) =>
  useQuery({ queryKey: restrictionKeys.options(userType), queryFn: () => endpoints.restrictionOptions(userType), enabled: !!userType, staleTime: 5 * 60_000 });

export const useRestrictionRegister = (q: RegisterQuery) =>
  useQuery({ queryKey: restrictionKeys.register(q), queryFn: () => endpoints.restrictionRegister(q), placeholderData: keepPreviousData });

export const useRestrictionHistory = () => useQuery({ queryKey: restrictionKeys.history, queryFn: endpoints.restrictionHistory });

/** Errors are shown on the form (400 lists `data.missing`), so they are not toasted. */
export function useCreateRestriction() {
  const invalidate = useInvalidateModule();
  return useMutation({
    mutationFn: (body: RestrictionRequestBody) => endpoints.createRestriction(body),
    onSuccess: (r) => {
      toast.success(r.message || `${r.data.restriction.reference} sent for independent review.`);
      return invalidate(SLUG);
    },
  });
}

export function useReviewRestriction() {
  const invalidate = useInvalidateModule();
  return useMutation({
    mutationFn: (v: { ref: string; decision: "approve" | "reject"; note: string }) => endpoints.reviewRestriction(v.ref, { decision: v.decision, note: v.note }),
    onSuccess: (r) => {
      toast.success(r.message || "Decision recorded.");
      return invalidate(SLUG);
    },
    onError: errorToast,
  });
}

export function useRestoreRestriction() {
  const invalidate = useInvalidateModule();
  return useMutation({
    mutationFn: (v: { ref: string; reason: string; evidenceRef?: string }) => endpoints.restoreRestriction(v.ref, { reason: v.reason, evidenceRef: v.evidenceRef }),
    onSuccess: (r) => {
      toast.success(r.message || "Restoration request sent for review.");
      return invalidate(SLUG);
    },
    onError: errorToast,
  });
}
