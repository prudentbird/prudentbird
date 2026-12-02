import { ImageResponse } from "next/og";
import { PullRing } from "~/components/pull-ring";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        borderRadius: 16,
        background: "#e5532a",
      }}
    >
      {PullRing({ width: 40, height: 57, color: "#fff", ferrule: "#ffd9c9" })}
    </div>,
    size,
  );
}
