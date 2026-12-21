import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { homeForRole } from "@/components/features/attendance/roles";

export default async function Home() {
  const session = await auth();
  redirect(
    session?.token && !session.error
      ? homeForRole(session.user.role)
      : "/login",
  );
}
