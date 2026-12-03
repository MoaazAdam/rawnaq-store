import { ImageResponse } from "next/og";

export const alt = "Rawnaq Storefront — Fashion, Egyptian Cotton Bedding & Footwear";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: "linear-gradient(135deg, #faf8f5 0%, #f2ede4 100%)",
          color: "#181613",
          fontFamily: "sans-serif",
          border: "16px solid #e6dfd3",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "16px",
              background: "#9b7338",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "30px",
              fontWeight: 800,
            }}
          >
            R
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: "26px", fontWeight: 800, color: "#181613" }}>
              RAWNAQ
            </div>
            <div style={{ fontSize: "16px", color: "#655f56" }}>
              Cairo • Ready-to-Wear & Home Bedding
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px", maxWidth: "900px" }}>
          <div style={{ fontSize: "54px", fontWeight: 800, lineHeight: 1.15, color: "#181613" }}>
            Timeless Family Fashion &amp; Hotel-Grade Bedding
          </div>
          <div style={{ fontSize: "26px", color: "#655f56", lineHeight: 1.4 }}>
            Men, Women, Kids, Egyptian Cotton Bedding &amp; Footwear — Free In-Store Pickup &amp; Local Delivery
          </div>
        </div>

        <div style={{ display: "flex", gap: "14px" }}>
          {["Men's Wear", "Women's Wear", "Kids", "Home & Bedding", "Footwear"].map((label) => (
            <div
              key={label}
              style={{
                padding: "10px 20px",
                borderRadius: "999px",
                background: "#ffffff",
                border: "2px solid #e6dfd3",
                fontSize: "18px",
                fontWeight: 700,
                color: "#9b7338",
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
