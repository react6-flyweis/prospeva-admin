"use client";

import type { ComponentType } from "react";
import type { Screen } from "@/lib/api/schemas";
import { ApprovalExtras } from "./approvals";

type Extra = {
  component: ComponentType<{ screen: Screen }>;
  /** Screen action keys these panels handle with their own forms; the action strip leaves them out. */
  handles?: string[];
};

/** Panels shown under a generic screen, by API slug: the screen's own routes beyond records and actions. */
export const SCREEN_EXTRAS: Record<string, Extra> = {
  approvals: { component: ApprovalExtras },
};
