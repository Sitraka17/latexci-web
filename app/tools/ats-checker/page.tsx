import type { Metadata } from "next";
import Link from "@/components/Link";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import RelatedTools from "@/components/RelatedTools";
import AtsChecker from "@/components/AtsChecker";
import Faq from "@/components/Faq";
import { personSchema } from "@/lib/author";
import { breadcrumbSchema } from "@/lib/breadcrumbs";
import type { Report } from "@/lib/ats-check";
import sample from "@/lib/ats-sample.json";
import "./ats.css";

const DESCRIPTION =
  "Drop your LaTeX resume PDF and see the text an ATS gets from it: split accents, merged columns, icons, lost dates, with the LaTeX fix. Free, never uploaded.";

export const metadata: Metadata = {
  title: "LaTeX Resume ATS Checker: See What Software Reads",
  description: DESCRIPTION,
  keywords: [
    "latex ats checker", "latex resume ats checker", "latex resume ats", "is latex resume ats friendly",
    "ats friendly latex resume", "latex cv ats", "resume pdf text extraction",
  ],
  alternates: { canonical: "/tools/ats-checker" },
  openGraph: {
    title: "LaTeX Resume ATS Checker | latexci",
    description: "See the text software reads in your resume PDF, and the LaTeX that fixes it.",
    url: "/tools/ats-checker",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "LaTeX Resume ATS Checker | latexci" },
};

const FAQS = [
  {
    q: "Is a LaTeX resume ATS-friendly?",
    a: "It can be. An applicant tracking system starts from the text inside the PDF, and LaTeX can write that text cleanly or badly depending on the font encoding, the layout and the icons. The checker shows you which case yours is.",
  },
  {
    q: "Does this tell me whether my resume will pass an ATS?",
    a: "No, and no public tool can promise it. Each employer sets up its own software, and we tested no commercial product. The checker shows the raw text any parser starts from and the problems visible in it.",
  },
  {
    q: "Why is there no score?",
    a: "A score would suggest that we know how employers rank resumes. We do not. A list of what was misread, with its correction, is something you can act on.",
  },
  {
    q: "Is my resume uploaded?",
    a: "No. The PDF is opened by your browser and stays on your device. The site only counts that a check was run and whether it gave 0, 1 to 2, or 3 or more findings.",
  },
  {
    q: "Does it work with a resume made in Word or Canva?",
    a: "Yes for the extracted text and the findings. The corrections are written for LaTeX, so they are left out when the PDF does not come from LaTeX.",
  },
  {
    q: "I use XeLaTeX or LuaLaTeX. Do I need the T1 line?",
    a: "No. The T1 encoding and the glyphtounicode line are for pdfLaTeX. XeLaTeX and LuaLaTeX use Unicode fonts, so accents are normally stored as single characters. Columns, icons and dates matter with every engine.",
  },
];

const ld = [
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "LaTeX Resume ATS Checker | latexci",
    description: DESCRIPTION,
    url: "https://latexci.com/tools/ats-checker",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web Browser",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    author: personSchema,
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  },
  breadcrumbSchema({ name: "LaTeX Resume ATS Checker", path: "/tools/ats-checker" }),
];

