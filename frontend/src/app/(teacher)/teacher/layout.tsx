import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import {
  homeForRole,
  isTeacherRole,
} from "@/components/features/attendance/roles";
import { TeacherShell } from "@/components/features/teaching/TeacherShell";
export default async function TeacherLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.token || session.error) redirect("/login");
  if (!isTeacherRole(session.user.role))
    redirect(homeForRole(session.user.role));
  return (
    <TeacherShell
      schoolName={session.user.schoolName}
      mustChangePassword={session.user.mustChangePassword}
    >
      {children}
    </TeacherShell>
  );
}
