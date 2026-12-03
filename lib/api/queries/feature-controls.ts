"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { endpoints, type FcRequestBody } from "../endpoints";
import { errorToast, qk, useInvalidateModule } from "./core";

// Feature Controls → Configure sheet.

export const useFcWorkspace = (serviceRef: string | null | undefined) =>
  useQuery({ queryKey: qk.fcWorkspace(serviceRef ?? ""), queryFn: () => endpoints.fcWorkspace(serviceRef!), enabled: !!serviceRef });

export const useFcLookup = (q: string) =>
  useQuery({ queryKey: qk.fcLookup(q), queryFn: () => endpoints.fcLookup(q), enabled: q.length >= 2, staleTime: 30_000 });

/**
 * Save or submit a Configure request. With no `reference` it creates one (Save draft, or create and
 * submit with `submit`); with one it edits the draft, or submits it with the edits applied first.
 * Errors are not toasted: the sheet shows them inline, with the missing fields marked.
 */
export function useFcSaveRequest() {
  const invalidate = useInvalidateModule();
  return useMutation({
    mutationFn: (v: { serviceRef: string; reference?: string; body: FcRequestBody; submit: boolean }) => {
      if (!v.reference) return endpoints.fcCreateRequest(v.serviceRef, { ...v.body, ...(v.submit ? { submit: true } : {}) });
      return v.submit ? endpoints.fcSubmitRequest(v.reference, v.body) : endpoints.fcUpdateRequest(v.reference, v.body);
    },
    onSuccess: (r, v) => {
      const ref = r.data.reference;
      toast.success(r.message && r.message !== "OK" ? r.message : v.submit ? `${ref} sent for independent review.` : `Draft ${ref} saved.`);
      return invalidate("feature-controls");
    },
  });
}

export function useFcDiscardRequest() {
  const invalidate = useInvalidateModule();
  return useMutation({
    mutationFn: (ref: string) => endpoints.fcDeleteRequest(ref),
    onSuccess: (_r, ref) => {
      toast.success(`Draft ${ref} discarded.`);
      return invalidate("feature-controls");
    },
    onError: errorToast,
  });
}
