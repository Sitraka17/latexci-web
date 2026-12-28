import type { Metadata } from "next";
import { clampDescription } from "@/lib/snippet";
import type { CSSProperties } from "react";
import Link from "@/components/Link";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import SiteFooter from "@/components/SiteFooter";
import CopyButton from "@/components/CopyButton";
import { breadcrumbSchema } from "@/lib/breadcrumbs";
import {
  allTemplateIds,
  templateById,
  relatedTemplates,
  templateEditorHref,
  templatePackages,
  templateDocumentClass,
  CV_TEMPLATE_SEO,
} from "@/lib/seo-pages";

export const dynamicParams = false;

export function generateStaticParams() {
  return allTemplateIds().map((slug) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const t = templateById(slug);
  if (!t) return {};
  const path = `/tools/templates/${slug}`;
  const seo = CV_TEMPLATE_SEO[slug];
  const title = seo?.title ?? templateTitle(t.title);
  return {
    title,
    description: seo?.description ?? clampDescription(`${t.desc} Open it in the browser editor, free and without signup, or copy the full source.`),
    alternates: { canonical: path },
    openGraph: { title, description: clampDescription(t.desc), url: path, type: "website" },
    twitter: { card: "summary_large_image", title },
  };
}

// The layout appends " | latexci" (10 chars); keep the whole title within ~65.
function templateTitle(name: string): string {
  for (const t of [`${name}: Free LaTeX Template`, `${name} LaTeX Template`]) if (t.length <= 55) return t;
  return name;
}

const wrap: CSSProperties = { maxWidth: 860, margin: "0 auto", padding: "2.5rem 1.5rem 3.5rem" };
const h2: CSSProperties = { color: "var(--fg)", fontSize: "1.25rem", fontWeight: 700, letterSpacing: "-0.02em", margin: "2.5rem 0 0.9rem" };
const para: CSSProperties = { color: "var(--fg-muted)", fontSize: "0.95rem", lineHeight: 1.75, margin: "0 0 1rem" };
const chip: CSSProperties = {
  fontFamily: "var(--font-mono), monospace", fontSize: "0.75rem",
  padding: "0.2rem 0.55rem", borderRadius: 999,
  background: "var(--surface2)", border: "1px solid var(--border)", color: "var(--fg-muted)",
};

export default async function TemplatePage({ params }: Props) {
  const { slug } = await params;
  const t = templateById(slug);
  if (!t) notFound();

  const editorHref = templateEditorHref(t);
  const packages = templatePackages(t);
  const docClass = templateDocumentClass(t);
  const lineCount = t.source.split("\n").length;
  const related = relatedTemplates(t);

  const faqs = [
    {
      q: `Is the ${t.title} template free?`,
      a: "Yes. Every latexci template is free and needs no signup: the full source is on this page, free to copy and use in your own documents, including academic and commercial work. Open it in the browser editor or paste it into any TeX editor.",
    },
    {
      q: "How do I use this template?",
      a: "Click “Open in editor” to load it straight into the live LaTeX preview, or copy the source into Overleaf or your local TeX editor (TeX Live, MiKTeX).",
    },
  ];
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  const swSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: `${t.title} LaTeX template`,
    description: t.desc,
    programmingLanguage: "LaTeX",
    url: `https://latexci.com/tools/templates/${slug}`,
  };
  const breadcrumb = breadcrumbSchema(
    { name: "LaTeX Templates", path: "/tools/templates" },
    { name: t.title, path: `/tools/templates/${slug}` },
  );

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(swSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }} />
      <Navbar />
      <main style={{ flex: 1 }}>
        <div style={wrap}>
          <nav aria-label="Breadcrumb" style={{ fontSize: "0.8rem", color: "var(--fg-muted)", marginBottom: "1.5rem" }}>
            <Link href="/tools/templates" style={{ color: "var(--accent)", textDecoration: "none" }}>LaTeX templates</Link>
            <span style={{ margin: "0 0.5rem" }}>›</span>
            <span>{t.title}</span>
          </nav>

          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.5rem" }}>
            <h1 style={{ color: "var(--fg)", fontSize: "1.9rem", fontWeight: 800, letterSpacing: "-0.03em", margin: 0 }}>
              {CV_TEMPLATE_SEO[t.id]?.h1 ?? `${t.title} LaTeX Template`}
            </h1>
          </div>
          <p style={{ ...para, marginBottom: "1.5rem" }}>{t.desc}</p>
          {t.category === "CV" && (
            <p style={{ ...para, marginTop: "-0.75rem", marginBottom: "1.5rem" }}>
              {t.id.startsWith("cv-french") || t.id === "cv-academic-photo"
                ? <span lang="fr">Guide&nbsp;: <Link href="/cv-latex" hrefLang="fr" style={{ color: "var(--accent)" }}>modèle de CV LaTeX en français, typographie et usages</Link>.</span>
                : <>Guide: <Link href="/latex-resume-ats" style={{ color: "var(--accent)" }}>is a LaTeX resume ATS-friendly? Text extraction tests</Link>. Check your PDF: <Link href="/tools/ats-checker" style={{ color: "var(--accent)" }}>resume ATS checker</Link>.</>}
            </p>
          )}

          {/* Actions */}
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center", marginBottom: "1.25rem" }}>
            <Link
              href={editorHref}
              style={{
                display: "inline-flex", alignItems: "center", gap: "0.4rem",
                padding: "0.55rem 1.1rem", borderRadius: 8,
                background: "var(--accent-solid)", color: "#fff", fontWeight: 700,
                fontSize: "0.9rem", textDecoration: "none",
              }}
            >
              Open in editor
            </Link>
            <CopyButton text={t.source} label="Copy source" />
            {t.id.startsWith("cv") && (
              <Link href="/tools/cv-builder" style={{ fontSize: "0.85rem", color: "var(--accent)" }}>
                Prefer a form? Use the CV generator
              </Link>
            )}
            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
              <span style={chip}>{t.category}</span>
              {docClass && <span style={chip}>{docClass}</span>}
              <span style={chip}>{lineCount} lines</span>
            </div>
          </div>

          {/* CV templates: how to fill one (English ones; the French ones have the /cv-latex guide) */}
          {t.category === "CV" && !(t.id.startsWith("cv-french") || t.id === "cv-academic-photo") && (
            <>
              <h2 style={h2}>How to fill this CV template</h2>
              <ol style={{ ...para, paddingLeft: "1.3rem", listStyle: "decimal" }}>
                <li>Open it in the editor, or paste the source into a new Overleaf project.</li>
                <li>Replace the name, contact lines and links at the top; keep one line per item.</li>
                <li>Fill each section in reverse chronological order, newest first, and delete the sections you do not need.</li>
                <li>Compile with pdfLaTeX. Characters such as &amp;, %, $ and _ need a backslash in front of them (<code style={{ fontFamily: "var(--font-mono), monospace" }}>\&amp;</code>).</li>
              </ol>
              <p style={para}>
                Rather fill a form? The <Link href="/tools/cv-builder" style={{ color: "var(--accent)" }}>CV builder</Link> writes
                this layout for you and escapes the special characters
                {t.id === "cv" ? <>; it can also import your publications from ORCID (<Link href="/orcid-to-latex-cv" style={{ color: "var(--accent)" }}>how it works</Link>)</> : null}.
                {" "}For the letter that goes with it, use the <Link href="/tools/templates/letter" style={{ color: "var(--accent)" }}>LaTeX cover letter template</Link>.
              </p>
            </>
          )}

          {t.id === "letter" && (
            <>
              <h2 style={h2}>How to fill this cover letter</h2>
              <ol style={{ ...para, paddingLeft: "1.3rem", listStyle: "decimal" }}>
                <li>Copy the name and contact line from your CV, so that the two documents read as one application.</li>
                <li>Name the recipient if you can, and keep the subject line: it says which position the letter is for.</li>
                <li>Replace every text in square brackets, then search the source for <code style={{ fontFamily: "var(--font-mono), monospace" }}>[</code> to make sure none is left.</li>
                <li>Keep it to one page. If it runs over, cut a sentence before you touch the margins.</li>
                <li>Compile with pdfLaTeX, and save the letter under a clear name, such as <i>name-cover-letter.pdf</i>.</li>
              </ol>
              <h2 style={h2}>Article class or letter class?</h2>
              <p style={para}>
                LaTeX has a <code style={{ fontFamily: "var(--font-mono), monospace" }}>letter</code> class, with commands for the
                address, the opening and the closing. It places these blocks its own way, which suits correspondence
                more than an application. This template uses <code style={{ fontFamily: "var(--font-mono), monospace" }}>article</code>,
                so the header can match your CV and every line stays where you put it.
              </p>
              <p style={para}>
                No CV yet? The <Link href="/tools/cv-builder" style={{ color: "var(--accent)" }}>CV builder</Link> writes one
                from a form, or start from the <Link href="/tools/templates/cv" style={{ color: "var(--accent)" }}>academic</Link> or{" "}
                <Link href="/tools/templates/cv-photo" style={{ color: "var(--accent)" }}>one-page</Link> template.
              </p>
            </>
          )}

          {/* What's included */}
          {packages.length > 0 && (
            <>
              <h2 style={h2}>What&rsquo;s included</h2>
              <p style={para}>
                This template builds on the{" "}
                {docClass ? <><code style={{ fontFamily: "var(--font-mono), monospace" }}>{docClass}</code> document class and </> : null}
                the following packages, already wired up in the preamble:
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginBottom: "1rem" }}>
                {packages.map((p) => <span key={p} style={chip}>{p}</span>)}
              </div>
            </>
          )}

          {/* Full source */}
          <h2 style={h2}>Full source</h2>
          <p style={para}>
            Copy it, or hit <strong>Open in editor</strong> to load it into the live preview and start editing immediately.
          </p>
          <div style={{
            position: "relative", background: "var(--surface)", border: "1px solid var(--border)",
            borderRadius: 10, overflow: "hidden",
          }}>
            <div style={{ display: "flex", justifyContent: "flex-end", padding: "0.5rem 0.6rem", borderBottom: "1px solid var(--border)" }}>
              <CopyButton text={t.source} label="Copy" />
            </div>
            <pre style={{ margin: 0, padding: "1rem 1.25rem", overflowX: "auto", fontSize: "0.8rem", lineHeight: 1.6 }}>
              <code style={{ fontFamily: "var(--font-mono), monospace", color: "var(--fg)", whiteSpace: "pre" }}>{t.source}</code>
            </pre>
          </div>

          {/* Related */}
          {related.length > 0 && (
            <>
              <h2 style={h2}>Related templates</h2>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                {related.map((r) => (
                  <Link
                    key={r.id}
                    href={`/tools/templates/${r.id}`}
                    style={{
                      display: "inline-flex", alignItems: "center", gap: "0.45rem",
                      padding: "0.4rem 0.8rem", borderRadius: 8,
                      border: "1px solid var(--border)", background: "var(--surface2)",
                      fontSize: "0.85rem", color: "var(--fg-muted)", textDecoration: "none",
                    }}
                  >
                    {r.title}
                  </Link>
                ))}
              </div>
              <p style={{ ...para, marginTop: "1rem" }}>
                <Link href="/tools/templates" style={{ color: "var(--accent)" }}>Browse all free LaTeX templates →</Link>
              </p>
            </>
          )}

          {/* FAQ */}
          <h2 style={h2}>FAQ</h2>
          {faqs.map((f) => (
            <div key={f.q} style={{ marginBottom: "1.1rem" }}>
              <h3 style={{ color: "var(--fg)", fontSize: "0.98rem", fontWeight: 600, margin: "0 0 0.3rem" }}>{f.q}</h3>
              <p style={{ ...para, margin: 0 }}>{f.a}</p>
            </div>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
