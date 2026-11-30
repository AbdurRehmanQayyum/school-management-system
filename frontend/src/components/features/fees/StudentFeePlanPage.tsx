"use client";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/PageHeader";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { ErrorState } from "@/components/shared/ErrorState";
import { SelectField } from "@/components/shared/SelectField";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { SubmitButton } from "@/components/shared/SubmitButton";
import { useFeePlan, useAllFeeHeads, useFeeMutation } from "@/hooks/use-fees";
import { useStudent } from "@/hooks/use-students";
import { toast } from "@/hooks/use-toast";
import { applyFormErrors, errorMessage } from "@/lib/api-error";
import { feePlanSchema, type FeePlanValues } from "@/lib/fees/validation";
import { discountNet, money, totalMoney } from "@/lib/fees/money";
import type { FeeHead, StudentFeePlan } from "@/types/fees";
import { FrequencyBadge, useFeePermission } from "./FeesShared";

export function StudentFeePlanPage({ id }: { id: string }) {
  const plan = useFeePlan(id);
  const heads = useAllFeeHeads();
  const student = useStudent(id);
  if (plan.isPending || heads.isPending || student.isPending)
    return <LoadingSkeleton />;
  if (plan.isError || heads.isError || student.isError)
    return (
      <ErrorState
        error={plan.error ?? heads.error ?? student.error}
        retry={() => {
          void plan.refetch();
          void heads.refetch();
          void student.refetch();
        }}
      />
    );
  return (
    <>
      <Link
        href="/dashboard/students"
        className="mb-5 inline-block text-sm text-primary"
      >
        All students
      </Link>
      <PageHeader
        title="Student fee plan"
        description="Assign charges and concessions for future bills. Saved bills remain unchanged."
      />
      <div className="grid gap-6 xl:grid-cols-[280px_1fr]">
        <aside className="h-fit rounded-xl border bg-white p-6">
          <h2 className="text-xl font-semibold">{plan.data.student.name}</h2>
          <dl className="mt-5 space-y-4 text-sm">
            {[
              ["Father", plan.data.student.fatherName],
              ["Admission no.", plan.data.student.admissionNo],
              [
                "Class / section",
                `${plan.data.student.className} · ${plan.data.student.sectionName}`,
              ],
              ["Roll no.", String(student.data.rollNo ?? "—")],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="mt-1 font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </aside>
        <PlanEditor
          key={`${id}-${plan.data.items.map((item) => item.id).join("-")}`}
          plan={plan.data}
          heads={heads.data}
        />
      </div>
    </>
  );
}
function PlanEditor({
  plan,
  heads,
}: {
  plan: StudentFeePlan;
  heads: FeeHead[];
}) {
  const allowed = useFeePermission();
  const mutation = useFeeMutation();
  const [addId, setAddId] = useState("");
  const [confirm, setConfirm] = useState(false);
  const form = useForm<FeePlanValues>({
    resolver: zodResolver(feePlanSchema),
    defaultValues: {
      items: plan.items.map((item) => ({
        feeHeadId: item.feeHead.id,
        discountType: item.discountType,
        discountValue: item.discountValue,
        discountReason: item.discountReason ?? "",
      })),
    },
  });
  const array = useFieldArray({ control: form.control, name: "items" });
  const values = form.watch("items");
  const available = heads.filter(
    (head) =>
      head.isActive &&
      (!head.classId || head.classId === plan.student.classId) &&
      !values.some((item) => item.feeHeadId === head.id),
  );
  const net = (item: FeePlanValues["items"][number]) => {
    const head = heads.find((head) => head.id === item.feeHeadId);
    return head &&
      Number.isFinite(item.discountValue) &&
      item.discountValue >= 0
      ? discountNet(head.amount, item.discountType, item.discountValue)
      : 0;
  };
  const totals = (frequency: string) =>
    totalMoney(
      values
        .filter(
          (item) =>
            heads.find((head) => head.id === item.feeHeadId)?.frequency ===
            frequency,
        )
        .map(net),
    );
  async function save() {
    try {
      await mutation.mutateAsync({
        action: "plan",
        id: plan.student.id,
        data: form.getValues(),
      });
      toast({
        title: "Fee plan saved",
        description: "Future bills will use this plan.",
      });
      setConfirm(false);
    } catch (error) {
      applyFormErrors(error, form.setError);
      toast({ title: errorMessage(error), variant: "destructive" });
      setConfirm(false);
    }
  }
  return (
    <section className="min-w-0">
      <form noValidate onSubmit={form.handleSubmit(() => setConfirm(true))}>
        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-slate-50 text-left">
              <tr>
                {["Fee head", "Discount type", "Value", "Net", ""].map(
                  (label, i) => (
                    <th key={i} className="p-4 font-medium">
                      {label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {array.fields.map((field, index) => {
                const head = heads.find((head) => head.id === field.feeHeadId);
                const error = form.formState.errors.items?.[index];
                return (
                  <tr key={field.id} className="border-t align-top">
                    <td className="p-4">
                      <p className="mb-2 font-semibold">
                        {head?.name ?? "Unavailable head"}
                      </p>
                      {head && (
                        <>
                          <FrequencyBadge frequency={head.frequency} />
                          <p className="mt-2 text-muted-foreground">
                            {money(head.amount)}
                            {!head.isActive ? " · Inactive" : ""}
                          </p>
                        </>
                      )}
                    </td>
                    <td className="p-4">
                      <Controller
                        name={`items.${index}.discountType`}
                        control={form.control}
                        render={({ field: control }) => (
                          <SelectField
                            label={`Discount type for ${head?.name}`}
                            value={control.value}
                            disabled={!allowed}
                            onChange={(value) => {
                              control.onChange(value);
                              if (value === "NONE")
                                form.setValue(
                                  `items.${index}.discountValue`,
                                  0,
                                );
                            }}
                            options={[
                              { value: "NONE", label: "None" },
                              { value: "PERCENT", label: "Percent" },
                              { value: "FIXED", label: "Fixed (PKR)" },
                            ]}
                          />
                        )}
                      />
                      <Input
                        aria-label={`Discount reason for ${head?.name}`}
                        placeholder="Reason (optional)"
                        className="mt-2"
                        disabled={!allowed}
                        {...form.register(`items.${index}.discountReason`)}
                      />
                    </td>
                    <td className="w-36 p-4">
                      <Input
                        aria-label={`Discount value for ${head?.name}`}
                        type="number"
                        min="0"
                        step="0.01"
                        disabled={
                          !allowed || values[index]?.discountType === "NONE"
                        }
                        {...form.register(`items.${index}.discountValue`, {
                          valueAsNumber: true,
                        })}
                      />
                      {error?.discountValue && (
                        <p role="alert" className="mt-1 text-destructive">
                          {error.discountValue.message}
                        </p>
                      )}
                    </td>
                    <td
                      className="p-4 font-semibold"
                      data-testid={`plan-net-${index}`}
                    >
                      {money(net(values[index]))}
                    </td>
                    <td className="p-4">
                      {allowed && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Remove ${head?.name}`}
                          onClick={() => array.remove(index)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!array.fields.length && (
                <tr>
                  <td
                    colSpan={5}
                    className="p-10 text-center text-muted-foreground"
                  >
                    No heads assigned. Add an active fee head below.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {allowed && (
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <SelectField
              label="Add fee head"
              value={addId}
              onChange={setAddId}
              placeholder="Choose an unassigned head"
              options={available.map((head) => ({
                value: head.id,
                label: `${head.name} · ${money(head.amount)}`,
              }))}
            />
            <Button
              type="button"
              variant="outline"
              disabled={!addId || !available.some((head) => head.id === addId)}
              onClick={() => {
                array.append({
                  feeHeadId: addId,
                  discountType: "NONE",
                  discountValue: 0,
                  discountReason: "",
                });
                setAddId("");
              }}
            >
              <Plus className="size-4" />
              Add head
            </Button>
          </div>
        )}
        <div className="my-5 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border bg-white p-5">
            <p className="text-sm text-muted-foreground">Monthly total</p>
            <p
              className="mt-2 text-xl font-semibold"
              data-testid="monthly-total"
            >
              {money(totals("MONTHLY"))}
            </p>
          </div>
          <div className="rounded-xl border bg-white p-5">
            <p className="text-sm text-muted-foreground">One-time total</p>
            <p className="mt-2 text-xl font-semibold">
              {money(totals("ONE_TIME"))}
            </p>
          </div>
        </div>
        <p className="mb-4 text-sm text-muted-foreground">
          Saving replaces the complete assigned set, including removing omitted
          heads. Existing bill snapshots will not change.
        </p>
        {allowed && (
          <SubmitButton pending={mutation.isPending}>
            Save fee plan
          </SubmitButton>
        )}
      </form>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Replace this student's fee plan?"
        description="This saves the entire set shown and removes any omitted assignments. Existing bills keep their original charges."
        confirmLabel="Replace fee plan"
        destructive={false}
        pending={mutation.isPending}
        onConfirm={() => void save()}
      />
    </section>
  );
}
