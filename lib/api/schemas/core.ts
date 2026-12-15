import { z } from "zod";
import { lenientArray, optText, scalar } from "./shared";
import { connectedControlSchema } from "./workspace";

// Response schemas for the Admin Control API (/api/v1/adminControl).
// Built from live Render responses (Dec 2026); the backend's Postman collection for this API was not shared.
// Objects are non-strict (extra fields are dropped), optional where the backend omits them.

// ---------------------------------------------------------------- auth

/** The signed-in staff member (`/auth/me`, `/auth/mfa/verify`, `/demo/start`). */
export const staffSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  initials: optText,
  username: optText,
  email: z.string().default(""),
  team: optText,
  roleName: optText,
  displayRole: optText,
  scope: optText,
  permissions: z.array(z.string()).default([]),
  isDemo: z.boolean().default(false),
});
export type Staff = z.infer<typeof staffSchema>;

/**
 * Step 1 of sign-in: a `challengeToken` for the authenticator code, or an `enrollmentToken` when the
 * account has no authenticator yet (set one up first).
 */
export const signinChallengeSchema = z
  .object({ challengeToken: optText, enrollmentToken: optText, mfaRequired: z.boolean().optional() })
  .refine((v) => v.challengeToken || v.enrollmentToken, "The sign-in response had no challenge or enrollment token.");
export type SigninChallenge = z.infer<typeof signinChallengeSchema>;

/** Step 2 of sign-in (and `/demo/start`): the access token and the staff member. */
export const sessionTokenSchema = z.object({
  accessToken: z.string().min(1),
  expiresAt: optText,
  staff: staffSchema,
});

export const meSchema = z.object({
  staff: staffSchema,
  session: z.object({ demo: z.boolean().default(false), expiresAt: optText }).partial().default({}),
  permissions: z.array(z.string()).default([]),
});
export type Me = z.infer<typeof meSchema>;

// ---------------------------------------------------------------- shell

export const navItemSchema = z.object({
  key: z.string(),
  slug: z.string(),
  label: z.string(),
  badge: z.number().nullable().default(null),
});

/** Top-level app data: brand, status, nav badges, notifications, footer. */
export const shellSchema = z.object({
  secureWorkspace: z.object({ label: z.string().default(""), sublabel: z.string().default("") }).default({}),
  status: z.object({ label: z.string().default(""), online: z.boolean().default(true) }).default({}),
  notifications: z.object({ unread: z.number().default(0) }).default({}),
  nav: z.array(z.object({ section: z.string(), items: z.array(navItemSchema).default([]) })).default([]),
  footer: z.object({ environment: z.string().default("") }).partial().default({}),
  banner: optText,
  /** Only in demo sessions: the notice, the acting role (maker-checker uses a separate identity per role) and exit. */
  demoBar: z
    .object({
      label: z.string().default("Demo"),
      notice: z.string().default(""),
      actingRoles: z.array(z.string()).default([]),
      actingRole: optText,
      exit: z.object({ label: z.string().default("Exit demo") }).partial().nullish(),
    })
    .nullish(),
});
export type Shell = z.infer<typeof shellSchema>;

// ---------------------------------------------------------------- screens

export const metricSchema = z.object({
  label: z.string(),
  value: z.coerce.string(),
  sublabel: optText,
});
export type Metric = z.infer<typeof metricSchema>;

export const actionFieldSchema = z.object({
  key: z.string(),
  label: z.string(),
  required: z.boolean().default(false),
  type: optText,
  options: z.array(z.string()).optional(),
});
export type ActionField = z.infer<typeof actionFieldSchema>;

/**
 * A screen-level button. `kind` says how to run it:
 * link → go to `target`; ai → ask ProspevaAI; route → call `route` ("METHOD /path");
 * handler / workflow (or none) → POST /<slug>/actions/:key, workflow with `fields` in the body.
 */
export const screenActionSchema = z.object({
  key: z.string(),
  label: z.string(),
  primary: z.boolean().default(false),
  kind: z.string().nullable().default(null),
  target: optText,
  route: optText,
  fields: z.array(actionFieldSchema).default([]),
  requiresApproval: z.boolean().default(false),
});
export type ScreenAction = z.infer<typeof screenActionSchema>;

export const screenToggleSchema = z.object({
  key: z.string(),
  label: z.string(),
  sublabel: z.string().default(""),
  enabled: z.boolean(),
  locked: z.boolean().default(false),
});
export type ScreenToggle = z.infer<typeof screenToggleSchema>;

export const tableColumnSchema = z.object({ key: z.string(), label: z.string() });
export type TableColumn = z.infer<typeof tableColumnSchema>;

export const tableConfigSchema = z.object({
  columns: z.array(tableColumnSchema).default([]),
  statuses: z.array(z.string()).default([]),
  tableTitle: optText,
  exportName: optText,
});
export type TableConfig = z.infer<typeof tableConfigSchema>;

