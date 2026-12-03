"use client";

import type { ComponentType } from "react";
import type { ControlRecord } from "@/lib/api/schemas";
import { ApprovalDetailView } from "./approval-detail";
import { AuditEventDetailView } from "./audit-event-detail";
import { RoleDetailView } from "./role-detail";
import { VasSessionDetailView } from "./vas-session-detail";

/**
 * Record sheet bodies for lists whose rows have their own detail route (not /<slug>/records/:ref).
 * They replace the generic details and row actions.
 */
export const RECORD_DETAILS: Record<string, ComponentType<{ record: ControlRecord }>> = {
  approvals: ApprovalDetailView,
  "audit-log": AuditEventDetailView,
  "roles-access": RoleDetailView,
  "view-as-user": VasSessionDetailView,
};
