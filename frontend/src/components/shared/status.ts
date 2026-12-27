export type StatusTone = "success" | "warning" | "late" | "danger" | "neutral";
const tones: Record<string, StatusTone> = {
  PAID: "success",
  PRESENT: "success",
  PUBLISHED: "success",
  ACTIVE: "success",
  A: "success",
  B: "warning",
  UNPAID: "warning",
  PARTIALLY_PAID: "warning",
  DRAFT: "warning",
  ONGOING: "warning",
  C: "warning",
  D: "danger",
  LATE: "late",
  ABSENT: "danger",
  F: "danger",
  OVERDUE: "danger",
  WAIVED: "neutral",
  LEAVE: "neutral",
  INACTIVE: "neutral",
  LEFT: "neutral",
};
export function statusTone(status: string) {
  const value = status.trim().toUpperCase();
  const grade = /^A[+-]?$/.test(value)
    ? "success"
    : /^[BC][+-]?$/.test(value)
      ? "warning"
      : /^[DF][+-]?$/.test(value)
        ? "danger"
        : undefined;
  return "status-" + (tones[value] ?? grade ?? "neutral");
}
