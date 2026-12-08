"use client";
import type { CSSProperties, ReactNode } from "react";
import Link from "@/components/Link";
import type { CounterType } from "@/lib/counter";
import { track } from "@/lib/track";

/** A link that counts its clicks (lib/counter.ts); usable from server components. */
export default function TrackedLink({ href, event, x, className, style, children }: {
  href: string;
  event: CounterType;
  x?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={className} style={style} onClick={() => track(event, x ? { x } : {})}>
      {children}
    </Link>
  );
}
