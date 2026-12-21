import type { Metadata } from "next";
import Link from "@/components/Link";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import CopyButton from "@/components/CopyButton";
import StarNudge from "@/components/StarNudge";
import { breadcrumbSchema } from "@/lib/breadcrumbs";
import { personSchema } from "@/lib/author";
import { GITHUB_URL } from "@/lib/site";
import { SYMBOL_NOTES } from "@/lib/symbol-notes";

const DESCRIPTION =
  "latexci is made by Sitraka Forler, systems architect in Luxembourg and lecturer in data science. How the pages are checked, and how to cite the site.";

export const metadata: Metadata = {
  title: "About latexci and its author, Sitraka Forler",
  description: DESCRIPTION,
  alternates: { canonical: "/about" },
  openGraph: { title: "About latexci and its author, Sitraka Forler", description: DESCRIPTION, url: "/about", type: "profile" },
  twitter: { card: "summary_large_image", title: "About latexci and its author, Sitraka Forler" },
};

const aboutSchema = {
  "@context": "https://schema.org",
  "@type": "AboutPage",
  url: "https://latexci.com/about",
  name: "About latexci and its author, Sitraka Forler",
  inLanguage: "en",
  about: { "@type": "WebSite", name: "latexci", url: "https://latexci.com" },
  author: personSchema,
  mainEntity: personSchema,
};

const CITATION = String.raw`@misc{forler_latexci,
  author = {Forler, Sitraka},
  title  = {latexci: free {LaTeX} tools in the browser},
  year   = {2026},
  url    = {https://latexci.com}
}`;

const NOTES = Object.values(SYMBOL_NOTES);
const COMMANDS = NOTES.reduce((n, note) => n + note.variants.length, 0);

export default function AboutPage() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema({ name: "About", path: "/about" })) }} />
      <Navbar />

      <main className="paper" style={{ flex: 1, width: "100%", boxSizing: "border-box", paddingBottom: "3rem" }}>
        <header className="titleblock">
          <h1>About latexci</h1>
          <p className="subtitle">Free LaTeX tools, made by one person</p>
          <p className="authors"><a href="https://sitraka.lu/about/" rel="author me">Sitraka Forler</a>, Luxembourg</p>
        </header>

        <h2><span className="secnum">1</span>Who makes it</h2>
        <p>
          latexci is designed, written and maintained by{" "}
          <a href="https://sitraka.lu/about/" rel="author me">Sitraka Forler</a>, a systems architect in
          Luxembourg who also teaches data science and machine learning in French universities and
          engineering schools. He holds a master&rsquo;s degree from the Aix-Marseille School of Economics and
          co-wrote a chapter of{" "}
          <a href="https://scholar.google.com/citations?user=OLiHYHIAAAAJ" rel="noopener"><i>Topical Issues in International Development and Economics</i></a>{" "}
          (Cambridge Scholars Publishing, 2023).
        </p>
        <p>
          The site gathers the small jobs that surround a LaTeX document and that an editor leaves to you:
          turning a DOI into a clean entry, a Word file into source, a .bib file into an APA list for a
          colleague, or finding the command behind a symbol.
        </p>

        <h2><span className="secnum">2</span>How the pages are checked</h2>
        <ul>
          <li>
            <b>Symbols.</b> The {NOTES.length} annotated <Link href="/tools/symbols">symbol pages</Link> compare{" "}
            {COMMANDS} ways of typing something. Each one was compiled with pdfLaTeX (TeX Live 2026), loading only
            the package shown.
          </li>
          <li>
            <b>Citations.</b> The <Link href="/tools/bibtex-to-apa">APA</Link> and{" "}
            <Link href="/tools/bibtex-to-mla">MLA</Link> formatter runs the official Citation Style Language
            files, and its output is tested against sample entries published by the APA and the MLA.
          </li>
          <li>
            <b>Resumes.</b> The <Link href="/latex-resume-ats">guide to applicant tracking systems</Link> shows
            what two text extractors read in compiled PDFs.
          </li>
        </ul>
        <p>
          Something wrong? <a href={`${GITHUB_URL}/issues/new`} rel="noopener">Open an issue</a> or write to{" "}
          <a href="mailto:hello@sitraka.lu">hello@sitraka.lu</a>.
        </p>

        <h2><span className="secnum">3</span>Price and source code</h2>
        <p>
          Every tool is free, with no paid plan and no advertising. The{" "}
          <a href={GITHUB_URL} rel="noopener">source code</a> is on GitHub under the MIT licence. What the site
          records, and what it does not, is in the <Link href="/privacy">privacy policy</Link>.
        </p>

        <h2><span className="secnum">4</span>Citing latexci</h2>
        <p>If a tool helped with a paper or a course, you can cite it with this entry:</p>
        <figure style={{ margin: "1rem 0 0" }}>
          <div className="figure">
            <pre style={{ margin: 0, fontFamily: "var(--font-tt)", fontSize: "0.86rem", lineHeight: 1.6, whiteSpace: "pre-wrap", overflowWrap: "anywhere", color: "var(--fg)" }}>{CITATION}</pre>
            <div style={{ marginTop: "0.75rem" }}><CopyButton text={CITATION} label="Copy BibTeX" /></div>
          </div>
          <figcaption className="caption"><b>Figure 1.</b> BibTeX entry for the site.</figcaption>
        </figure>

        <h2><span className="secnum">5</span>Other work by the author</h2>
        <ul>
          <li><a href="https://sitraka.lu/">sitraka.lu</a>: events, open data and tools for Luxembourg.</li>
          <li><a href="https://sitraka.lu/teaching/">Courses</a> in data analytics and machine learning.</li>
          <li><a href="https://ecofinlearning.com/">ecofinlearning.com</a>: finance lessons for beginners.</li>
          <li><a href="https://medium.com/@sitrakaforler" rel="me noopener">Articles on Medium</a> and <a href="https://www.linkedin.com/in/sitraka-matthieu-forler/" rel="me noopener">LinkedIn</a>.</li>
        </ul>

        <StarNudge where="about" lead="Useful to you?" />
      </main>
      <SiteFooter />
    </div>
  );
}
