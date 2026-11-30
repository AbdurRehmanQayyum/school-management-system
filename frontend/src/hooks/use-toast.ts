"use client";

import { toast as notify } from "sonner";

export function toast({
  title,
  description,
  variant,
}: {
  title: string;
  description?: string;
  variant?: "default" | "destructive";
}) {
  return variant === "destructive"
    ? notify.error(title, { description })
    : notify.success(title, { description });
}
export function useToast() {
  return { toast };
}
