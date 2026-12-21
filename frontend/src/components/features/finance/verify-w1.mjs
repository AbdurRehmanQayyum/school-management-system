import { readFileSync } from "node:fs";
// Preserve all 119 W1 assertions, adapting only the two obsolete placeholder
// expectations for the implemented Exams and Finance landing pages.
const original = new URL(
  "../../../../scripts/verify-http.mjs",
  import.meta.url,
);
let source = readFileSync(original, "utf8");
const marker = '"This module will be available in a later phase.",';
if (!source.includes(marker))
  throw new Error("W1 placeholder inventory changed; review this adapter.");
source = source.replace(
  marker,
  'feature === "exams" ? "Plan assessments, record marks and publish results for your school." : feature === "finance" ? "See fee collections, other income and expenses for the period you choose." : "This module will be available in a later phase.",',
);
source = source.replaceAll("import.meta.url", JSON.stringify(original.href));
await import(
  "data:text/javascript;base64," + Buffer.from(source).toString("base64")
);
