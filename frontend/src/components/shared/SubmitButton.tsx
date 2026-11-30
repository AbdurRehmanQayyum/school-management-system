import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SubmitButton({
  pending,
  children,
  className,
}: {
  pending: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={className}
    >
      {pending && <LoaderCircle className="size-4 animate-spin" />}
      {pending ? "Please wait…" : children}
    </Button>
  );
}
