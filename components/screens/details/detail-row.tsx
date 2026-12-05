/**
 * One label/value line in a `<dl>`; skipped when there is no value.
 * Styled here so it also looks right in dialogs; inside a sheet `.sheet-body dl` (globals.css) sets the same look.
 */
export function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  if (value === "" || value == null) return null;
  return (
    <div className="grid grid-cols-[140px_1fr] border-b border-border py-[11px] max-[620px]:grid-cols-1 max-[620px]:gap-1">
      <dt className="text-xs text-[#728096]">{label}</dt>
      <dd className="m-0 text-[13px] font-semibold [overflow-wrap:anywhere]">{value}</dd>
    </div>
  );
}

export const when = (iso?: string | null) => (iso ? new Date(iso).toLocaleString() : "");
