"use client";

import { request } from "../client";
import { anySchema, notificationsSchema, tablePreferencesSchema } from "../schemas";
import { data, enc } from "./core";

/** Per-staff data: notifications, and table preferences saved on the server so they follow the user between browsers. */
export const staffEndpoints = {
  notifications: () => data(request("GET", "/notifications", { schema: notificationsSchema })),
  readNotification: (id: string) => request("POST", `/notifications/${enc(id)}/read`, { schema: anySchema, body: {} }),
  readAllNotifications: () => request("POST", "/notifications/readAll", { schema: anySchema, body: {} }),
  tablePreferences: (slug: string, group?: string) =>
    data(request("GET", `/tablePreferences/${enc(slug)}`, { schema: tablePreferencesSchema, query: { group } })),
  saveTablePreferences: (slug: string, body: { visibleColumns: string[]; rowsPerPage: number; group?: string }) =>
    request("PUT", `/tablePreferences/${enc(slug)}`, { schema: anySchema, body }),
  resetTablePreferences: (slug: string, group?: string) =>
    request("DELETE", `/tablePreferences/${enc(slug)}`, { schema: anySchema, query: { group } }),
};
