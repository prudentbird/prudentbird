"use client";

import { CheckIcon, LinkIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "~/components/ui/button";

/** Copies a link; `path` values are made absolute against this origin. */
export function CopyButton({
  value,
  label,
  icon,
}: {
  value: string;
  label: string;
  icon?: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1500);
    return () => window.clearTimeout(t);
  }, [copied]);

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={label}
        title={label}
        onClick={async () => {
          const text = value.startsWith("/")
            ? new URL(value, location.origin).toString()
            : value;
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
          } catch {}
        }}
      >
        {copied ? (
          <CheckIcon
            className="text-primary animate-in zoom-in-50 duration-200"
            strokeWidth={2.5}
          />
        ) : (
          (icon ?? <LinkIcon />)
        )}
      </Button>
      <span aria-live="polite" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
    </>
  );
}
