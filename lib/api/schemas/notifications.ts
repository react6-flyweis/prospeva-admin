import { z } from "zod";
import { optText, text } from "./shared";

// Staff notifications (Render, Dec 2026). `link` is a screen slug.

export const notificationSchema = z.object({
  id: z.string(),
  title: text,
  body: text,
  link: optText,
  level: text,
  read: z.boolean().default(false),
  createdAt: optText,
});
export type StaffNotification = z.infer<typeof notificationSchema>;
export const notificationsSchema = z.object({ unread: z.number().default(0), notifications: z.array(notificationSchema).default([]) });

/** GET /tablePreferences/:slug: a staff member's saved columns and page size for one screen's table. */
export const tablePreferencesSchema = z.object({
  module: text,
  group: text,
  visibleColumns: z.array(z.string()).default([]),
  rowsPerPage: z.number().optional(),
  customized: z.boolean().default(false),
});
export type TablePreferences = z.infer<typeof tablePreferencesSchema>;
