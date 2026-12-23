import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#211e1a",
          color: "#faf8f4",
          borderRadius: "36px",
          border: "8px solid #765334",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: "88px", fontWeight: 800, color: "#765334", lineHeight: 1 }}>
          R
        </div>
      </div>
    ),
    { ...size }
  );
}
