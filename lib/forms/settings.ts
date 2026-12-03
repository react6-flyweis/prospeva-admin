import { z } from "zod";

// Settings forms.

/** The signed-in staff's own alert choices (PUT /settings/notifications/personal); applies at once. */
export const personalNotificationsSchema = z.object({
  inApp: z.boolean(),
  email: z.boolean(),
  sms: z.boolean(),
  events: z.record(z.boolean()),
});
export type PersonalNotificationsValues = z.infer<typeof personalNotificationsSchema>;
