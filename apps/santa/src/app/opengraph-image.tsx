import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt =
  "Santa. Send a gift to a stranger, get one back on Christmas. A reindeer peeks out of a red present.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const [display, sans] = await Promise.all([
  readFile(join(process.cwd(), "assets/fonts/FunnelDisplay-SemiBold.woff")),
  readFile(join(process.cwd(), "assets/fonts/FunnelSans-Regular.woff")),
]);

const CANVAS = "#f4f5f2";
const INK = "#17211c";
const MUTED = "#56625b";
const ACCENT = "#d61f33";
const RED = "#d42a3c";
const GOLD = "#eab84a";
const BROWN = "#8b5a36";
const TAN = "#e0b384";
const IVORY = "#fbf6ea";

const ink = {
  stroke: INK,
  strokeWidth: 1.7,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;
const inkGift = { ...ink, strokeWidth: 2 };

const ANTLERS =
  "M22 22c-4-5-4-11-2-16M20 12l-6-2M21 17l-7 1M42 22c4-5 4-11 2-16M44 12l6-2M43 17l7 1";

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        background: CANVAS,
        color: INK,
        fontFamily: "Funnel Display",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: 80,
          top: 0,
          bottom: 90,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 200,
            letterSpacing: -8,
            lineHeight: 1,
          }}
        >
          Santa
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 22,
            fontSize: 50,
            letterSpacing: -1.2,
            lineHeight: 1.16,
          }}
        >
          <div style={{ display: "flex" }}>
            <span>Send a gift to a&nbsp;</span>
            <span style={{ color: ACCENT }}>stranger.</span>
          </div>
          <div style={{ display: "flex" }}>
            <span>Get one back on&nbsp;</span>
            <span style={{ color: ACCENT }}>Christmas.</span>
          </div>
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          left: 80,
          bottom: 60,
          display: "flex",
          fontFamily: "Funnel Sans",
          fontSize: 30,
          color: MUTED,
        }}
      >
        santa.prudentbird.com
      </div>

      <svg
        width="408"
        height="570"
        viewBox="0 -32 66 92"
        style={{ position: "absolute", right: 64, top: 24 }}
      >
        <g transform="translate(5.1 -12.5) scale(0.84)">
          <path
            d={ANTLERS}
            fill="none"
            stroke={INK}
            strokeWidth="7.4"
            strokeLinecap="round"
          />
          <path
            d={ANTLERS}
            fill="none"
            stroke={BROWN}
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <ellipse
            cx="15"
            cy="27"
            rx="6"
            ry="3.5"
            fill={BROWN}
            {...inkGift}
            transform="rotate(-25 15 27)"
          />
          <ellipse
            cx="49"
            cy="27"
            rx="6"
            ry="3.5"
            fill={BROWN}
            {...inkGift}
            transform="rotate(25 49 27)"
          />
          <path
            d="M20 28c0-6 5-9 12-9s12 3 12 9c0 7-3 12-5 18-1 5-4 8-7 8s-6-3-7-8c-2-6-5-11-5-18z"
            fill={BROWN}
            {...inkGift}
          />
          <ellipse cx="32" cy="48" rx="7" ry="5" fill={TAN} />
          <circle cx="26" cy="31" r="2.2" fill={INK} />
          <circle cx="38" cy="31" r="2.2" fill={INK} />
          <circle cx="32" cy="45" r="5" fill={RED} {...inkGift} />
          <circle cx="30.5" cy="43.5" r="1.4" fill={IVORY} />
        </g>

        <rect x="10" y="30" width="44" height="28" rx="3" fill={RED} {...ink} />
        <rect
          x="28"
          y="30"
          width="8"
          height="28"
          fill={GOLD}
          {...ink}
          strokeWidth="1.5"
        />

        <g transform="translate(4 -37.5) rotate(12 32 27)">
          <path d="M32 24c-5-10-15-12-15-6s9 6 15 6z" fill={GOLD} {...ink} />
          <path d="M32 24c5-10 15-12 15-6s-9 6-15 6z" fill={GOLD} {...ink} />
          <rect
            x="10"
            y="23"
            width="44"
            height="9"
            rx="2.5"
            fill={RED}
            {...ink}
          />
          <rect
            x="28"
            y="23"
            width="8"
            height="9"
            fill={GOLD}
            {...ink}
            strokeWidth="1.5"
          />
          <circle
            cx="32"
            cy="23.5"
            r="3"
            fill={GOLD}
            {...ink}
            strokeWidth="1.5"
          />
        </g>
      </svg>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Funnel Display", data: display, style: "normal", weight: 600 },
        { name: "Funnel Sans", data: sans, style: "normal", weight: 400 },
      ],
    },
  );
}
