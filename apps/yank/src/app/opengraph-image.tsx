import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Yank. Paste a link, keep the file.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const [regular, semibold] = await Promise.all([
  readFile(join(process.cwd(), "assets/fonts/Outfit-Regular.woff")),
  readFile(join(process.cwd(), "assets/fonts/Outfit-SemiBold.woff")),
]);

const ACCENT = "#c8431c";
const RING = "#e5532a";
const FERRULE = "#b23a17";

const RING_SIZE = 230;
const RING_STROKE = 30;
const CORD = 10;
const CORD_LENGTH = 200;
const FERRULE_W = 30;
const FERRULE_H = 44;

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        background: "#f1f1f1",
        fontFamily: "Outfit",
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
            fontSize: 196,
            fontWeight: 600,
            letterSpacing: -6,
            lineHeight: 1,
            paddingBottom: 20,
            backgroundImage: "linear-gradient(180deg, #555 0%, #000 100%)",
            backgroundClip: "text",
            color: "transparent",
          }}
        >
          yank
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            marginTop: 6,
            fontSize: 46,
            fontWeight: 600,
            letterSpacing: -1,
            color: "#1b1b1b",
          }}
        >
          <span>Paste a&nbsp;</span>
          <span style={{ color: ACCENT }}>link</span>
          <span>. Keep the&nbsp;</span>
          <div style={{ display: "flex", position: "relative" }}>
            <span style={{ color: ACCENT }}>file.</span>
            <svg
              width="104"
              height="16"
              viewBox="0 0 104 16"
              style={{ position: "absolute", left: -4, bottom: -12 }}
            >
              <path
                d="M3 11 C 28 4, 62 3, 101 8"
                stroke={ACCENT}
                strokeWidth="4.5"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 26,
            fontSize: 30,
            color: "#555",
          }}
        >
          Videos, GIFs and photos from X and TikTok
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          left: 80,
          bottom: 64,
          display: "flex",
          fontSize: 30,
          fontWeight: 600,
          color: ACCENT,
        }}
      >
        yank.prudentbird.com
      </div>

      <div
        style={{
          position: "absolute",
          right: 120,
          top: -10,
          width: RING_SIZE,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          transform: "rotate(-8deg)",
          transformOrigin: "50% 0",
        }}
      >
        <div
          style={{
            width: CORD,
            height: CORD_LENGTH,
            borderRadius: CORD / 2,
            background: RING,
          }}
        />
        <div
          style={{
            width: FERRULE_W,
            height: FERRULE_H,
            marginTop: -6,
            borderRadius: 10,
            background: FERRULE,
          }}
        />
        <div
          style={{
            width: RING_SIZE,
            height: RING_SIZE,
            marginTop: -8,
            borderRadius: 999,
            border: `${RING_STROKE}px solid ${RING}`,
          }}
        />
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Outfit", data: regular, style: "normal", weight: 400 },
        { name: "Outfit", data: semibold, style: "normal", weight: 600 },
      ],
    },
  );
}
