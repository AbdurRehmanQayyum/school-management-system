"use client";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { PrintOverlay } from "@/components/features/fees/print/PrintOverlay";
import type { ReportCard } from "@/types/exams";
import type { SchoolSettings } from "@/types/api";
import { ReportCardSheet } from "./ReportCard";
export function ReportPrint({
  cards,
  school,
  onClose,
}: {
  cards: ReportCard[];
  school: SchoolSettings;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0),
    [printed, setPrinted] = useState(false);
  const [automatic, setAutomatic] = useState(cards.length > 1);
  useEffect(() => {
    const afterPrint = () => {
      setPrinted(true);
      if (automatic && index < cards.length - 1) {
        setIndex((value) => value + 1);
        setPrinted(false);
      } else setAutomatic(false);
    };
    window.addEventListener("afterprint", afterPrint);
    return () => window.removeEventListener("afterprint", afterPrint);
  }, [automatic, index, cards.length]);
  useEffect(() => {
    if (!automatic) return;
    // Wait for the reused overlay to mount its portal and measure the current card.
    const timer = window.setTimeout(() => {
      const copy = document.querySelector<HTMLElement>(
        "#fee-print-root .exam-report-content",
      );
      if (copy && copy.scrollHeight <= copy.clientHeight + 2) window.print();
      else setAutomatic(false);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [automatic, index]);
  const card = cards[index];
  if (!card) return null;
  return (
    <PrintOverlay
      key={index}
      title={`Report card · ${index + 1} of ${cards.length}`}
      onClose={onClose}
      paperLabel="A4 portrait · 8 mm margins · one page per student"
    >
      {cards.length > 1 && (
        <div className="fee-print-controls" aria-label="Class print progress">
          <p>
            Student {index + 1} of {cards.length}: {card.student.name}.{" "}
            {printed
              ? "Print dialog closed. Continue when ready."
              : "Print this student's card, then continue to the next."}
          </p>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => setAutomatic((value) => !value)}
            >
              {automatic ? "Pause class printing" : "Resume class printing"}
            </Button>
            <Button
              variant="outline"
              disabled={index === 0}
              onClick={() => {
                setIndex((value) => value - 1);
                setPrinted(false);
                setAutomatic(false);
              }}
            >
              Previous student
            </Button>
            <Button
              disabled={index === cards.length - 1}
              onClick={() => {
                setIndex((value) => value + 1);
                setPrinted(false);
                setAutomatic(false);
              }}
            >
              Next student
            </Button>
          </div>
        </div>
      )}
      <ReportCardSheet card={card} school={school} print />
    </PrintOverlay>
  );
}
