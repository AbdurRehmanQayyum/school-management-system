"use client";
import { ErrorState } from "@/components/shared/ErrorState";
export default function PortalError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return <ErrorState error={error} retry={reset} />;
}
