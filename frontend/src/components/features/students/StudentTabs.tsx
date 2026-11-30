"use client";

import { CalendarDays, ClipboardList, ReceiptText } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function StudentTabs() {
  return (
    <Tabs defaultValue="fees" className="mt-7">
      <TabsList className="h-12 w-full justify-start rounded-xl border bg-white p-1 sm:w-fit">
        <TabsTrigger value="fees" className="px-5">
          <ReceiptText className="size-4" />
          Fees
        </TabsTrigger>
        <TabsTrigger value="attendance" className="px-5">
          <CalendarDays className="size-4" />
          Attendance
        </TabsTrigger>
        <TabsTrigger value="results" className="px-5">
          <ClipboardList className="size-4" />
          Results
        </TabsTrigger>
      </TabsList>
      {["fees", "attendance", "results"].map((tab) => (
        <TabsContent key={tab} value={tab}>
          <section className="rounded-xl border bg-white px-6 py-10 text-center">
            <h3 className="font-medium capitalize">{tab}</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              This student’s {tab} will be available in a later phase.
            </p>
          </section>
        </TabsContent>
      ))}
    </Tabs>
  );
}
