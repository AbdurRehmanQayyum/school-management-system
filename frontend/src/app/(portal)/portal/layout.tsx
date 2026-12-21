import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { isParentRole } from "@/components/features/attendance/roles";
import { PortalShell } from "@/components/features/portal/PortalShell";

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.token || session.error) redirect("/login");
  if (!isParentRole(session.user.role)) redirect("/dashboard");
  return (
    <PortalShell
      schoolName={session.user.schoolName}
      mustChangePassword={session.user.mustChangePassword}
    >
      {children}
    </PortalShell>
  );
}
