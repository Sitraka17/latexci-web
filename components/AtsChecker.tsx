"use client";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { useDropzone } from "react-dropzone";
import CopyButton from "@/components/CopyButton";
import { PageImage, Verbatim, type PngSize } from "@/components/ExtractFigure";
import StarNudge from "@/components/StarNudge";
import { checkResume, findingsBucket, visible, type Finding, type FindingId, type Report } from "@/lib/ats-check";
import { MAX_PDF_BYTES, MAX_PDF_PAGES, PDFJS_DIR, readPdf, type PdfJs } from "@/lib/pdf-read";
import { track } from "@/lib/track";

const PREAMBLE = "\\usepackage[T1]{fontenc}\n\\usepackage{lmodern}\n\\input{glyphtounicode}\n\\pdfgentounicode=1";

/** What each finding means, and the LaTeX that removes it. */
const ADVICE: Record<FindingId, { title: string; body: ReactNode; latex?: string }> = {
  "no-text": {
    title: "There is no text to read",
    body: "The pages hold images or outlines only. Software that does not run character recognition gets an empty document. Compile the PDF from its source instead of scanning it, printing it to an image, or converting text to curves.",
  },
  unmapped: {
    title: "Some characters have no Unicode value",
    body: "They look right on the page, but the file does not say which letters they are, so words come out with holes. With pdfLaTeX, load a font that carries this information and write the map:",
    latex: PREAMBLE,
  },
  accents: {
    title: "Accents are separated from their letters",
    body: "The accent and the letter come out as two characters, so a search for the name as you spell it can miss it. This is what pdfLaTeX’s default font encoding does. In the T1 encoding, an accented letter is a single character:",
    latex: PREAMBLE,
  },
  dates: {
    title: "Dates are separated from their jobs",
    body: "Several periods follow one another with no job title between them: the date column was read as its own block. Write each date on the line of its job:",
    latex: "\\textbf{Data Engineer}, Acme Analytics, 2021--2024\\par",
  },
  columns: {
    title: "Two columns share the same lines",
    body: "Software that follows the order of the file reads one column, then the other. Software that reads across the page joins them, as in the lines above. A single column reads the same both ways:",
    latex: "\\section*{Experience}\n\\textbf{Data Engineer}, Acme Analytics, 2021--2024\\par\n\\section*{Skills}\nPython, SQL, R",
  },
  icons: {
    title: "Icons come out as stray characters",
    body: "An icon font draws an envelope or a phone, but the text layer holds an unrelated character next to your contact details. Use words, or nothing at all, with a visible separator:",
    latex: "jane@example.com | +33 6 12 34 56 78 | linkedin.com/in/janedoe",
  },
  ligatures: {
    title: "Letters are stored as ligatures",
    body: "“fi” or “ffi” is one special character here, so “efficiency” may not match a search for the plain word. These lines make pdfLaTeX write the separate letters:",
    latex: "\\input{glyphtounicode}\n\\pdfgentounicode=1",
  },
  spaced: {
    title: "A word is spread into single letters",
    body: <>Wide letter spacing, for example with <code>\textls</code> or <code>\so</code>, was read as spaces between letters. Keep the heading plain:</>,
    latex: "\\section*{Experience}",
  },
  email: {
    title: "No email address in the text",
    body: "If the address sits behind an icon or a word, only the link holds it. Write it out:",
    latex: "\\href{mailto:jane@example.com}{jane@example.com}",
  },
  phone: {
    title: "No phone number recognised",
    body: "Fine if you left it out on purpose. Otherwise write it as text, with its country code: +33 6 12 34 56 78.",
  },
  headings: {
    title: "No usual heading for experience or education",
    body: "We looked for common names in English, French, German and Spanish, each alone on its line. Original titles are harder to recognise for software and for a reader in a hurry:",
    latex: "\\section*{Experience}\n\\section*{Education}",
  },
};
const LEVEL = { fix: "To fix", check: "To check" } as const;

function FindingItem({ f, tex }: { f: Finding; tex: boolean }) {
  const a = ADVICE[f.id];
  const mailto = f.id === "email" && f.evidence.length > 0;
  return (
    <li className="ats-finding">
      <h3>{a.title} <span className={`ats-level is-${f.level}`}>{LEVEL[f.level]}</span></h3>
      {f.evidence.length > 0 && !mailto && (
        <p className="ats-evidence"><span>Read in the file:</span> {f.evidence.map((e) => <code key={e}>{visible(e)}</code>)}</p>
      )}
      <p>{a.body}</p>
      {a.latex && tex && (
        <div className="ats-fix">
          <pre>{a.latex}</pre>
          <CopyButton text={a.latex} label="Copy" />
        </div>
      )}
    </li>
  );
}

