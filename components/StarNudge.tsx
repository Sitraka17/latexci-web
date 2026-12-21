"use client";
import Link from "@/components/Link";
import { GITHUB_URL } from "@/lib/site";
import { AUTHOR_NAME } from "@/lib/author";
import { track } from "@/lib/track";

const link = { color: "var(--accent)" };

/** One line after a finished task: who made the tool, and where to star it. */
export default function StarNudge({ where, lead = "Did it save you time?" }: { where: string; lead?: string }) {
  return (
    <p className="note star-nudge">
      <b>{lead}</b>{" "}
      <a href={GITHUB_URL} target="_blank" rel="noopener" style={link} onClick={() => track("star_click", { x: where })}>Star latexci on GitHub</a>:
      it helps other people find it. Made by <Link href="/about" rel="author" style={link}>{AUTHOR_NAME}</Link>.
    </p>
  );
}
