import { z } from "zod";
import { lenientArray, optText } from "./shared";
import { connectedControlSchema } from "./workspace";

// Employer & business approvals (/applications). The screen and rows are generic (counts and rule: see `endpoints.screen`).

const applicationCheckSchema = z.object({ key: z.string(), label: z.string().default(""), passed: z.boolean().default(false), note: optText });
const applicationDocumentSchema = z.object({ name: z.string(), status: z.string().default("") });
const historyItemSchema = z.object({ at: optText, by: optText, action: optText, note: optText }).passthrough();

/** GET /applications/records/:ref */
export const applicationDetailSchema = z.object({
  application: z.object({
    reference: z.string(),
    title: z.string().default(""),
    kind: optText,
    businessType: optText,
    contact: optText,
    contactEmail: optText,
    contactPhone: optText,
    licenseNumber: optText,
    location: optText,
    employeesCount: z.number().nullish(),
    submitted: optText,
    status: z.string().default(""),
    portalUserId: optText,
    documents: lenientArray(applicationDocumentSchema),
    checks: lenientArray(applicationCheckSchema),
    decision: z.record(z.unknown()).nullish(),
    history: lenientArray(historyItemSchema),
  }),
  connectedControls: lenientArray(connectedControlSchema),
});
export type ApplicationDetail = z.infer<typeof applicationDetailSchema>;

/** GET /applications/portal-candidates: portal users an application can be linked to. */
export const portalCandidatesSchema = z.object({
  candidates: lenientArray(z.object({ userId: z.string(), userType: optText, name: z.string().default(""), email: optText, verified: z.boolean().optional() })),
});
export type PortalCandidate = z.infer<typeof portalCandidatesSchema>["candidates"][number];
