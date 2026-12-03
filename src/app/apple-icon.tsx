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
          background: "#181613",
          color: "#faf8f5",
          borderRadius: "36px",
          border: "8px solid #9b7338",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: "88px", fontWeight: 800, color: "#9b7338", lineHeight: 1 }}>
          R
        </div>
      </div>
    ),
    { ...size }
  );
}
