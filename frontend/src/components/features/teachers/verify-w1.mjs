import { readFileSync } from "node:fs";
// Preserve all 119 W1 HTTP checks; update only obsolete module-placeholder text.
const original = new URL(
  "../../../../scripts/verify-http.mjs",
  import.meta.url,
);
let source = readFileSync(original, "utf8");
const marker = '"This module will be available in a later phase.",';
if (!source.includes(marker))
  throw new Error("W1 placeholder inventory changed.");
source = source.replace(
  marker,
  'feature === "teachers" ? "Manage teacher profiles, teaching assignments and school accounts." : feature === "homework" ? "Assign work, set due dates and keep every class on track." : feature === "exams" ? "Plan assessments, record marks and publish results for your school." : feature === "finance" ? "See fee collections, other income and expenses for the period you choose." : "This module will be available in a later phase.",',
);
source = source.replaceAll("import.meta.url", JSON.stringify(original.href));
await import(
  "data:text/javascript;base64," + Buffer.from(source).toString("base64")
);
