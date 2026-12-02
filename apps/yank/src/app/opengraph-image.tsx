import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Yank. Paste a link, keep the file. Made by Prudent Bird.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const [regular, semibold] = await Promise.all([
  readFile(join(process.cwd(), "assets/fonts/Outfit-Regular.woff")),
  readFile(join(process.cwd(), "assets/fonts/Outfit-SemiBold.woff")),
]);

const ACCENT = "#c8431c";
const RING = "#e5532a";

const RING_SIZE = 240;
const RING_STROKE = 34;
const RING_TOP = 214;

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
        <span style={{ color: "#777", fontWeight: 400 }}>
          &nbsp;· made by prudentbird
        </span>
      </div>

      <div
        style={{
          position: "absolute",
          right: 110,
          top: 0,
          width: RING_SIZE,
          height: RING_TOP + RING_SIZE,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -20,
            width: 16,
            height: RING_TOP + 20 + RING_STROKE / 2,
            borderRadius: 8,
            background: RING,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: RING_TOP,
            width: RING_SIZE,
            height: RING_SIZE,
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
