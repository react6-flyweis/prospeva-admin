import { z } from "zod";

// Response schemas for the Admin Control API (/api/v1/adminControl).
// Built from live Render responses (Dec 2026); the backend's Postman collection for this API was not shared.
// Objects are non-strict (extra fields are dropped), optional where the backend omits them.

const scalar = z.union([z.string(), z.number(), z.boolean(), z.null()]);
/** Optional text the API sometimes sends as null. */
const optText = z
  .string()
  .nullish()
  .transform((v) => v ?? undefined);
/** An array that drops items not matching `item` instead of failing (e.g. audit-log metrics arrive as raw Mongoose internals). */
const lenientArray = <T extends z.ZodTypeAny>(item: T) =>
  z
    .array(z.unknown())
    .default([])
    .transform((xs) => xs.flatMap((x) => {
      const r = item.safeParse(x);
      return r.success ? [r.data as z.output<T>] : [];
    }));

// ---------------------------------------------------------------- auth

/** The signed-in staff member (`/auth/me`, `/auth/mfa/verify`, `/demo/start`). */
export const staffSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  initials: z.string().optional(),
  username: z.string().optional(),
  email: z.string().default(""),
  team: z.string().optional(),
  roleName: z.string().optional(),
  displayRole: z.string().optional(),
  scope: z.string().optional(),
  permissions: z.array(z.string()).default([]),
  isDemo: z.boolean().default(false),
});
export type Staff = z.infer<typeof staffSchema>;

/** Step 1 of sign-in. The success shape was never captured, so only the challenge token is required. */
export const signinChallengeSchema = z.object({ challengeToken: z.string().min(1) });

/** Step 2 of sign-in (and `/demo/start`): the access token and the staff member. */
export const sessionTokenSchema = z.object({
  accessToken: z.string().min(1),
  expiresAt: z.string().optional(),
  staff: staffSchema,
});

export const meSchema = z.object({
  staff: staffSchema,
  session: z.object({ demo: z.boolean().default(false), expiresAt: z.string().optional() }).partial().default({}),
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
  banner: z.string().optional(),
});
export type Shell = z.infer<typeof shellSchema>;

// ---------------------------------------------------------------- screens

export const metricSchema = z.object({
  label: z.string(),
  value: z.coerce.string(),
  sublabel: z.string().optional(),
});
export type Metric = z.infer<typeof metricSchema>;

export const actionFieldSchema = z.object({
  key: z.string(),
  label: z.string(),
  required: z.boolean().default(false),
  type: z.string().optional(),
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
  target: z.string().optional(),
  route: z.string().optional(),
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
  tableTitle: z.string().optional(),
  exportName: z.string().optional(),
});
export type TableConfig = z.infer<typeof tableConfigSchema>;

/** GET /<slug>: everything a screen needs except its rows. */
export const screenSchema = z.object({
  key: z.string(),
  slug: z.string(),
  title: z.string(),
  subtitle: z.string().default(""),
  section: z.string().default(""),
  badge: z.number().nullable().default(null),
  notice: z.string().optional(),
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
  id: z.string().optional(),
  reference: z.string(),
  title: optText.transform((v) => v ?? ""),
  status: optText,
  severity: optText,
  group: z.string().nullable().optional(),
  cells: z.record(scalar).default({}),
  enabled: z.boolean().optional(),
  isOpen: z.boolean().default(false),
  updatedAt: z.string().optional(),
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

export const paginatedSchema = <T extends z.ZodTypeAny>(item: T) =>
  z.object({
    docs: z.array(item),
    totalDocs: z.number().default(0),
    page: z.number().default(1),
    totalPages: z.number().default(1),
  });
export type RecordPage = { docs: ControlRecord[]; totalDocs: number; page: number; totalPages: number };

/** GET /<slug>/records/:ref */
export const recordDetailSchema = z.object({
  record: controlRecordSchema,
  sections: z
    .array(z.object({ title: z.string().default(""), fields: z.array(z.object({ label: z.string(), value: scalar })).default([]) }))
    .default([]),
  detail: z.record(z.unknown()).default({}),
  timeline: z
    .array(z.object({ at: z.string().optional(), by: z.string().optional(), action: z.string().default(""), note: z.string().optional() }))
    .default([]),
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
        status: z.string().optional(),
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
  capability: z.string().optional(),
  threadId: z.string().optional(),
});
export type AIAnswer = z.infer<typeof aiAnswerSchema>;

/** Write responses vary per action; accept any payload. */
export const anySchema = z.unknown();
