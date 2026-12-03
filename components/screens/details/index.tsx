"use client";

import type { ComponentType } from "react";
import type { ControlRecord } from "@/lib/api/schemas";

/**
 * Record sheet bodies for lists whose rows have their own detail route (not /<slug>/records/:ref).
 * They replace the generic details and row actions.
 */
export const RECORD_DETAILS: Record<string, ComponentType<{ record: ControlRecord }>> = {
};
