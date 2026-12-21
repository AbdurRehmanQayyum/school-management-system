"use client";
import { useRef, useState } from "react";
import { Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { WorkDialog } from "@/components/features/homework/Shared";

export function OneTimePassword({
  username,
  password,
  onClose,
}: {
  username: string;
  password: string;
  onClose: () => void;
}) {
  const value = useRef<HTMLTextAreaElement>(null),
    [copied, setCopied] = useState(false);
  async function copy() {
    try {
      try {
        if (!navigator.clipboard?.writeText)
          throw new Error("Clipboard unavailable");
        await navigator.clipboard.writeText(password);
      } catch {
        value.current?.focus();
        value.current?.select();
        if (!document.execCommand("copy")) throw new Error("Copy unavailable");
      }
      setCopied(true);
      toast.success("Password copied");
    } catch {
      toast.error("Select the password and copy it manually.");
    }
  }
  return (
    <WorkDialog
      title="Save this temporary password"
      description={
        "Credential for " + username + ". Shown only once — store it now."
      }
      onClose={onClose}
    >
      <div className="space-y-5">
        <p
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          Shown only once — store it now. Closing this dialog removes the
          password from this screen.
        </p>
        <label htmlFor="temporary-password" className="text-sm font-medium">
          Temporary password
        </label>
        <Textarea
          id="temporary-password"
          ref={value}
          readOnly
          value={password}
          spellCheck={false}
          autoComplete="off"
          className="min-h-28 break-all bg-muted/50 font-mono text-xl leading-relaxed"
        />
        <div className="flex flex-wrap justify-between gap-3">
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => void copy()}
          >
            {copied ? <Check /> : <Copy />}
            {copied ? "Copied" : "Copy password"}
          </Button>
          <Button className="min-h-11" onClick={onClose}>
            I have stored it
          </Button>
        </div>
      </div>
    </WorkDialog>
  );
}
