"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Staff } from "@/lib/api/schemas";

type AuthState = {
  token: string | null;
  user: Staff | null;
  signIn: (token: string, user: Staff) => void;
  signOut: () => void;
};

/** Access token + signed-in staff member, persisted to localStorage. */
export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      signIn: (token, user) => set({ token, user }),
      signOut: () => set({ token: null, user: null }),
    }),
    // v2: Admin Control staff accounts. Tokens from the old /api/v1/admin sign-in don't work here, so v1 state is dropped.
    { name: "prospeva-admin-auth", version: 2, migrate: () => ({ token: null, user: null }), storage: createJSONStorage(() => localStorage) },
  ),
);
