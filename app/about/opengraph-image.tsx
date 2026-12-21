import { ogCard } from "@/lib/og/card";

export const alt = "About latexci: free LaTeX tools made by Sitraka Forler.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return ogCard({
    section: "About",
    title: "About latexci",
    lede: "Free LaTeX tools made by Sitraka Forler. How the pages are checked, and how to cite the site.",
  });
}
