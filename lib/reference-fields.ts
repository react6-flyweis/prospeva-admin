/** Where a reference field's choices come from: a screen's records, sent as their reference (or title, for name fields). */
export type RecordSource = { slug: string; value?: "reference" | "title" };

/**
 * Screen action fields that name a record of another screen, by field key. The action sheet shows a
 * record picker for these instead of a text box. Partner fields stay free text: "Add or renew" takes
 * new partners, and reconciliation breaks name partners that aren't in Partner Management.
 */
export const REFERENCE_FIELDS: Record<string, RecordSource> = {
  incidentRef: { slug: "incident-command" },
  exceptionRef: { slug: "exception-center" },
  agentRef: { slug: "agents" },
  feeRef: { slug: "fees-fx" },
  gateRef: { slug: "launch-readiness" },
  transactionRef: { slug: "transactions" },
  payrollRef: { slug: "payroll-operations" },
  breakRef: { slug: "reconciliation" },
  caseRef: { slug: "support-cases" },
  employerId: { slug: "employer-reliability" },
  // Failover takes rail names.
  fromRail: { slug: "payment-rails", value: "title" },
  toRail: { slug: "payment-rails", value: "title" },
};
