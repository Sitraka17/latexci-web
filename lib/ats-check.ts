/**
 * lib/ats-check.ts: what a program reads in a resume PDF, and the LaTeX that
 * fixes it. Pure functions (no DOM, no pdf.js): lib/pdf-read.ts turns a PDF
 * into `PdfText`, `checkResume` turns that into a report.
 *
 * Two rules. No score and no "passes ATS": no commercial ATS was tested, so
 * the report only states what is in the text layer. And each finding must be
 * readable in the extracted text itself; when it depends on the reader, its
 * level is "check", not "fix".
 */

/** One run of text as drawn, in the order of the file. */
export interface TextRun {
  s: string;
  x: number;
  y: number;
  /** Width and font size, in points. */
  w: number;
  size: number;
  font: string;
  /** The run ends its line. */
  eol: boolean;
}
export interface PdfText {
  pages: { runs: TextRun[]; links: string[] }[];
  /** Pages in the file; more than `pages.length` when only the first were read. */
  pageCount: number;
  title: string;
  producer: string;
  creator: string;
}

export type FindingId =
  | "no-text" | "unmapped" | "accents" | "dates" | "columns" | "icons"
  | "ligatures" | "spaced" | "email" | "phone" | "headings";
export interface Finding {
  id: FindingId;
  level: "fix" | "check";
  /** Extracts of the document that show the problem. */
  evidence: string[];
}
export interface Report {
  findings: Finding[];
  /** Text in the order of the file. */
  text: string;
  /** Text read line by line across the page. */
  rows: string;
  email: string;
  phone: string;
  headings: string[];
  fonts: string[];
  words: number;
  pageCount: number;
  pagesRead: number;
  title: string;
  /** Written by a TeX engine (from the PDF producer and creator fields). */
  tex: boolean;
}

export interface Line { s: string; x: number; y: number; size: number; page: number }

/** Lines in the order of the file. */
export function streamLines(pdf: PdfText): Line[] {
  const out: Line[] = [];
  pdf.pages.forEach(({ runs }, page) => {
    let cur: TextRun[] = [];
    const flush = () => {
      const s = cur.map((r) => r.s).join("").replace(/[ \t\u00a0]+/g, " ").trim();
      const first = cur.find((r) => r.s.trim());
      if (s && first) out.push({ s, x: first.x, y: first.y, size: first.size, page });
      cur = [];
    };
    for (const r of runs) {
      cur.push(r);
      if (r.eol) flush();
    }
    flush();
  });
  return out;
}

/** Lines that share a baseline, left to right, for each page from the top. */
export function pageRows(lines: Line[]): { line: Line; index: number }[][] {
  const rows: { line: Line; index: number }[][] = [];
  const sorted = lines.map((line, index) => ({ line, index }))
    .sort((a, b) => a.line.page - b.line.page || b.line.y - a.line.y);
  for (const cell of sorted) {
    const row = rows[rows.length - 1];
    if (row && row[0].line.page === cell.line.page && Math.abs(row[0].line.y - cell.line.y) <= 2) row.push(cell);
    else rows.push([cell]);
  }
  for (const row of rows) row.sort((a, b) => a.line.x - b.line.x);
  return rows;
}

const MONTH = "(?:jan|feb|f\u00e9v|mar|apr|avr|may|mai|jun|juin|jul|juil|aug|ao\u00fb|sep|oct|okt|nov|dec|d\u00e9c|dez)[\\p{L}]*\\.?";
const POINT = `(?:(?:${MONTH}|\\d{1,2}[/.])\\s*)?(?:19|20)\\d{2}`;
const END = `(?:${POINT}|present|now|today|current|pr\u00e9sent|aujourd.hui|heute|actualidad)`;
const DATE_RANGE = new RegExp(`^\\(?${POINT}\\s*(?:-|\u2013|\u2014|to|\u00e0|bis)+\\s*${END}\\)?$`, "iu");
/** The line is a period and nothing else: "2019\u20132021", "Oct. 2023 \u2013 present". */
export const isDateLine = (s: string) => DATE_RANGE.test(s.trim());

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)*\.[A-Z]{2,}/i;
export const findEmail = (text: string) => text.match(EMAIL)?.[0] ?? "";

