import { AppShell } from "@/components/layout/AppShell";
import { getDashboardContext } from "@/lib/school-data";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { session, campuses, campusId, settings } = await getDashboardContext();
  return (
    <>
      <a
        href="#main-content"
        className="sr-only fixed left-4 top-4 z-50 rounded bg-white px-4 py-2 text-primary focus:not-sr-only"
      >
        Skip to content
      </a>
      <AppShell
        campuses={campuses}
        campusId={campusId}
        username={session.user.username}
        schoolName={settings.name}
        schoolCode={settings.code}
      >
        {children}
      </AppShell>
    </>
  );
}
