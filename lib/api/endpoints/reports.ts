"use client";

import { request } from "../client";
import { anySchema, exportFileSchema, reportJobsSchema, reportRunSchema } from "../schemas";
import { data, enc } from "./core";

const page = (p: number) => ({ query: { page: p } });

/** Reports: run a report (the file comes back in the run), schedule deliveries, and request governed exports. */
export const reportsEndpoints = {
  runReport: (body: { reportKey: string; format: string }) => request("POST", "/reports/run", { schema: reportRunSchema, body }),
  reportRuns: (p: number) => data(request("GET", "/reports/runs", { schema: reportJobsSchema, ...page(p) })),
  reportRun: (ref: string) => data(request("GET", `/reports/runs/${enc(ref)}`, { schema: reportRunSchema })),
  reportSchedules: (p: number) => data(request("GET", "/reports/schedules", { schema: reportJobsSchema, ...page(p) })),
  scheduleReport: (body: { reportKey: string; frequency: string; recipients: string[]; format: string }) =>
    request("POST", "/reports/schedules", { schema: anySchema, body }),
  pauseSchedule: (ref: string) => request("POST", `/reports/schedules/${enc(ref)}/pause`, { schema: anySchema, body: {} }),
  resumeSchedule: (ref: string) => request("POST", `/reports/schedules/${enc(ref)}/resume`, { schema: anySchema, body: {} }),
  deleteSchedule: (ref: string) => request("DELETE", `/reports/schedules/${enc(ref)}`, { schema: anySchema }),
  reportExports: (p: number) => data(request("GET", "/reports/exports", { schema: reportJobsSchema, ...page(p) })),
  /** Goes to approval (data export policy). */
  requestReportExport: (body: { dataset: string; purpose: string; format: string }) => request("POST", "/reports/exports", { schema: anySchema, body }),
  downloadReportExport: (ref: string) => data(request("GET", `/reports/exports/${enc(ref)}/download`, { schema: exportFileSchema })),
};
