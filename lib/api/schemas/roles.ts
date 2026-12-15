import { z } from "zod";
import { arrayPageSchema, listPageSchema, optText, text } from "./shared";

// Roles & Access: roles, staff, invitations, sessions and access requests. Built from live Render responses (Dec 2026).

export const staffMemberSchema = z.object({
  id: z.string(),
  fullName: text,
  username: text,
  email: text,
  team: text,
  roleKey: text,
  displayRole: text,
  status: z.string().default("Active"),
  mfaEnrolled: z.boolean().optional(),
  isDemo: z.boolean().optional(),
});
export type StaffMember = z.infer<typeof staffMemberSchema>;
export const staffPageSchema = listPageSchema(staffMemberSchema);

/** GET /roles-access/roles/:key */
export const roleDetailSchema = z.object({
  role: z
    .object({ key: z.string(), title: text, status: text, cells: z.record(z.unknown()).default({}), permissions: z.array(z.string()).default([]), modules: z.array(z.string()).default([]), privileged: z.boolean().default(false) })
    .passthrough(),
  permissionDetail: z.array(z.object({ permission: text, description: text })).default([]),
  members: z.array(staffMemberSchema).default([]),
});

/** GET /roles-access/permissions: what each permission means and which role has it. */
export const permissionMatrixSchema = z.object({
  permissions: z.record(z.string()).default({}),
  roles: z
    .array(z.object({ key: z.string(), name: text, privileged: z.boolean().default(false), approvalRights: text, grants: z.record(z.boolean()).default({}) }))
    .default([]),
  principle: optText,
});
export type PermissionMatrix = z.infer<typeof permissionMatrixSchema>;

export const staffInvitationSchema = z.object({
  reference: z.string(),
  email: text,
  recipientName: text,
  roleKey: text,
  roleName: text,
  scope: text,
  status: text,
  expiresAt: optText,
  issuedBy: optText,
});
export type StaffInvitation = z.infer<typeof staffInvitationSchema>;
export const staffInvitationPageSchema = listPageSchema(staffInvitationSchema);

export const staffSessionSchema = z.object({
  sid: z.string(),
  staff: text,
  username: text,
  demo: z.boolean().optional(),
  ip: optText,
  createdAt: optText,
  lastSeenAt: optText,
  expiresAt: optText,
  current: z.boolean().default(false),
});
export type StaffSession = z.infer<typeof staffSessionSchema>;
export const staffSessionsSchema = arrayPageSchema("sessions", staffSessionSchema);

/** Sign-up requests waiting for an administrator (never captured live with rows; fields from the sign-up body). */
export const accessRequestSchema = z
  .object({ reference: z.string(), fullName: optText, email: optText, username: optText, team: optText, status: text, createdAt: optText })
  .passthrough();
export type AccessRequest = z.infer<typeof accessRequestSchema>;
export const accessRequestPageSchema = listPageSchema(accessRequestSchema);

/** Invite and resend answer with `delivery` (Dec 2026): whether the email actually went out. */
export const mailDeliverySchema = z.object({
  emailSent: z.boolean(),
  to: optText,
  provider: optText,
  code: optText,
  reason: optText,
});
export type MailDelivery = z.infer<typeof mailDeliverySchema>;

/** The failed delivery in a write's `data`, if there is one. */
export function failedDelivery(data: unknown): MailDelivery | null {
  const r = z.object({ delivery: mailDeliverySchema }).safeParse(data);
  return r.success && !r.data.delivery.emailSent ? r.data.delivery : null;
}

/** GET /roles-access/mail-status and /sms-status: `{ mail: {...} }` / `{ sms: {...} }`. Only the mail shape has been seen. */
export const channelStatusSchema = (channel: "mail" | "sms") =>
  z.record(z.unknown()).transform((d) => {
    const inner = d[channel];
    return (inner && typeof inner === "object" ? inner : d) as Record<string, unknown>;
  });