export default function AtsCheckerPage() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      {ld.map((s, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(s) }} />)}
      <Navbar />
      <main style={{ flex: 1 }}>
        <header className="tool-head">
          <h1>LaTeX resume ATS checker</h1>
          <p className="lede">
            Applicant tracking systems (ATS) work on the text inside your PDF, not on what you see. Drop your resume
            to read that text, find what breaks, and copy the LaTeX that fixes it.
          </p>
        </header>

        <AtsChecker sample={sample as Report} sampleImage={{ src: "/guides/ats/example.png", size: { width: 1170, height: 420 } }} />

        <section className="paper ats-paper" aria-label="About the ATS checker">
          <h2><span className="secnum">1</span>What the checker looks for</h2>
          <p>
            The example above is a real PDF made with pdfLaTeX. On paper nothing is wrong. In the file, the name
            Müller is written with a separate accent, the envelope icon is a # sign, and both dates come after both
            jobs. Table 1 lists every check.
          </p>
          <div style={{ overflowX: "auto", margin: "1.25rem 0 0" }}>
            <table className="booktabs">
              <thead><tr><th>Check</th><th>Usual cause in LaTeX</th></tr></thead>
              <tbody>
                <tr><td>Text present</td><td>Scanned page, or text converted to outlines</td></tr>
                <tr><td>Characters without a Unicode value</td><td>Fonts with no character map</td></tr>
                <tr><td>Split accents, stored ligatures</td><td>Default OT1 encoding, no <code>glyphtounicode</code></td></tr>
                <tr><td>Dates away from their jobs</td><td>A date column in its own <code>minipage</code></td></tr>
                <tr><td>Columns read as one line</td><td>Sidebars made with <code>minipage</code> or <code>paracol</code></td></tr>
                <tr><td>Icons read as characters</td><td><code>fontawesome5</code>, <code>academicons</code></td></tr>
                <tr><td>Words spread into letters</td><td>Wide letter spacing in headings</td></tr>
                <tr><td>Email, phone, usual headings</td><td>Details behind an icon or a link, original titles</td></tr>
              </tbody>
            </table>
          </div>
          <p className="caption"><b>Table 1.</b> The checks. &ldquo;To fix&rdquo; marks text that is wrong in the file; &ldquo;to check&rdquo; marks what depends on the reader, or on your intention.</p>

          <h2><span className="secnum">2</span>Why there are two readings</h2>
          <p>
            A PDF stores pieces of text with positions, not paragraphs. Some programs follow the order in which the
            pieces were written, others sort them across the page. The two buttons above the extracted text show both.
            When they tell the same story, your layout is safe for either kind. When the second one puts a skill in
            front of a job title, a single column is the reliable answer.
          </p>

          <h2><span className="secnum">3</span>What it cannot tell you</h2>
          <p>
            This is not an ATS, and no commercial ATS was tested to build it. It reads your file with{" "}
            <a href="https://mozilla.github.io/pdf.js/" rel="noopener">pdf.js</a>, the PDF reader of Firefox. Other
            extractors guess spaces and line order differently: a date pushed to the right margin with{" "}
            <code>\hfill</code>, for instance, is read in place here but was moved below its job by another tool in{" "}
            <Link href="/latex-resume-ats">our tests on 15 resume PDFs</Link>. The checker does not judge your
            wording either, or compare it with a job offer.
          </p>

          <h2><span className="secnum">4</span>Start from a layout that reads well</h2>
          <p>
            We ran the checker on the two English examples of our{" "}
            <Link href="/tools/cv-builder">LaTeX resume builder</Link>, and it had nothing to report. You can also
            start from the source of the <Link href="/tools/templates/cv">academic CV template</Link> or the{" "}
            <Link href="/tools/templates/cv-photo">one-page resume template</Link>, then check the PDF you obtain.
          </p>

          <h2>Appendix A&ensp;Questions</h2>
          <Faq items={FAQS} name="ats-faq" />

          <h2>Appendix B&ensp;Credits</h2>
          <p>
            PDF reading by pdf.js, version 6.5.438 (Mozilla, Apache License 2.0), unmodified. The checks were written by{" "}
            <Link href="/about" rel="author">Sitraka Forler</Link>; their source is{" "}
            <a href="https://github.com/Sitraka17/latexci-web/blob/main/lib/ats-check.ts" rel="noopener">on GitHub</a>.
          </p>

          <RelatedTools tools={[
            { label: "Is a LaTeX resume ATS-friendly?", href: "/latex-resume-ats" },
            { label: "LaTeX resume builder", href: "/tools/cv-builder" },
            { label: "ORCID to LaTeX CV", href: "/orcid-to-latex-cv" },
          ]} />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
