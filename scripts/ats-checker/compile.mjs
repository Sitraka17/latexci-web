// Compile the test resumes, one at a time with a pause (texlive.net is a free
// service), into lib/__tests__/fixtures/ats/:
//   node scripts/ats-checker/compile.mjs [id ...]
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { DOCS } from "./docs.mjs";

const OUT = join(import.meta.dirname, "../../lib/__tests__/fixtures/ats");
const ids = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(DOCS);

for (const [i, id] of ids.entries()) {
  if (i) await new Promise((r) => setTimeout(r, 5000));
  const form = new FormData();
  form.append("filecontents[]", DOCS[id]);
  form.append("filename[]", "document.tex");
  form.append("engine", "pdflatex");
  form.append("return", "pdf");
  const res = await fetch("https://texlive.net/cgi-bin/latexcgi", { method: "POST", body: form });
  const data = Buffer.from(await res.arrayBuffer());
  if (!res.ok || data.subarray(0, 5).toString() !== "%PDF-") {
    console.error(`${id}: HTTP ${res.status}\n${data.toString("utf8").slice(-1500)}`);
    process.exit(1); // stop at the first refusal
  }
  writeFileSync(join(OUT, `${id}.pdf`), data);
  console.log(`${id}: ${data.length} bytes`);
}
