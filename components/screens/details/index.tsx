"use client";

import type { ComponentType } from "react";
import type { ControlRecord } from "@/lib/api/schemas";
import { ApplicationDetailView } from "./application-detail";
import { ApprovalDetailView } from "./approval-detail";
import { AuditEventDetailView } from "./audit-event-detail";
import { RoleDetailView } from "./role-detail";
import { VasSessionDetailView } from "./vas-session-detail";

/**
 * Record sheet bodies for rows whose detail isn't the generic /<slug>/records/:ref shape (applications) or has its own route.
 * They replace the generic details and row actions.
 */
export const RECORD_DETAILS: Record<string, ComponentType<{ record: ControlRecord }>> = {
  applications: ApplicationDetailView,
  approvals: ApprovalDetailView,
  "audit-log": AuditEventDetailView,
  "roles-access": RoleDetailView,
  "view-as-user": VasSessionDetailView,
};
