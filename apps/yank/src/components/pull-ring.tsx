import type { SVGProps } from "react";

// Yank's mark. The logo, favicon and OG image all render this, so keep
// any change here. Plain SVG so next/og can draw it too.
export const PULL_RING_VIEWBOX = { width: 24, height: 34 };

export function PullRing({
  color = "currentColor",
  ferrule = "#b23a17",
  ...props
}: SVGProps<SVGSVGElement> & { color?: string; ferrule?: string }) {
  return (
    <svg
      viewBox={`0 0 ${PULL_RING_VIEWBOX.width} ${PULL_RING_VIEWBOX.height}`}
      fill="none"
      aria-hidden
      {...props}
    >
      <path
        d="M12 -2V11"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <rect x="10.4" y="9.2" width="3.2" height="4.6" rx="1" fill={ferrule} />
      <circle cx="12" cy="21.5" r="7.2" stroke={color} strokeWidth="2.8" />
    </svg>
  );
}
