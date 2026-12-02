import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Yank. Paste a link, keep the file.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const [regular, semibold] = await Promise.all([
  readFile(join(process.cwd(), "assets/fonts/Geist-Regular.ttf")),
  readFile(join(process.cwd(), "assets/fonts/Geist-SemiBold.ttf")),
]);

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 88px",
        background: "#faf8f4",
        color: "#1f1b17",
        fontFamily: "Geist",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", gap: 24 }}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              width: 72,
              height: 96,
            }}
          >
            <div
              style={{
                width: 8,
                height: 42,
                borderRadius: 4,
                background: "#e5532a",
              }}
            />
            <div
              style={{
                width: 51,
                height: 51,
                marginTop: -4,
                borderRadius: 999,
                border: "9px solid #e5532a",
              }}
            />
          </div>
          <div
            style={{
              fontSize: 76,
              fontWeight: 600,
              letterSpacing: -4,
              marginTop: 4,
            }}
          >
            yank
          </div>
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 34,
            fontSize: 30,
            color: "#8a8178",
          }}
        >
          made by prudentbird
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          fontSize: 104,
          fontWeight: 600,
          letterSpacing: -5,
          lineHeight: 1,
        }}
      >
        <span>Paste a link.</span>
        <span style={{ color: "#8a8178" }}>Keep the file.</span>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          height: 92,
          padding: "0 14px 0 40px",
          borderRadius: 999,
          border: "2px solid #e5532a",
          background: "#fff",
          fontSize: 34,
          color: "#8a8178",
        }}
      >
        <span>x.com/… or tiktok.com/…</span>
        <div
          style={{
            display: "flex",
            width: 64,
            height: 64,
            borderRadius: 999,
            background: "#e5532a",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg
            width="30"
            height="30"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#fff"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12h14" />
            <path d="m12 5 7 7-7 7" />
          </svg>
        </div>
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Geist", data: regular, style: "normal", weight: 400 },
        { name: "Geist", data: semibold, style: "normal", weight: 600 },
      ],
    },
  );
}
