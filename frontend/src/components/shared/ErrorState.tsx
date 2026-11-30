"use client";

import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api-error";

export function ErrorState({
  error,
  retry,
}: {
  error: unknown;
  retry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-destructive/20 bg-white p-8 text-center"
    >
      <CircleAlert className="mx-auto mb-3 size-7 text-destructive" />
      <h2 className="font-semibold">We couldn’t load this page</h2>
      <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
        {errorMessage(error)}
      </p>
      {retry && (
        <Button variant="outline" className="mt-5" onClick={retry}>
          Try again
        </Button>
      )}
    </div>
  );
}
