const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const pad = (n: number) => String(n).padStart(2, "0");

/** "2026-11-04" becomes "04 Nov 2026"; a full timestamp becomes "04 Nov 2026, 01:12" in the viewer's time. */
export function formatWhen(iso: string): string {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (dateOnly) return `${dateOnly[3]} ${MONTHS[Number(dateOnly[2]) - 1] ?? ""} ${dateOnly[1]}`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${pad(d.getDate())} ${MONTHS[d.getMonth()] ?? ""} ${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
