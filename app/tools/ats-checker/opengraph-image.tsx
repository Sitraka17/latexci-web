import { ogCard } from "@/lib/og/card";

export const alt = "LaTeX resume ATS checker: see the text software reads in your PDF.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return ogCard({
    section: "Tool",
    title: "LaTeX resume ATS checker",
    lede: "See the text software reads in your PDF, and the LaTeX that fixes it.",
  });
}
