"use client";

import { useCallback, useState } from "react";
import { DataTable } from "@/components/common/data-table";
import { Panel } from "@/components/common/display";
import { DetailsSkeleton, RecordsSkeleton } from "@/components/common/skeletons";
import { ErrorState } from "@/components/common/states";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { fromFlatRow } from "@/lib/api/endpoints";
import type { TableColumn } from "@/lib/api/schemas";
import { useAllocations, useReceipt } from "@/lib/api/queries";
import { useTablePrefs } from "@/lib/stores/table-prefs";

const TABLE_ID = "revenue:allocations";
const COLUMNS: TableColumn[] = [
  { key: "receiptNo", label: "Receipt" },
  { key: "beneficiary", label: "Beneficiary" },
  { key: "beneficiaryType", label: "Type" },
  { key: "payer", label: "Payer" },
  { key: "channel", label: "Channel" },
  { key: "status", label: "Status" },
  { key: "contribution", label: "Contribution" },
  { key: "fee", label: "Fee" },
  { key: "partnerShare", label: "Partner" },
  { key: "agentShare", label: "Agent" },
  { key: "prospevaFeeShare", label: "Prospeva" },
];

/** Every collection and its split, paged and searched on the server. Open shows the receipt. */
export function AllocationsTab({ currency }: { currency: string }) {
  const { pageSize } = useTablePrefs(TABLE_ID);
  const [query, setQuery] = useState({ page: 0, search: "" });
  const [receipt, setReceipt] = useState<string | null>(null);
  const res = useAllocations({ currency, page: query.page + 1, limit: pageSize, search: query.search || undefined });
  const onSearchChange = useCallback((search: string) => setQuery((q) => (q.search === search ? q : { page: 0, search })), []);
  const onPageChange = useCallback((page: number) => setQuery((q) => ({ ...q, page })), []);

  if (res.error && !res.data) return <ErrorState message={res.error.message} onRetry={() => res.refetch()} />;
  if (!res.data) return <RecordsSkeleton label="Loading allocations…" />;
  // Flat rows become records so the shared table can page, hide columns and export the selection.
  const records = res.data.docs.map((d) => ({ ...fromFlatRow(d, "revenue-settlements"), title: d.beneficiary, status: d.status }));

  return (
    <>
      <Panel title="Allocations & receipts">
        <DataTable
          id={TABLE_ID}
          records={records}
          columns={COLUMNS}
          onOpen={(r) => setReceipt(String(r.cells.receiptNo ?? ""))}
          exportName={`allocations-${currency}-selected`}
          server={{
            pageIndex: query.page,
            pageCount: res.data.totalPages,
            total: res.data.totalDocs,
            onPageChange,
            search: query.search,
            onSearchChange,
            fetching: res.isPlaceholderData && res.isFetching,
          }}
        />
      </Panel>
      <ReceiptDialog receiptNo={receipt} currency={currency} onClose={() => setReceipt(null)} />
    </>
  );
}

function ReceiptDialog({ receiptNo, currency, onClose }: { receiptNo: string | null; currency: string; onClose: () => void }) {
  const res = useReceipt(receiptNo, currency);
  const r = res.data;
  return (
    <Dialog open={!!receiptNo} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Receipt {receiptNo}</DialogTitle>
          <DialogDescription>{r ? `${r.receipt.reference} · ${r.receipt.status} · ${r.receipt.channel}` : "Loading…"}</DialogDescription>
        </DialogHeader>
        {res.error && <ErrorState message={res.error.message} onRetry={() => res.refetch()} />}
        {!r && !res.error && <DetailsSkeleton rows={4} />}
        {r && (
          <div className="revenue-receipt mt-0">
            <dl className="m-0">
              <div>
                <dt>Payer</dt>
                <dd>{r.receipt.payer}</dd>
              </div>
              <div>
                <dt>Contribution</dt>
                <dd>{r.receipt.contribution}</dd>
              </div>
              <div>
                <dt>Fee (added on top)</dt>
                <dd>{r.receipt.fee}</dd>
              </div>
              <div>
                <dt>Total charged</dt>
                <dd>{r.receipt.totalCharged}</dd>
              </div>
              {r.allocation.map((a) => (
                <div key={a.party + a.role}>
                  <dt>
                    {a.party} · {a.role}
                  </dt>
                  <dd>{a.amount}</dd>
                </div>
              ))}
            </dl>
            {r.note && <p className="mb-0 text-[13px]">{r.note}</p>}
            {r.countsTowardSettled === false && <p className="mb-0 text-[13px]">Not counted in settled balances (pending or reversed).</p>}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
