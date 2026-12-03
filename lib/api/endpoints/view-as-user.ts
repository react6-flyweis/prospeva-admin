"use client";

import { request } from "../client";
import { anySchema, vasHistorySchema, vasSessionDetailSchema, vasViewSchema } from "../schemas";
import { data, enc } from "./core";

/** View as User: session detail, the masked view itself, ending a session, and asking for temporary elevated access. */
export const viewAsUserEndpoints = {
  /** Opens an audited read-only session (15 minutes); no password is asked of the user. */
  startVasSession: (body: { targetType: string; targetRef: string; reason: string; caseRef: string }) =>
    request("POST", "/view-as-user/sessions", { schema: anySchema, body }),
  vasSession: (ref: string) => data(request("GET", `/view-as-user/sessions/${enc(ref)}`, { schema: vasSessionDetailSchema })),
  vasView: (ref: string) => data(request("GET", `/view-as-user/sessions/${enc(ref)}/view`, { schema: vasViewSchema })),
  endVasSession: (ref: string) => request("POST", `/view-as-user/sessions/${enc(ref)}/end`, { schema: anySchema, body: {} }),
  /** Goes to approval (role elevation policy); the session stays read-only until approved. */
  requestVasElevation: (body: { sessionRef: string; reason: string; minutes: number }) =>
    request("POST", "/view-as-user/elevation-requests", { schema: anySchema, body }),
  vasHistory: (p: number) => data(request("GET", "/view-as-user/history", { schema: vasHistorySchema, query: { page: p } })),
};
