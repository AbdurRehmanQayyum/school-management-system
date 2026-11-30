"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import "./fees-print.css";

export function PrintOverlay({
  title,
  onClose,
  children,
  paperLabel = "A4 portrait · 8 mm margins · actual paper layout",
}: {
  title: string;
  paperLabel?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  const [overflow, setOverflow] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setMounted(true);
    const previous = document.activeElement as HTMLElement | null;
    document.body.classList.add("fee-print-open");
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.classList.remove("fee-print-open");
      document.body.style.overflow = oldOverflow;
      previous?.focus();
    };
  }, []);
  useEffect(() => {
    if (!mounted) return;
    close.current?.focus();
    const measure = () =>
      setOverflow(
        Array.from(
          root.current?.querySelectorAll<HTMLElement>(".fee-copy") ?? [],
        ).some((copy) => copy.scrollHeight > copy.clientHeight + 2),
      );
    const observer = new ResizeObserver(measure);
    if (root.current) observer.observe(root.current);
    measure();
    return () => observer.disconnect();
  }, [mounted]);
  if (!mounted) return null;
  return createPortal(
    <div
      id="fee-print-root"
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
        if (event.key === "Tab") {
          const buttons = root.current?.querySelectorAll<HTMLButtonElement>(
            "button:not(:disabled)",
          );
          if (!buttons?.length) return;
          const first = buttons[0],
            last = buttons[buttons.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
      }}
    >
      <div className="fee-print-controls">
        <div>
          <strong>{title}</strong>
          <p>{paperLabel}</p>
        </div>
        <div className="flex gap-3">
          <Button ref={close} variant="outline" onClick={onClose}>
            Close preview
          </Button>
          <Button onClick={() => window.print()} disabled={overflow}>
            Print
          </Button>
        </div>
        {overflow && (
          <p role="alert" className="fee-print-warning">
            This document has too many rows to fit the required copies on one A4
            page. Printing is disabled to prevent clipped content.
          </p>
        )}
      </div>
      <div className="fee-paper-preview">{children}</div>
    </div>,
    document.body,
  );
}
