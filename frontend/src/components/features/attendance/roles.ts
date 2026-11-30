// Add future marking roles here when the backend authorizes them.
export function canMarkAttendance(role: string | null | undefined) {
  return ["SUPER_ADMIN", "ADMIN", "PRINCIPAL"].includes(role ?? "");
}
export function canViewAttendance(role: string | null | undefined) {
  return Boolean(role);
}
