import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt =
  "Santa. Send a gift to a stranger, get one back on Christmas. A red present with a gold bow.";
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

const ink = {
  stroke: INK,
  strokeWidth: 1.8,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;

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
        width="368"
        height="368"
        viewBox="8 13 48 48"
        style={{ position: "absolute", right: 72, top: 128 }}
      >
        <rect x="13" y="30" width="38" height="28" rx="3" fill={RED} {...ink} />
        <rect
          x="28.5"
          y="30"
          width="7"
          height="28"
          fill={GOLD}
          {...ink}
          strokeWidth="1.5"
        />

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
