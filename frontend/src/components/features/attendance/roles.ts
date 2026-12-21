// Add future marking roles here when the backend authorizes them.
export function canMarkAttendance(role: string | null | undefined) {
  return ["SUPER_ADMIN", "ADMIN", "PRINCIPAL"].includes(role ?? "");
}
export function canViewAttendance(role: string | null | undefined) {
  return Boolean(role) && !isParentRole(role);
}

export function isParentRole(role: string | null | undefined) {
  return role === "PARENT";
}
export function isStaffRole(role: string | null | undefined) {
  return ["SUPER_ADMIN", "ADMIN", "PRINCIPAL", "TEACHER"].includes(role ?? "");
}
export function canManageSchoolWork(role: string | null | undefined) {
  return isStaffRole(role);
}
export function canManageParents(role: string | null | undefined) {
  return ["SUPER_ADMIN", "ADMIN"].includes(role ?? "");
}
export function homeForRole(role: string | null | undefined) {
  return isParentRole(role) ? "/portal" : "/dashboard";
}
export function roleRedirect(
  role: string | null | undefined,
  pathname: string,
) {
  const dashboard =
    pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const portal = pathname === "/portal" || pathname.startsWith("/portal/");
  if (isParentRole(role) && dashboard) return "/portal";
  if (isStaffRole(role) && portal) return "/dashboard";
}
export function canUseBackendPath(
  role: string | null | undefined,
  path: string,
) {
  const portal = path.startsWith("/portal/");
  if (isParentRole(role)) return portal || path === "/auth/me";
  if (!isStaffRole(role) || portal) return false;
  if (path === "/parents" || path.startsWith("/parents/"))
    return canManageParents(role);
  return true;
}
