// Test resumes for /tools/ats-checker. Jane Doe and her employers are
// invented. "before" gathers the habits that break text extraction (default
// OT1 encoding, icon font, sidebar, dates in their own box); "after" holds the
// same words written the way the checker recommends.
import { generateCv, EXAMPLE_CV } from "../../lib/cv.ts";

const BEFORE = String.raw`\documentclass[10pt]{article}
\usepackage[a4paper,margin=1.6cm]{geometry}
\usepackage{fontawesome5}
\pagestyle{empty}
\setlength{\parindent}{0pt}
\begin{document}
{\LARGE\bfseries Zoë Müller}\par
\smallskip
\faEnvelope\ zoe.muller@example.com \quad \faPhone\ +33 6 12 34 56 78 \quad \faLinkedin\ in/zoemuller\par
\bigskip
\begin{minipage}[t]{0.27\linewidth}
  \textbf{\large Skills}\par\smallskip
  Python, SQL, R\par
  Spark, Airflow\par
  Docker, Git\par\bigskip
  \textbf{\large Languages}\par\smallskip
  German (native)\par
  French (C1)\par
  English (C1)\par
\end{minipage}\hfill
\begin{minipage}[t]{0.69\linewidth}
  \textbf{\large Experience}\par\smallskip
  \begin{minipage}[t]{0.74\linewidth}
    \textbf{Data Engineer}, Acme Analytics\par
    Built the nightly billing pipeline\par
    Cut report latency from 6 h to 40 min\par\medskip
    \textbf{Data Analyst}, Northwind Bank\par
    Automated the monthly risk dashboard\par
  \end{minipage}\hfill
  \begin{minipage}[t]{0.22\linewidth}
    2021--2024\par\vspace{2\baselineskip}\medskip
    2019--2021\par
  \end{minipage}\par\bigskip
  \textbf{\large Education}\par\smallskip
  MSc Statistics, Universität Zürich, 2019\par
\end{minipage}
\end{document}
`;

const AFTER = String.raw`\documentclass[10pt]{article}
\usepackage[a4paper,margin=1.6cm]{geometry}
\usepackage[T1]{fontenc}
\usepackage{lmodern}
\input{glyphtounicode}\pdfgentounicode=1
\usepackage[hidelinks,pdftitle={Zoë Müller, resume},pdfauthor={Zoë Müller}]{hyperref}
\pagestyle{empty}
\setlength{\parindent}{0pt}
\begin{document}
{\LARGE\bfseries Zoë Müller}\par
\smallskip
\href{mailto:zoe.muller@example.com}{zoe.muller@example.com} | +33 6 12 34 56 78 | linkedin.com/in/zoemuller\par
\section*{Experience}
\textbf{Data Engineer}, Acme Analytics, 2021--2024\par
Built the nightly billing pipeline\par
Cut report latency from 6 h to 40 min\par\medskip
\textbf{Data Analyst}, Northwind Bank, 2019--2021\par
Automated the monthly risk dashboard\par
\section*{Education}
MSc Statistics, Universität Zürich, 2019\par
\section*{Skills}
\begin{tabular}{@{}ll@{}}
Languages & Python, SQL, R\\
Data & Spark, Airflow\\
Tools & Docker, Git\\
Methods & Regression, forecasting\\
Reporting & Dashboards, notebooks\\
\end{tabular}
\section*{Languages}
German (native), French (C1), English (C1)\par
\end{document}
`;

export const DOCS = {
  before: BEFORE,
  after: AFTER,
  "builder-industry": generateCv({ ...EXAMPLE_CV, layout: "industry", onePage: true }),
  "builder-academic": generateCv({ ...EXAMPLE_CV, layout: "academic" }),
};
