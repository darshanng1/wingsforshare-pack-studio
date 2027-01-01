import { ImageResponse } from "next/og";

export const alt = "WingsForShare — 3D Packaging Design Studio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #103b44 0%, #091d22 58%, #171412 100%)",
          padding: "64px 72px",
          color: "#f7f3eb",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "52px",
              height: "52px",
              borderRadius: "14px",
              background: "#e85a2a",
              color: "#ffffff",
              fontSize: "26px",
              fontWeight: 900,
            }}
          >
            W
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "24px", fontWeight: 800, letterSpacing: "0.02em" }}>
              WingsForShare
            </span>
            <span style={{ fontSize: "14px", color: "#d4af64", letterSpacing: "0.18em" }}>
              3D PACKAGING STUDIO
            </span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
          <div
            style={{
              display: "flex",
              fontSize: "64px",
              fontWeight: 900,
              lineHeight: 1.06,
              letterSpacing: "-0.02em",
            }}
          >
            Design Packaging in 3D. Export Print Dielines & Video.
          </div>
          <div style={{ display: "flex", fontSize: "26px", color: "#e5ded1", lineHeight: 1.35 }}>
            15 pack formats · Editable Front & Back canvas · English, ಕನ್ನಡ, हिन्दी, தமிழ், తెలుగు · Starting at ₹99
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(212,175,100,0.35)",
            paddingTop: "24px",
            fontSize: "20px",
            color: "#d4af64",
          }}
        >
          <span>4K PNG · .SVG / .PDF / .DXF Dielines · .GLB / .OBJ 3D · 2K Video</span>
          <span style={{ color: "#f7f3eb", fontWeight: 700 }}>Bangalore, India</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