export function findPhone(text: string): string {
  // An ORCID iD is four groups of four digits: not a phone number.
  const clean = text.replace(/\d{4}-\d{4}-\d{4}-\d{3}[\dX]/g, " ");
  for (const m of clean.matchAll(/(?<![\w/.])(?:\+|\()?\d[\d ().\u2013-]{6,}\d/g)) {
    const s = m[0];
    const digits = s.replace(/\D/g, "");
    if (digits.length < 8 || digits.length > 15) continue;
    if (/^[+(0]/.test(s) || /^\d{3}[ .-]\d{3}[ .-]\d{4}$/.test(s)) return s.trim();
  }
  return "";
}

const HEADINGS: Record<"experience" | "education" | "other", string[]> = {
  experience: [
    "experience", "experiences", "work experience", "professional experience", "relevant experience", "research experience",
    "industry experience", "work history", "employment", "employment history", "professional background", "academic positions",
    "positions", "appointments", "academic appointments",
    "exp\u00e9rience professionnelle", "exp\u00e9riences professionnelles", "parcours professionnel",
    "berufserfahrung", "praktische erfahrung", "experiencia", "experiencia profesional", "experiencia laboral",
  ],
  education: [
    "education", "education and training", "academic background", "academic education", "qualifications", "degrees",
    "formation", "formations", "dipl\u00f4mes", "formation et dipl\u00f4mes", "\u00e9tudes", "ausbildung", "bildung", "studium",
    "educaci\u00f3n", "formaci\u00f3n", "formaci\u00f3n acad\u00e9mica",
  ],
  other: [
    "skills", "technical skills", "key skills", "core skills", "languages", "projects", "personal projects", "publications",
    "selected publications", "certifications", "certificates", "awards", "honors", "honours", "honors and awards",
    "awards and honors", "grants", "grants and awards", "teaching", "teaching experience", "talks", "service", "references",
    "profile", "summary", "professional summary", "about me", "interests", "volunteering", "activities",
    "comp\u00e9tences", "comp\u00e9tences techniques", "langues", "projets", "profil", "centres d'int\u00e9r\u00eat", "loisirs",
    "enseignement", "kenntnisse", "sprachen", "projekte", "habilidades", "competencias", "idiomas", "proyectos",
  ],
};
/** Letters only, no accents: "Compe\u00b4tences" and "Comp\u00e9tences" are the same key. */
const key = (s: string) => s.normalize("NFD").toLowerCase().replace(/&/g, "and").replace(/[^a-z]/g, "");
const HEADING_KIND = new Map(
  Object.entries(HEADINGS).flatMap(([kind, names]) => names.map((n) => [key(n), kind] as const)),
);
export const headingKind = (line: string) => (line.length <= 60 ? HEADING_KIND.get(key(line)) : undefined);

const ICON_FONT = /awesome|academicons|materialicon|materialdesign|marvosym|simpleicons|ionicons|typicons|entypo|ifsym|dingbats|wingdings|webdings|octicons/i;
const isBroken = (cp: number) =>
  (cp < 0x20 && cp !== 9 && cp !== 10 && cp !== 13) || (cp >= 0x7f && cp <= 0x9f) || cp === 0xfffd || (cp >= 0xe000 && cp <= 0xf8ff);
/** An invisible or unassigned character, written so that it can be seen. */
export const visible = (s: string) =>
  Array.from(s, (ch) => {
    const cp = ch.codePointAt(0)!;
    return isBroken(cp) ? `[U+${cp.toString(16).toUpperCase().padStart(4, "0")}]` : ch;
  }).join("");

// An accent on its own next to the letter it belongs to: "Zu \u00a8rich". The
// acute and grave also serve as apostrophes ("don\u00b4t"), so they count only
// before a letter that takes them.
const LONE_ACCENT = /\p{L}*\s?(?:[\u00a8\u02c6\u02c7\u02da\u02dc\u00b8](?=\s?\p{L})|[\u00b4`](?=\s?[aeiouyc]))\s?\p{L}+/giu;
const COMBINING = /\p{L}*\p{L}[\u0300-\u036f]\p{L}*/gu;
const SPACED = /(?:^|\s)((?:\p{L}\s){4,}\p{L})(?=\s|$)/gu;
const LIGATURE = /[\p{L}]*[\ufb00-\ufb06][\p{L}\ufb00-\ufb06]*/gu;

const uniq = (a: string[]) => [...new Set(a)];
const few = (a: string[], n = 3) => uniq(a.map((s) => visible(s.trim())).filter(Boolean)).slice(0, n);
const matches = (text: string, re: RegExp) => [...text.matchAll(re)].map((m) => m[1] ?? m[0]);

/** Rows of a page whose two halves come from different blocks of the file. */
export function columnRows(lines: Line[]): string[] {
  const out: { page: number; s: string }[] = [];
  for (const row of pageRows(lines)) {
    // Dates in their own box have their own finding.
    const cells = row.filter((c) => !isDateLine(c.line.s));
    for (let i = 1; i < cells.length; i++) {
      if (Math.abs(cells[i].index - cells[i - 1].index) > 1) {
        out.push({ page: row[0].line.page, s: `${cells[i - 1].line.s}   ${cells[i].line.s}` });
        break;
      }
    }
  }
  // Fewer than three such rows on a page is a header or a small table.
  return out.filter((r) => out.filter((q) => q.page === r.page).length >= 3).map((r) => r.s);
}

/** Two or more periods in a row, with no job between them. */
export function detachedDates(lines: Line[]): string[] {
  const out: string[] = [];
  let run: string[] = [];
  for (const { s } of [...lines, { s: "" }]) {
    if (isDateLine(s)) { run.push(s); continue; }
    if (run.length >= 2) out.push(...run);
    run = [];
  }
  return out;
}

export function checkResume(pdf: PdfText): Report {
  const lines = streamLines(pdf);
  const text = lines.map((l) => l.s).join("\n");
  const rows = pageRows(lines).map((r) => r.map((c) => c.line.s).join("   ")).join("\n");
  const runs = pdf.pages.flatMap((p) => p.runs);
  const links = pdf.pages.flatMap((p) => p.links);
  const headings = uniq(lines.filter((l) => headingKind(l.s)).map((l) => l.s));
  const report: Report = {
    findings: [], text, rows,
    email: findEmail(text), phone: findPhone(text), headings,
    fonts: uniq(runs.filter((r) => r.s.trim()).map((r) => r.font.replace(/^[A-Z]{6}\+/, "")).filter(Boolean)),
    words: text.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length,
    pageCount: pdf.pageCount, pagesRead: pdf.pages.length,
    title: pdf.title.trim(),
    tex: /tex|dvips|dvipdfm/i.test(`${pdf.producer} ${pdf.creator}`),
  };
  const add = (id: FindingId, level: Finding["level"], evidence: string[] = []) => report.findings.push({ id, level, evidence });

  // A scan, or text turned into outlines: nothing else can be judged.
  if ((text.match(/\p{L}/gu) ?? []).length < 20) {
    add("no-text", "fix");
    return report;
  }

  const icons = runs.filter((r) => ICON_FONT.test(r.font) && r.s.trim());
  const broken = runs.filter((r) => !ICON_FONT.test(r.font) && Array.from(r.s).some((ch) => isBroken(ch.codePointAt(0)!)));
  if (broken.length) add("unmapped", "fix", few(broken.map((r) => r.s.slice(0, 60))));

  const lone = matches(text, LONE_ACCENT);
  const combining = matches(text, COMBINING);
  if (lone.length) add("accents", "fix", few(lone));
  else if (combining.length) add("accents", "check", few(combining));

  const dates = detachedDates(lines);
  if (dates.length) add("dates", "fix", few(dates, 4));

  const cols = columnRows(lines);
  if (cols.length) add("columns", "check", few(cols));
  if (icons.length) add("icons", "check", few(icons.map((r) => r.s), 6));

  const lig = matches(text, LIGATURE);
  if (lig.length) add("ligatures", "check", few(lig));
  const spaced = matches(text, SPACED);
  if (spaced.length) add("spaced", "check", few(spaced));

  if (!report.email) add("email", "check", links.some((l) => /^mailto:/i.test(l)) ? ["mailto link"] : []);
  if (!report.phone) add("phone", "check");
  const kinds = new Set(headings.map(headingKind));
  if (!kinds.has("experience") && !kinds.has("education")) add("headings", "check", headings.slice(0, 4));

  return report;
}

/** What the counter receives: a range, never a detail of the document. */
export const findingsBucket = (n: number) => (n === 0 ? "0" : n <= 2 ? "1-2" : "3-up");
