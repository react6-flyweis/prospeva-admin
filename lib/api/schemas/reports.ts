import { z } from "zod";
import { listPageSchema, optText, text } from "./shared";

// Reports: runs, delivery schedules and governed exports. Built from live Render responses (Dec 2026).

/** Runs, schedules and exports share one record shape, told apart by `kind`. */
export const reportJobSchema = z.object({
  reference: z.string(),
  kind: text,
  reportKey: text,
  reportName: text,
  format: text,
  status: text,
  frequency: optText,
  recipients: z.array(z.string()).default([]),
  enabled: z.boolean().default(true),
  nextRunAt: optText,
  rowCount: z.number().optional(),
  approvalRef: optText,
  purpose: optText,
  requestedBy: text,
  createdAt: optText,
  /** Runs only: the generated file. */
  content: z.string().optional(),
});
export type ReportJob = z.infer<typeof reportJobSchema>;
export const reportJobsSchema = listPageSchema(reportJobSchema);

/** POST /reports/run and GET /reports/runs/:ref */
export const reportRunSchema = z.object({ run: reportJobSchema });
