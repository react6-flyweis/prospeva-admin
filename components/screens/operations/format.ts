/** `submitted` is an ISO time or text the server already formatted ("Just now", "Today 09:14"). */
export function formatWhen(v: string) {
  if (!/^\d{4}-\d{2}-\d{2}T/.test(v)) return v;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? v : d.toLocaleString();
}
