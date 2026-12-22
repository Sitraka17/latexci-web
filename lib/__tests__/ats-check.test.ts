import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  checkResume, columnRows, findEmail, findPhone, findingsBucket, headingKind, isDateLine, visible,
  type PdfText, type TextRun,
} from "@/lib/ats-check";
import { PDFJS_DIR, PDFJS_VERSION, readPdf, type PdfJs } from "@/lib/pdf-read";
import { cleanEvent } from "@/lib/counter";

const root = process.cwd();
const fixture = (id: string) => new Uint8Array(readFileSync(join(root, `lib/__tests__/fixtures/ats/${id}.pdf`)));
const pdfjs = async () => (await import("pdfjs-dist/legacy/build/pdf.mjs")) as unknown as PdfJs;
const check = async (id: string) => checkResume(await readPdf(await pdfjs(), fixture(id)));
const ids = (r: { findings: { id: string }[] }) => r.findings.map((f) => f.id);

/** One run per line, top to bottom, unless a position is given. */
const doc = (lines: (string | Partial<TextRun>)[], links: string[] = []): PdfText => ({
  pages: [{
    links,
    runs: lines.map((l, i) => ({
      s: "", x: 50, y: 800 - 12 * i, w: 100, size: 10, font: "ABCDEF+LMRoman10-Regular", eol: true,
      ...(typeof l === "string" ? { s: l } : l),
    })),
  }],
  pageCount: 1, title: "", producer: "pdfTeX-1.40.29", creator: "TeX",
});
const GOOD = [
  "Jane Doe", "jane@example.com | +33 6 12 34 56 78", "Experience", "Data Engineer, Acme, 2021\u20132024",
  "Built the billing pipeline", "Education", "MSc Statistics, 2019",
];
const plus = (...lines: (string | Partial<TextRun>)[]) => checkResume(doc([...GOOD, ...lines]));

describe("real PDFs", () => {
  it("finds the four planted problems, and only those", async () => {
    const r = await check("before");
    expect(ids(r)).toEqual(["accents", "dates", "columns", "icons"]);
    expect(r.email).toBe("zoe.muller@example.com");
    expect(r.phone).toBe("+33 6 12 34 56 78");
    // The example shown on the page. After an intended change: vitest run -u.
    await expect(JSON.stringify(r, null, 1) + "\n").toMatchFileSnapshot("../ats-sample.json");
  });
  it.each(["after", "builder-industry", "builder-academic"])("%s: nothing to report", async (id) => {
    const r = await check(id);
    expect(ids(r)).toEqual([]);
    expect(r.tex).toBe(true);
  });
  it("a page without text gives that finding alone", async () => {
    expect(ids(await check("blank"))).toEqual(["no-text"]);
  });
  it("locked and damaged files are refused by name", async () => {
    await expect(check("locked")).rejects.toMatchObject({ name: "PasswordException" });
    await expect(readPdf(await pdfjs(), new TextEncoder().encode("not a pdf"))).rejects.toMatchObject({ name: "InvalidPDFException" });
  });
});

