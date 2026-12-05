"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ControlRecord } from "@/lib/api/schemas";

/** What the workspace sheet is open for: a screen, one of its action keys, and the record if any. */
export type WorkspaceTarget = { screen: string; action: string; record?: string };

export type AIRequest = { prompt?: string; capability?: string; context?: string; label?: string };

type UIState = {
  /** Sidebar groups the user collapsed (persisted). */
  collapsed: Record<string, boolean>;
  toggleGroup: (group: string) => void;

  /** Record shown in the detail sheet, and the row action to preselect (from a card button). */
  record: ControlRecord | null;
  recordAction?: string;
  openRecord: (record: ControlRecord, action?: string) => void;
  closeRecord: () => void;

  /** Feature Controls service whose Configure sheet is open (the card's row). */
  configure: ControlRecord | null;
  openConfigure: (record: ControlRecord) => void;
  closeConfigure: () => void;

  /** Workspace side sheet (review requests). Opens over the record sheet. */
  workspace: (WorkspaceTarget & { id: number }) | null;
  workspaceOpens: number;
  openWorkspace: (target: WorkspaceTarget) => void;
  closeWorkspace: () => void;

  /** ProspevaAI sheet. `id` changes per open so the sheet resets. */
  ai: { open: boolean; request?: AIRequest; id: number };
  openAI: (request?: AIRequest) => void;
  setAIOpen: (open: boolean) => void;
};

export const useUI = create<UIState>()(
  persist(
    (set) => ({
      collapsed: {},
      toggleGroup: (group) => set((s) => ({ collapsed: { ...s.collapsed, [group]: !s.collapsed[group] } })),

      record: null,
      openRecord: (record, action) => set({ record, recordAction: action }),
      closeRecord: () => set({ record: null, recordAction: undefined }),

      configure: null,
      openConfigure: (configure) => set({ configure }),
      closeConfigure: () => set({ configure: null }),

      workspace: null,
      workspaceOpens: 0,
      // `id` changes per open so the sheet starts fresh.
      openWorkspace: (target) => set((s) => ({ workspace: { ...target, id: s.workspaceOpens + 1 }, workspaceOpens: s.workspaceOpens + 1 })),
      closeWorkspace: () => set({ workspace: null }),

      ai: { open: false, id: 0 },
      openAI: (request) => set((s) => ({ ai: { open: true, request, id: s.ai.id + 1 } })),
      setAIOpen: (open) => set((s) => ({ ai: { ...s.ai, open } })),
    }),
    {
      name: "prospeva-admin-ui",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ collapsed: s.collapsed }),
    },
  ),
);