function ReportView({ report, name, example }: { report: Report; name: string; example?: { src: string; size: PngSize } }) {
  const [mode, setMode] = useState<"text" | "rows">("text");
  const { findings } = report;
  const count = findings.length === 0 ? "nothing to report" : `${findings.length} ${findings.length === 1 ? "point" : "points"} to look at`;
  const found: [string, ReactNode][] = [
    ["Email", report.email || <i>not found</i>],
    ["Phone", report.phone || <i>not found</i>],
    ["Headings", report.headings.join(", ") || <i>none recognised</i>],
    ["PDF title", report.title || <i>empty</i>],
    ["Fonts", report.fonts.join(", ") || <i>none</i>],
    ["Length", `${report.pageCount} ${report.pageCount === 1 ? "page" : "pages"}, ${report.words} words`],
  ];
  return (
    <div className="ats-report">
      <h2 className="ats-title">{example ? "Example: " : ""}<span className="ats-name">{name}</span>, {count}</h2>
      {report.pagesRead < report.pageCount && <p className="note"><b>Note.</b> Only the first {report.pagesRead} pages were read.</p>}
      {!report.tex && (
        <p className="note"><b>Note.</b> This PDF does not say it was made with LaTeX. The findings still hold; the LaTeX corrections are left out.</p>
      )}
      <div className={`ats-cols${findings.length ? "" : " is-clean"}`}>
        <div className="ats-left">
          <figure>
            <div className="xfig">
              {example && (
                <PageImage src={example.src} size={example.size} scale={0.45}
                  alt="A clean two-column resume for Zoë Müller, with contact icons and dates on the right" />
              )}
              <div className="ats-modes" role="group" aria-label="Reading order">
                <button type="button" aria-pressed={mode === "text"} onClick={() => setMode("text")}>Order of the file</button>
                <button type="button" aria-pressed={mode === "rows"} onClick={() => setMode("rows")}>Across the page</button>
              </div>
              <div className="ats-text" tabIndex={0} role="region" aria-label="Extracted text">
                <Verbatim text={visible((mode === "text" ? report.text : report.rows) || "(empty)")} wrap />
              </div>
            </div>
            <figcaption className="tool-caption">
              <b>Figure 1.</b> {example ? "The page as printed, and the text a program gets from it." : "The text a program gets from your PDF."}
            </figcaption>
          </figure>
        </div>
        <div className="ats-right">
          {findings.length > 0 ? (
            <ol className="ats-findings">{findings.map((f) => <FindingItem key={f.id} f={f} tex={report.tex} />)}</ol>
          ) : (
            <p className="note" style={{ marginTop: 0 }}>
              <b>Nothing to report.</b> None of the problems we look for appears in this file. Still read the
              extracted text once, from top to bottom: you are the only one who knows what it should say.
            </p>
          )}
        </div>
        <div className="ats-table">
          <table className="booktabs ats-found">
            <thead><tr><th colSpan={2}>What was read</th></tr></thead>
            <tbody>{found.map(([k, v]) => <tr key={k}><td>{k}</td><td>{v}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const loadPdfJs = async (): Promise<PdfJs> => {
  // Served as is from public/vendor, outside the bundle, and only when a file is dropped.
  const url = `${PDFJS_DIR}/pdf.min.mjs`;
  const lib = (await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url)) as PdfJs;
  lib.GlobalWorkerOptions.workerSrc = `${PDFJS_DIR}/pdf.worker.min.mjs`;
  return lib;
};

function failure(err: unknown): string {
  const name = (err as { name?: string } | null)?.name;
  if (name === "PasswordException") return "This PDF is protected by a password. Export a copy without one and try again.";
  if (name === "InvalidPDFException") return "This file is not a readable PDF. It may be damaged or only renamed to .pdf.";
  if (!("withResolvers" in Promise)) return "Your browser is too old to read PDFs here. Update it, or use another one, and try again.";
  return "The PDF could not be read in this browser. Reload the page and try again, or try another browser.";
}

export default function AtsChecker({ sample, sampleImage }: { sample: Report; sampleImage: { src: string; size: PngSize } }) {
  const [state, setState] = useState<{ id: number; name: string; report: Report } | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const latest = useRef(0);

  const read = useCallback(async (file: File) => {
    const job = ++latest.current;
    setBusy(file.name); setError(""); setState(null);
    try {
      const data = new Uint8Array(await file.arrayBuffer());
      const report = checkResume(await readPdf(await loadPdfJs(), data));
      if (job !== latest.current) return;
      setState({ id: job, name: file.name, report });
      track("ats_check", { x: findingsBucket(report.findings.length) });
    } catch (err) {
      if (job === latest.current) setError(failure(err));
    } finally {
      if (job === latest.current) setBusy("");
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { "application/pdf": [".pdf"] }, maxFiles: 1, maxSize: MAX_PDF_BYTES,
    onDrop: (accepted, rejected) => {
      if (accepted[0]) { void read(accepted[0]); return; }
      const code = rejected[0]?.errors[0]?.code;
      setState(null);
      setError(code === "file-too-large" ? "This file is larger than 10 MB." : code === "too-many-files" ? "Drop one PDF at a time." : "This is not a PDF file.");
    },
  });

  return (
    <div className="ats">
      <div {...getRootProps({ role: "button", "aria-label": "Choose a PDF, or drop it here" })} className={`tool-frame ats-drop${isDragActive ? " is-active" : ""}`}>
        <input {...getInputProps({ "aria-label": "Resume (PDF)" })} />
        <svg width="28" height="35" viewBox="0 0 34 42" aria-hidden="true">
          <path d="M2 1h20l10 10v30H2z" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path d="M22 1v10h10M8 20h18M8 26h18M8 32h12" fill="none" stroke="currentColor" strokeWidth="1.2" />
        </svg>
        <div>
          <p className="ats-drop-main">{isDragActive ? "Release to read the file." : state ? "Drop another PDF, or click to choose one." : "Drop your resume PDF here, or click to choose it."}</p>
          <p className="ats-drop-sub">Read in your browser, never uploaded. 10{"\u00a0"}MB and {MAX_PDF_PAGES}{"\u00a0"}pages at most.</p>
        </div>
      </div>
      <div aria-live="polite">
        {busy && <p className="note"><b>Reading.</b> {busy}</p>}
        {error && <p className="note ats-error" role="alert"><b>Not read.</b> {error}</p>}
      </div>
      {state
        ? <><ReportView key={state.id} report={state.report} name={state.name} /><StarNudge where="ats" lead="Useful?" /></>
        : !busy && <ReportView report={sample} name="zoe-muller.pdf" example={sampleImage} />}
    </div>
  );
}