describe("findings", () => {
  it("a plain resume has none", () => expect(ids(plus())).toEqual([]));
  it("accents: split ones are reported, apostrophes and real letters are not", () => {
    expect(ids(plus("Universit\u00a8at Z\u00a8urich"))).toEqual(["accents"]);
    expect(plus("Universita\u0308t").findings[0]).toMatchObject({ id: "accents", level: "check" });
    expect(ids(plus("Universit\u00e4t Z\u00fcrich, I don\u00b4t, it\u00b4s"))).toEqual([]);
  });
  it("dates: two periods in a row are reported, one under its job is not", () => {
    expect(ids(plus("2021\u20132024", "Oct. 2019 \u2013 present"))).toEqual(["dates"]);
    expect(ids(plus("Analyst", "2019\u20132021", "Intern", "2018\u20132019"))).toEqual([]);
  });
  it("columns: a sidebar is reported, a small header and a label column are not", () => {
    const col = (n: number) => [
      ...Array.from({ length: n }, (_, i) => ({ s: `left ${i}`, x: 50, y: 300 - 12 * i })),
      ...Array.from({ length: n }, (_, i) => ({ s: `right ${i}`, x: 250, y: 300 - 12 * i })),
    ];
    expect(ids(plus(...col(4)))).toEqual(["columns"]);
    expect(ids(plus(...col(2)))).toEqual([]);
    const label = Array.from({ length: 5 }, (_, i) => [
      { s: `Label ${i}`, x: 50, y: 300 - 12 * i }, { s: `value ${i}`, x: 150, y: 300 - 12 * i },
    ]).flat();
    expect(columnRows([...label].map((l) => ({ ...l, size: 10, page: 0 })))).toEqual([]);
  });
  it("icons, unmapped characters, ligatures, spaced letters", () => {
    expect(ids(plus({ s: "\uf0e0", font: "ABCDEF+FontAwesome5Free-Solid" }))).toEqual(["icons"]);
    expect(plus("e\u0003cient").findings[0]).toEqual({ id: "unmapped", level: "fix", evidence: ["e[U+0003]cient"] });
    expect(ids(plus("e\ufb03ciency"))).toEqual(["ligatures"]);
    expect(ids(plus("E X P E R T I S E"))).toEqual(["spaced"]);
    expect(ids(plus("Python, R, C, C++, SQL"))).toEqual([]);
  });
  it("contact details and headings", () => {
    const r = checkResume(doc(["Jane Doe, engineer in Paris", "Career so far", "Things I like to do"], ["mailto:jane@example.com"]));
    expect(ids(r)).toEqual(["email", "phone", "headings"]);
    expect(r.findings[0].evidence).toEqual(["mailto link"]);
  });
});

describe("recognisers", () => {
  it("periods", () => {
    for (const s of ["2021\u20132024", "Oct. 2023 \u2013 present", "09/2019 - 06/2021", "f\u00e9vr. 2020 \u00e0 ao\u00fbt 2021", "(2019-2021)"]) expect(isDateLine(s), s).toBe(true);
    for (const s of ["2021", "Engineer, 2019\u20132021", "Python", "12"]) expect(isDateLine(s), s).toBe(false);
  });
  it("phone numbers, not years, ORCID iDs or DOIs", () => {
    expect(findPhone("call (555) 123-4567")).toBe("(555) 123-4567");
    expect(findPhone("555-123-4567")).toBe("555-123-4567");
    expect(findPhone("06 12 34 56 78")).toBe("06 12 34 56 78");
    for (const s of ["2019\u20132021", "ORCID 0000-0002-1825-0097", "doi 10.1000/0123456789", "Grant 123456789"]) expect(findPhone(s), s).toBe("");
  });
  it("email and headings, accents split or not", () => {
    expect(findEmail("mail: a.b+c@uni-x.ac.uk,")).toBe("a.b+c@uni-x.ac.uk");
    expect(headingKind("Work Experience:")).toBe("experience");
    expect(headingKind("Formation")).toBe("education");
    expect(headingKind("Compe\u00b4tences")).toBe("other");
    expect(headingKind("Experience with Python")).toBeUndefined();
  });
  it("invisible characters are written out", () => expect(visible("a\u0083\ue001")).toBe("a[U+0083][U+E001]"));
});

describe("privacy and shipping", () => {
  it("the counter gets a range only", () => {
    expect([0, 1, 2, 3, 9].map(findingsBucket)).toEqual(["0", "1-2", "1-2", "3-up", "3-up"]);
    expect(cleanEvent({ t: "ats_check", p: "/tools/ats-checker", x: "3-up" })?.target).toBe("3-up");
  });
  it("public/vendor/pdfjs is the unmodified npm build of the version named in the code", () => {
    const pkg = JSON.parse(readFileSync(join(root, "node_modules/pdfjs-dist/package.json"), "utf8"));
    expect(pkg.version).toBe(PDFJS_VERSION);
    for (const f of ["pdf.min.mjs", "pdf.worker.min.mjs"]) {
      const shipped = readFileSync(join(root, "public", PDFJS_DIR, f));
      expect(shipped.equals(readFileSync(join(root, "node_modules/pdfjs-dist/legacy/build", f))), f).toBe(true);
    }
    expect(existsSync(join(root, "public", PDFJS_DIR, "LICENSE"))).toBe(true);
  });
});
