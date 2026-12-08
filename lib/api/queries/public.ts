"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { endpoints, type AccessRequestBody, type RegisterBody } from "../endpoints";

// Signed-out screens. Errors show inline on each form, so these mutations don't toast them.

/** Polls until the API answers: the QA backend can take a minute to wake up. */
export const useHealth = () =>
  useQuery({ queryKey: ["public", "health"], queryFn: endpoints.health, retry: 6, retryDelay: 5_000, staleTime: 5 * 60_000 });

/** Sign-in page copy. The page keeps its built-in text until (or unless) this arrives. */
export const useLanding = () => useQuery({ queryKey: ["public", "landing"], queryFn: endpoints.landing, staleTime: 30 * 60_000, retry: 1 });

export const useCreateAccessRequest = () => useMutation({ mutationFn: (v: AccessRequestBody) => endpoints.createAccessRequest(v) });
export const useAccessRequestStatus = () => useMutation({ mutationFn: (q: { reference?: string; email?: string }) => endpoints.accessRequestStatus(q) });
export const useUpdateAccessRequest = () =>
  useMutation({ mutationFn: (v: { ref: string; body: Partial<AccessRequestBody> & { resumeCode: string } }) => endpoints.updateAccessRequest(v.ref, v.body) });
export const useSubmitAccessRequest = () =>
  useMutation({ mutationFn: (v: { ref: string; resumeCode: string }) => endpoints.submitAccessRequest(v.ref, v.resumeCode) });

/** Checked as the user types (the caller debounces); an empty name isn't sent. */
export const useUsernameAvailability = (username: string) =>
  useQuery({ queryKey: ["public", "username", username], queryFn: () => endpoints.usernameAvailability(username), enabled: username.length > 0, staleTime: 60_000 });

export const useAcceptInvitation = () => useMutation({ mutationFn: (ref: string) => endpoints.acceptInvitation(ref) });
export const useRegister = () => useMutation({ mutationFn: (v: RegisterBody) => endpoints.register(v) });
export const useVerifyEmail = () => useMutation({ mutationFn: (v: { identifier: string; code: string }) => endpoints.verifyEmail(v.identifier, v.code) });
export const useResendCode = () => useMutation({ mutationFn: (identifier: string) => endpoints.resendCode(identifier) });
