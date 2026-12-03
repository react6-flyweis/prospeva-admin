/** One label/value line in a sheet's `<dl>`; skipped when there is no value. */
export function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  if (value === "" || value == null) return null;
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export const when = (iso?: string | null) => (iso ? new Date(iso).toLocaleString() : "");
