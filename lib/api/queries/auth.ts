"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { endpoints } from "../endpoints";
import { useStartSession } from "./core";

// Staff account. Errors show inline on each form, so these mutations don't toast them.

export const useForgotPassword = () => useMutation({ mutationFn: (identifier: string) => endpoints.forgotPassword(identifier) });
export const useResetPassword = () => useMutation({ mutationFn: (v: { identifier: string; code: string; newPassword: string }) => endpoints.resetPassword(v) });

export const useChangePassword = () =>
  useMutation({
    mutationFn: (v: { currentPassword: string; newPassword: string }) => endpoints.changePassword(v),
    onSuccess: (r) => void toast.success(r.message || "Password changed."),
  });

export const useAuthSessions = (enabled = true) => useQuery({ queryKey: ["authSessions"], queryFn: endpoints.authSessions, enabled });

export const useMfaEnrollStart = () => useMutation({ mutationFn: (enrollmentToken: string) => endpoints.mfaEnrollStart(enrollmentToken) });

/** Confirms the first code. If the server returns a session, the user is signed in; otherwise they sign in again. */
export function useMfaEnrollConfirm() {
  const start = useStartSession();
  return useMutation({
    mutationFn: (v: { enrollmentToken: string; code: string }) => endpoints.mfaEnrollConfirm(v.enrollmentToken, v.code),
    onSuccess: (session) => {
      if (session) start(session);
    },
  });
}
