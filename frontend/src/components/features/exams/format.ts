export const marksLabel = (value: number | null) =>
  value === null ? "—" : value.toFixed(2);
export const percentLabel = (value: number | null) =>
  value === null ? "—" : `${value.toFixed(2)}%`;
export function ordinal(value: number) {
  const remainder = value % 100;
  return `${value}${remainder >= 11 && remainder <= 13 ? "th" : (({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[value % 10] ?? "th")}`;
}
export function examDate(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value.slice(0, 10)}T00:00:00Z`));
}
export function gradeColor(name: string) {
  const grade = name.trim().toUpperCase();
  if (/^A[+-]?$/.test(grade))
    return "border-emerald-200 bg-emerald-50 text-emerald-800";
  if (/^[BC][+-]?$/.test(grade))
    return "border-amber-200 bg-amber-50 text-amber-900";
  if (/^[DF][+-]?$/.test(grade)) return "border-red-200 bg-red-50 text-red-800";
  return "border-slate-200 bg-slate-50 text-slate-700";
}
