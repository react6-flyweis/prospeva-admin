"use client";

import { ActionList } from "@/components/common/action-list";
import { Status } from "@/components/common/display";
import { endpoints } from "@/lib/api/endpoints";
import type { ReportJob, Screen } from "@/lib/api/schemas";
import { useApiRead } from "@/lib/api/queries";
import { downloadText } from "@/lib/csv";
import { humanize } from "@/lib/modules";
import { when } from "../details/detail-row";

const SLUG = "reports";
const FORMAT = "CSV";

/** A run's file, named after the report. */
const saveRun = (run: ReportJob) =>
  run.content != null && downloadText({ filename: `${run.reportKey}-${run.reference}.csv`, mime: "text/csv", content: run.content });

/** Under the report catalogue: run a report, schedule deliveries, and request governed exports. */
export function ReportsExtras({ screen }: { screen: Screen }) {
  // The catalogue rows are the reports staff may run or schedule.
  const catalogue = useApiRead(SLUG, ["catalogue"], () => endpoints.records(SLUG, { limit: 100 }));
  const reportOptions = (catalogue.data?.docs ?? []).map((r) => ({ value: r.reference, label: r.title || r.reference }));
  const reportField = { key: "reportKey", label: "Report", type: "select" as const, required: true, options: reportOptions };
  const frequencies = screen.frequencies ?? ["Daily", "Weekly", "Monthly"];
  const datasets = (screen.datasets ?? []).map((d) => ({ value: d, label: humanize(d) }));

  return (
    <div className="grid gap-3.5">
      <ActionList
        slug={SLUG}
        listKey="runs"
        title="Report runs"
        fetch={endpoints.reportRuns}
        rowKey={(r) => r.reference}
        empty="No reports run yet."
        columns={[
          { key: "reference", label: "Run" },
          { key: "reportName", label: "Report" },
          { key: "rowCount", label: "Rows", render: (r) => r.rowCount ?? "—" },
          { key: "requestedBy", label: "Run by" },
          { key: "createdAt", label: "When", render: (r) => when(r.createdAt) || "—" },
          { key: "status", label: "Status", render: (r) => <Status value={r.status} /> },
        ]}
        actions={[{ label: "Download", read: true, show: (r) => /completed/i.test(r.status), run: async (r) => saveRun((await endpoints.reportRun(r.reference)).run) }]}
        create={{
          label: "Run report",
          title: "Run an authorized report",
          description: "The file downloads when the run finishes.",
          submitLabel: "Run report",
          fields: [reportField],
          run: async ({ reportKey }) => {
            const r = await endpoints.runReport({ reportKey: String(reportKey), format: FORMAT });
            saveRun(r.data.run);
            return r;
          },
        }}
      />
      <ActionList
        slug={SLUG}
        listKey="schedules"
        title="Scheduled deliveries"
        fetch={endpoints.reportSchedules}
        rowKey={(s) => s.reference}
        empty="No deliveries scheduled."
        columns={[
          { key: "reportName", label: "Report" },
          { key: "frequency", label: "Frequency", render: (s) => s.frequency || "—" },
          { key: "recipients", label: "Recipients", render: (s) => s.recipients.join(", ") || "—" },
          { key: "nextRunAt", label: "Next run", render: (s) => (s.enabled ? when(s.nextRunAt) || "—" : "Paused") },
          { key: "status", label: "Status", render: (s) => <Status value={s.status} /> },
        ]}
        actions={[
          { label: "Pause", show: (s) => s.enabled, run: (s) => endpoints.pauseSchedule(s.reference) },
          { label: "Resume", show: (s) => !s.enabled, run: (s) => endpoints.resumeSchedule(s.reference) },
          { label: "Delete", destructive: true, fields: [], title: (s) => `Delete the ${s.frequency?.toLowerCase()} ${s.reportName} delivery?`, run: (s) => endpoints.deleteSchedule(s.reference) },
        ]}
        create={{
          label: "Schedule delivery",
          title: "Schedule a report delivery",
          submitLabel: "Schedule",
          fields: [
            reportField,
            { key: "frequency", label: "Frequency", type: "select", required: true, options: frequencies },
            { key: "recipients", label: "Recipients", required: true, placeholder: "ops@prospeva.example, finance@prospeva.example", help: "Separate addresses with commas." },
          ],
          run: (b) =>
            endpoints.scheduleReport({
              reportKey: String(b.reportKey),
              frequency: String(b.frequency),
              recipients: String(b.recipients)
                .split(/[,;\s]+/)
                .filter(Boolean),
              format: FORMAT,
            }),
        }}
      />
      <ActionList
        slug={SLUG}
        listKey="exports"
        title="Governed exports"
        fetch={endpoints.reportExports}
        rowKey={(x) => x.reference}
        empty="No exports requested."
        columns={[
          { key: "reference", label: "Export" },
          { key: "reportKey", label: "Dataset", render: (x) => humanize(x.reportKey) },
          { key: "purpose", label: "Purpose", render: (x) => x.purpose || "—" },
          { key: "approvalRef", label: "Approval", render: (x) => x.approvalRef || "—" },
          { key: "createdAt", label: "Requested", render: (x) => when(x.createdAt) || "—" },
          { key: "status", label: "Status", render: (x) => <Status value={x.status} /> },
        ]}
        actions={[
          {
            label: "Download",
            read: true,
            show: (x) => !/pending|rejected|expired/i.test(x.status),
            run: async (x) => downloadText(await endpoints.downloadReportExport(x.reference)),
          },
        ]}
        create={{
          label: "Request export",
          title: "Request a governed export",
          description: "Exports go through the data export approval policy. Download it here once approved.",
          submitLabel: "Request export",
          fields: [
            { key: "dataset", label: "Dataset", type: "select", required: true, options: datasets },
            { key: "purpose", label: "Purpose", type: "textarea", required: true, minLength: 10 },
          ],
          run: (b) => endpoints.requestReportExport({ dataset: String(b.dataset), purpose: String(b.purpose), format: FORMAT }),
        }}
      />
    </div>
  );
}