/** GET /<slug>: everything a screen needs except its rows. */
export const screenSchema = z.object({
  key: z.string(),
  /** Missing on some screens (Applications); `endpoints.screen` fills it from the requested slug. */
  slug: z.string().default(""),
  title: z.string(),
  subtitle: z.string().default(""),
  section: z.string().default(""),
  badge: z.number().nullable().default(null),
  notice: optText,
  metrics: lenientArray(metricSchema),
  actions: z.array(screenActionSchema).default([]),
  toggles: z.array(screenToggleSchema).default([]),
  /** Screen-specific blocks; shapes vary. */
  panels: z.record(z.unknown()).default({}),
  table: tableConfigSchema.nullable().default(null),
  /** Extra tables on the screen, keyed by group (rows come from /records?group=<key>). */
  groups: z.record(tableConfigSchema).nullable().default(null),
  /** "cards" or "table". Sent by aws-dev only; see CARD_SCREENS in module-screen. */
  layout: z.enum(["cards", "table"]).optional(),
  /** Approvals: who must sign off on each kind of change. */
  policies: z.array(z.object({ key: z.string(), title: z.string(), label: z.string().default("") })).default([]),
  /** Choices some screens send for their own forms (Reports: frequencies, datasets). */
  frequencies: z.array(z.string()).optional(),
  datasets: z.array(z.string()).optional(),
  /** Applications: rows per status and the approval rule, sent instead of metrics and panels (see `endpoints.screen`). */
  counts: z
    .record(z.unknown())
    .nullish()
    // Account Restrictions also sends a text `summary` here; only the numbers are counts.
    .transform((c) => Object.fromEntries(Object.entries(c ?? {}).filter((e): e is [string, number] => typeof e[1] === "number"))),
  rule: optText,
});
export type Screen = z.infer<typeof screenSchema>;

// ---------------------------------------------------------------- records

/** A row button, already filtered by the server for the row's status and the signed-in role. */
export const rowActionSchema = z.object({
  key: z.string(),
  label: z.string(),
  requiresNote: z.boolean().default(false),
  requiresApproval: z.boolean().default(false),
  /** The status the row moves to, if any. */
  to: z.string().nullable().default(null),
});
export type RowAction = z.infer<typeof rowActionSchema>;

export const controlRecordSchema = z
  .object({
  /** Missing on some detail responses; the reference stands in. */
  id: optText,
  reference: z.string(),
  title: optText.transform((v) => v ?? ""),
  status: optText,
  severity: optText,
  group: z.string().nullable().optional(),
  cells: z.record(scalar).default({}),
  enabled: z.boolean().optional(),
  isOpen: z.boolean().default(false),
  updatedAt: optText,
  actions: z.array(rowActionSchema).default([]),
  /** Routing details (Payment Rails, aws-dev only). */
  route: z.record(z.unknown()).optional(),
  })
  .transform((r) => ({ ...r, id: r.id ?? r.reference }));

/** A row plus the screen slug it belongs to (added by the endpoint, so the sheet knows where to call). */
export type ControlRecord = z.output<typeof controlRecordSchema> & {
  module: string;
  /** False for lists with no detail route (approvals queue, audit events…). */
  hasDetail: boolean;
};

export type RecordPage = { docs: ControlRecord[]; totalDocs: number; page: number; totalPages: number };

/** GET /<slug>/records/:ref */
export const recordDetailSchema = z.object({
  record: controlRecordSchema,
  sections: z
    .array(z.object({ title: z.string().default(""), fields: z.array(z.object({ label: z.string(), value: scalar })).default([]) }))
    .default([]),
  detail: z.record(z.unknown()).default({}),
  timeline: z
    .array(z.object({ at: optText, by: optText, action: z.string().default(""), note: optText }))
    .default([]),
  /** Buttons that open the screen's workspace for this record (timeline, evidence, controlled action). */
  connectedControls: lenientArray(connectedControlSchema),
});
export type RecordDetail = Omit<z.output<typeof recordDetailSchema>, "record"> & { record: ControlRecord };

// ---------------------------------------------------------------- overview

const rowsBlock = z.object({ rows: z.array(z.record(scalar)).default([]) }).default({});

export const overviewSchema = screenSchema.extend({
  moneyMovement: z
    .object({
      processedLabel: z.string().default("Processed value"),
      processedValue: z.string(),
      change: z.string().default(""),
      mix: z.array(z.object({ label: z.string(), pct: z.number() })).default([]),
    })
    .optional(),
  latestTransactions: rowsBlock,
  approvalQueue: rowsBlock,
  railHealth: z
    .object({ rails: z.array(z.object({ name: z.string(), status: z.string(), success: z.string().default(""), description: z.string().default("") })).default([]) })
    .default({}),
});
export type Overview = z.infer<typeof overviewSchema>;

// ---------------------------------------------------------------- search, AI, view as user

export const searchResultSchema = z.object({
  results: z
    .array(
      z.object({
        type: z.string().default(""),
        reference: z.string(),
        title: z.string().default(""),
        subtitle: z.string().default(""),
        status: optText,
        screen: z.string(),
      }),
    )
    .default([]),
});
export type SearchResult = z.infer<typeof searchResultSchema>;

export const viewAsUserSearchSchema = z.object({
  results: z
    .array(z.object({ targetType: z.string().default(""), targetRef: z.string(), targetName: z.string().default(""), detail: z.string().default("") }))
    .default([]),
});
export type ViewAsUserSearch = z.infer<typeof viewAsUserSearchSchema>;

export const copilotSchema = z.object({
  title: z.string().default("ProspevaAI"),
  heading: z.string().default(""),
  body: z.string().default(""),
  capabilities: z
    .array(z.object({ key: z.string(), title: z.string(), description: z.string().default(""), available: z.boolean().default(true) }))
    .default([]),
});
export const aiScreenSchema = screenSchema.extend({ copilot: copilotSchema.default({}) });
export type AIScreenData = z.infer<typeof aiScreenSchema>;

export const aiAnswerSchema = z.object({
  answer: z.string(),
  capability: optText,
  threadId: optText,
});
export type AIAnswer = z.infer<typeof aiAnswerSchema>;

/** Write responses vary per action; accept any payload. */
export const anySchema = z.unknown();
