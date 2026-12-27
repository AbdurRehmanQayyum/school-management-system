export const isTeacherRole = (role: string | null | undefined) =>
  role === "TEACHER";
export const isParentRole = (role: string | null | undefined) =>
  role === "PARENT";
export const isStaffRole = (role: string | null | undefined) =>
  ["SUPER_ADMIN", "ADMIN", "PRINCIPAL"].includes(role ?? "");
export const canMarkAttendance = isStaffRole;
export const canViewAttendance = (role: string | null | undefined) =>
  Boolean(role) && !isParentRole(role);
export const canManageSchoolWork = (role: string | null | undefined) =>
  isStaffRole(role) || isTeacherRole(role);
export const canManageParents = (role: string | null | undefined) =>
  ["SUPER_ADMIN", "ADMIN"].includes(role ?? "");
export const canManageTeacherAccounts = canManageParents;
export const homeForRole = (role: string | null | undefined) =>
  isTeacherRole(role)
    ? "/teacher"
    : isParentRole(role)
      ? "/portal"
      : "/dashboard";
export function roleRedirect(
  role: string | null | undefined,
  pathname: string,
) {
  const areas = ["/dashboard", "/portal", "/teacher"];
  const area = areas.find(
    (p) => pathname === p || pathname.startsWith(p + "/"),
  );
  const home = homeForRole(role);
  if (area && area !== home) return home;
}
export function canUseBackendPath(
  role: string | null | undefined,
  path: string,
) {
  const portal = path.startsWith("/portal/");
  if (isParentRole(role)) return portal || path === "/auth/me";
  if (isTeacherRole(role))
    return (
      path === "/auth/me" ||
      path === "/teachers/me" ||
      path === "/teachers/me/students" ||
      /^\/attendance\/(sheet|grid|mark)$/.test(path) ||
      /^\/exams\/[A-Za-z0-9_-]+\/marks$/.test(path) ||
      /^\/homework(?:\/[A-Za-z0-9_-]+)?$/.test(path) ||
      path === "/announcements"
    );
  if (
    !isStaffRole(role) ||
    portal ||
    path === "/teachers/me" ||
    path === "/teachers/me/students"
  )
    return false;
  if (path === "/parents" || path.startsWith("/parents/"))
    return canManageParents(role);
  if (
    /^\/teachers\/[^/]+\/(account|reset-password|activate|deactivate)$/.test(
      path,
    )
  )
    return canManageTeacherAccounts(role);
  return true;
}
