import { CalendarClock, BookOpen, Check } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "./PageHeader";

export function ComingSoon({ featureName }: { featureName: string }) {
  return (
    <>
      <PageHeader
        title={featureName}
        description={`A dedicated space to manage your school's ${featureName.toLowerCase()}.`}
      />
      <Card className="mx-auto mt-12 max-w-xl border-dashed shadow-none">
        <CardContent className="flex flex-col items-center px-6 py-14 text-center">
          <div className="mb-5 rounded-2xl bg-secondary p-5 text-primary">
            <CalendarClock className="size-9" />
          </div>
          <Badge variant="secondary">On the horizon</Badge>
          <h2 className="mt-4 text-2xl font-semibold">
            {featureName}, coming soon
          </h2>
          <p className="mt-3 max-w-sm text-base leading-7 text-muted-foreground">
            This module will be available in a later phase.
          </p>
          <div className="mt-8 w-full border-t pt-6 text-left">
            <p className="mb-3 flex items-center gap-2 text-sm font-medium">
              <BookOpen className="size-4 text-primary" />
              Your school foundation is ready
            </p>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Check className="size-4 text-emerald-600" />
              Keep managing classes, students and school settings.
            </p>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
