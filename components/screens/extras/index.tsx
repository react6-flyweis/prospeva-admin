"use client";

import type { ComponentType } from "react";
import type { Screen } from "@/lib/api/schemas";
import { ApprovalExtras } from "./approvals";
import { AuditLogExtras } from "./audit-log";
import { EmployersExtras } from "./employers";
import { ReportsExtras } from "./reports";
import { RolesAccessExtras } from "./roles-access";
import { SettingsExtras } from "./settings";

type Extra = {
  component: ComponentType<{ screen: Screen }>;
  /** Screen action keys these panels handle with their own forms; the action strip leaves them out. */
  handles?: string[];
};

/** Panels shown under a generic screen, by API slug: the screen's own routes beyond records and actions. */
export const SCREEN_EXTRAS: Record<string, Extra> = {
  approvals: { component: ApprovalExtras },
  "audit-log": { component: AuditLogExtras, handles: ["verifySignature", "requestExport"] },
  "roles-access": { component: RolesAccessExtras, handles: ["invite", "reviewPermissions", "revokeSession"] },
  settings: { component: SettingsExtras, handles: ["manageNotifications", "configureIntegrations", "reviewLimits"] },
  employers: { component: EmployersExtras },
  reports: { component: ReportsExtras, handles: ["runReport", "scheduleDelivery", "governedExport"] },
};
