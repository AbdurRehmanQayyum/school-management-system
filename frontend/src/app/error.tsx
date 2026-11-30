"use client";

import Link from "next/link";
import { ErrorState } from "@/components/shared/ErrorState";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-5 px-6 py-16">
      <ErrorState error={error} retry={reset} />
      <Link
        href="/login"
        className="text-center text-sm text-primary underline underline-offset-4"
      >
        Return to sign in
      </Link>
    </main>
  );
}
