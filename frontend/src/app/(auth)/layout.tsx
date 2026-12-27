import Link from "next/link";
import { BookOpen, GraduationCap, ShieldCheck, Sparkles } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="grid min-h-screen flex-1 lg:grid-cols-[0.92fr_1.08fr]">
      <section className="auth-pattern relative hidden overflow-hidden bg-[#064e3b] px-12 py-10 text-white lg:flex lg:flex-col">
        <Link
          href="/login"
          className="flex w-fit items-center gap-3 text-xl font-semibold tracking-tight"
        >
          <span className="flex size-11 items-center justify-center rounded-xl bg-white/10">
            <BookOpen className="size-6" />
          </span>
          SchoolDesk
        </Link>
        <div className="relative z-10 my-auto max-w-lg py-16">
          <p className="mb-6 flex items-center gap-2 text-sm font-medium text-emerald-200">
            <Sparkles className="size-4" />
            Built around your school day
          </p>
          <h2 className="text-5xl font-semibold leading-[1.15] tracking-tight">
            A little less admin.
            <br />
            <span className="text-[#6ee7b7]">A lot more possibility.</span>
          </h2>
          <p className="mt-7 max-w-md text-lg leading-8 text-slate-300">
            Bring your campuses, classrooms and students together in one
            thoughtful workspace.
          </p>
          <div className="mt-12 rounded-2xl border border-white/10 bg-white/[0.05] p-6">
            <div className="mb-4 flex size-11 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-200">
              <GraduationCap className="size-6" />
            </div>
            <p className="text-lg font-medium">
              One school. Every detail connected.
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              From the first admission to the next school year, give your team
              the clarity to move forward.
            </p>
          </div>
        </div>
        <p className="flex items-center gap-2 text-sm text-slate-300">
          <ShieldCheck className="size-4" />A separate, secure workspace for
          every school.
        </p>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-48 -right-48 size-[32rem] rounded-full border border-white/5"
        />
      </section>
      <section className="flex flex-col bg-white px-5 py-8 sm:px-12">
        <Link
          href="/login"
          className="mb-8 flex items-center gap-2 text-xl font-semibold text-[#064e3b] lg:hidden"
        >
          <BookOpen className="size-7 text-primary" />
          SchoolDesk
        </Link>
        <div className="mx-auto flex w-full max-w-lg flex-1 items-center py-5">
          {children}
        </div>
        <p className="mt-8 text-center text-sm text-muted-foreground">
          SchoolDesk · A clearer day for every school.
        </p>
      </section>
    </main>
  );
}
