"use client";
import type { ReportCard } from "@/types/exams";
import type { SchoolSettings } from "@/types/api";
import { examDate, marksLabel, ordinal, percentLabel } from "./format";
import "./exams-print.css";
export function ReportCardSheet({
  card,
  school,
  print = false,
}: {
  card: ReportCard;
  school: Pick<SchoolSettings, "name"> &
    Partial<Pick<SchoolSettings, "code" | "address">>;
  print?: boolean;
}) {
  return (
    <article
      className={`exam-report-sheet ${print ? "fee-sheet" : "exam-report-screen"}`}
      aria-label={`Report card for ${card.student.name}`}
    >
      <div className={`exam-report-content ${print ? "fee-copy" : ""}`}>
        <header className="exam-report-heading">
          <div>
            <h2>{school.name}</h2>
            {school.code && <p>School code: {school.code}</p>}
            {school.address && <p>{school.address}</p>}
          </div>
          <div>
            <p className="exam-report-kicker">STUDENT REPORT CARD</p>
            <h3>{card.exam.title}</h3>
            <p>
              {card.exam.examTypeName} · {examDate(card.exam.startDate)}
            </p>
            <p>
              Session:{" "}
              {card.sessionName ?? card.exam.sessionName ?? "Unavailable"}
            </p>
          </div>
        </header>
        <dl className="exam-report-student">
          <div>
            <dt>Student</dt>
            <dd>{card.student.name}</dd>
          </div>
          <div>
            <dt>Father name</dt>
            <dd>{card.student.fatherName}</dd>
          </div>
          <div>
            <dt>Class / Section</dt>
            <dd>
              {card.student.className} / {card.student.sectionName}
            </dd>
          </div>
          <div>
            <dt>Roll no.</dt>
            <dd>{card.student.rollNo ?? "—"}</dd>
          </div>
          <div>
            <dt>Admission no.</dt>
            <dd>{card.student.admissionNo}</dd>
          </div>
          <div>
            <dt>Guardian phone</dt>
            <dd>{card.student.phone || "—"}</dd>
          </div>
        </dl>
        <div className="exam-report-table-wrap">
          <table className="exam-report-table">
            <thead>
              <tr>
                {[
                  "Subject",
                  "Total Marks",
                  "Obtained",
                  "%",
                  "Grade",
                  "Remarks",
                ].map((label) => (
                  <th key={label} scope="col">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {card.subjects.map((subject) => (
                <tr key={subject.subject.id}>
                  <td>{subject.subject.name}</td>
                  <td>{marksLabel(subject.totalMarks)}</td>
                  <td>
                    {subject.isAbsent ? (
                      <strong>Absent</strong>
                    ) : (
                      marksLabel(subject.marksObtained)
                    )}
                  </td>
                  <td>{percentLabel(subject.percentage)}</td>
                  <td>{subject.grade}</td>
                  <td>{subject.remarks || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="exam-report-totals">
          <div>
            <dt>Obtained</dt>
            <dd>{marksLabel(card.totals.obtained)}</dd>
          </div>
          <div>
            <dt>Total possible</dt>
            <dd>{marksLabel(card.totals.possible)}</dd>
          </div>
          <div>
            <dt>Percentage</dt>
            <dd>{percentLabel(card.totals.percentage)}</dd>
          </div>
          <div>
            <dt>Grade</dt>
            <dd>{card.totals.grade}</dd>
          </div>
          <div>
            <dt>Position</dt>
            <dd>
              {ordinal(card.totals.position)}{" "}
              <small>of {card.totals.classSize}</small>
            </dd>
          </div>
        </dl>
        <p className="exam-report-note">
          Absent subjects: {card.absentCount}. Unentered subjects:{" "}
          {card.unenteredCount}. Absent subjects are excluded from obtained and
          possible totals. Unentered subjects remain in possible totals.
        </p>
        <footer className="exam-report-signatures">
          <span>Class Teacher</span>
          <span>Principal</span>
          <span>Parent</span>
          <p>Issue date: {examDate(new Date().toISOString().slice(0, 10))}</p>
        </footer>
      </div>
    </article>
  );
}
