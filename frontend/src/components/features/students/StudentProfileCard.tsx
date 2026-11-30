import {
  CalendarDays,
  Hash,
  MapPin,
  Phone,
  UserRound,
  Wallet,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate, formatRupees, initials } from "@/lib/utils";
import type { StudentDetail } from "@/types/api";

export function StudentProfileCard({ student }: { student: StudentDetail }) {
  const photo = student.photoUrl?.match(
    /^\/api\/uploads\/[a-f0-9-]{36}\.(jpg|png|webp)$/,
  )
    ? student.photoUrl
    : undefined;
  const details = [
    { icon: UserRound, label: "Father’s name", value: student.fatherName },
    {
      icon: CalendarDays,
      label: "Date of birth",
      value: formatDate(student.dateOfBirth),
    },
    {
      icon: UserRound,
      label: "Gender",
      value:
        student.gender === "M"
          ? "Male"
          : student.gender === "F"
            ? "Female"
            : student.gender || "—",
    },
    { icon: Hash, label: "B-Form / CNIC", value: student.cnicBForm || "—" },
    { icon: Phone, label: "Mobile number", value: student.mobile || "—" },
    {
      icon: CalendarDays,
      label: "Admission date",
      value: formatDate(student.admissionDate),
    },
    {
      icon: Wallet,
      label: "Monthly discount",
      value: formatRupees(student.monthlyDiscount),
    },
    { icon: MapPin, label: "Home address", value: student.address || "—" },
  ];
  return (
    <Card className="overflow-hidden shadow-xs">
      <div className="h-24 bg-[#e8efff]" />
      <CardContent className="px-6 pb-7 sm:px-8">
        <div className="-mt-11 mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex items-end gap-5">
            <span className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-[#dbe7ff] text-2xl font-semibold text-primary">
              {photo ? (
                <img
                  src={photo}
                  alt={student.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                initials(student.name)
              )}
            </span>
            <div className="pb-1">
              <h2 className="text-2xl font-semibold">{student.name}</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {student.className} · Section {student.sectionName}
              </p>
            </div>
          </div>
          <Badge
            variant="outline"
            className={
              student.status === "ACTIVE"
                ? "w-fit border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-700"
                : "w-fit bg-slate-100 px-3 py-1"
            }
          >
            {student.status === "ACTIVE" ? "Active student" : "Marked as left"}
          </Badge>
        </div>
        <div className="mb-7 grid gap-4 rounded-xl bg-slate-50 p-5 sm:grid-cols-3">
          <div>
            <p className="text-sm text-muted-foreground">Admission number</p>
            <p className="mt-1 font-medium">{student.admissionNo}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Class & section</p>
            <p className="mt-1 font-medium">
              {student.className} · {student.sectionName}
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Roll number</p>
            <p className="mt-1 font-medium">{student.rollNo ?? "—"}</p>
          </div>
        </div>
        <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
          {details.map((detail) => (
            <div key={detail.label} className="flex items-start gap-3">
              <detail.icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">{detail.label}</p>
                <p className="mt-1 break-words text-sm font-medium leading-6">
                  {detail.value}
                </p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
