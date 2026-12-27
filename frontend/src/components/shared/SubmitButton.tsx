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
      loading={pending}
      aria-busy={pending}
      className={className}
    >
      {children}
    </Button>
  );
}
