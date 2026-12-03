"use client";

import { request } from "../client";
import {
  accessRequestPageSchema,
  anySchema,
  permissionMatrixSchema,
  roleDetailSchema,
  staffInvitationPageSchema,
  staffPageSchema,
  staffSessionsSchema,
} from "../schemas";
import { data, enc } from "./core";

const post = (path: string, body: Record<string, unknown> = {}) => request("POST", path, { schema: anySchema, body });
const page = (p: number) => ({ page: p, limit: 10 });

/** Roles & Access (admin permission). Every change is audited; some go to approval. */
export const rolesEndpoints = {
  roleDetail: (key: string) => data(request("GET", `/roles-access/roles/${enc(key)}`, { schema: roleDetailSchema })),
  reviewRole: (key: string, note: string) => post(`/roles-access/roles/${enc(key)}/review`, { note }),
  permissionMatrix: () => data(request("GET", "/roles-access/permissions", { schema: permissionMatrixSchema })),

  staff: (p: number) => data(request("GET", "/roles-access/staff", { schema: staffPageSchema, query: page(p) })),
  suspendStaff: (id: string, reason: string) => post(`/roles-access/staff/${enc(id)}/suspend`, { reason }),
  reinstateStaff: (id: string, reason: string) => post(`/roles-access/staff/${enc(id)}/reinstate`, { reason }),
  revokeStaff: (id: string, reason: string) => post(`/roles-access/staff/${enc(id)}/revoke`, { reason }),
  changeStaffRole: (id: string, roleKey: string, reason: string) => post(`/roles-access/staff/${enc(id)}/role`, { roleKey, reason }),

  staffInvitations: (p: number) => data(request("GET", "/roles-access/invitations", { schema: staffInvitationPageSchema, query: page(p) })),
  inviteStaff: (body: Record<string, unknown>) => post("/roles-access/invitations", body),
  resendInvitation: (ref: string) => post(`/roles-access/invitations/${enc(ref)}/resend`),
  revokeInvitation: (ref: string) => post(`/roles-access/invitations/${enc(ref)}/revoke`),

  staffSessions: () => data(request("GET", "/roles-access/sessions", { schema: staffSessionsSchema })),
  revokeSession: (sid: string, reason: string) => post(`/roles-access/sessions/${enc(sid)}/revoke`, { reason }),

  accessRequests: (p: number) => data(request("GET", "/roles-access/access-requests", { schema: accessRequestPageSchema, query: page(p) })),
  approveAccessRequest: (ref: string, body: { roleKey: string; scope: string; note: string }) => post(`/roles-access/access-requests/${enc(ref)}/approve`, body),
  rejectAccessRequest: (ref: string, note: string) => post(`/roles-access/access-requests/${enc(ref)}/reject`, { note }),
  returnAccessRequest: (ref: string, note: string) => post(`/roles-access/access-requests/${enc(ref)}/return`, { note }),
};
