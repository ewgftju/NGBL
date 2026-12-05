"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { record, type Metric } from "@/lib/metrics";
export function Seen({ metric }: { metric: Metric }) {
  const path = usePathname(),
    last = useRef("");
  useEffect(() => {
    const key = path + "|" + metric;
    if (last.current !== key) {
      last.current = key;
      record(metric);
    }
  }, [metric, path]);
  return null;
}
export function ActionLink({
  href,
  metric,
  children,
  external = false,
}: {
  href: string;
  metric: Metric;
  children: React.ReactNode;
  external?: boolean;
}) {
  return (
    <a
      href={href}
      className="btn secondary"
      download={metric === "calendar" ? true : undefined}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      onClick={() => record(metric)}
    >
      {children}
    </a>
  );
}
