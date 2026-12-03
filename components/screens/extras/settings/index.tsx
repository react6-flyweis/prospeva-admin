"use client";

import { NotificationsPanel } from "./notifications";
import { PartnerRequestsPanel } from "./partner-requests";
import { PlatformLimitsPanel } from "./platform-limits";

/** Under the settings records: limits, notifications, integrations and partner configuration requests. */
export function SettingsExtras() {
  return (
    <div className="grid gap-3.5">
      <PlatformLimitsPanel />
      <NotificationsPanel />
      <PartnerRequestsPanel />
    </div>
  );
}
