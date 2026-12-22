import { ImageResponse } from "next/og";
import { appConfig } from "@/config/app.config";

export const alt = `${appConfig.brand.name} — Turn your crypto PnL into an anime edit`;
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
          padding: "72px",
          background:
            "linear-gradient(135deg, #050505 0%, #0c211d 55%, #050505 100%)",
          color: "white",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            fontSize: 32,
            fontWeight: 700,
            letterSpacing: -0.5,
          }}
        >
          <div
            style={{
              width: 18,
              height: 18,
              borderRadius: 999,
              background: "#97FCE4",
            }}
          />
          {appConfig.brand.name}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              fontSize: 68,
              fontWeight: 800,
              letterSpacing: -2,
              lineHeight: 1.05,
              maxWidth: 940,
            }}
          >
            Turn your crypto PnL into an anime edit.
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 28,
              color: "rgba(255,255,255,0.55)",
            }}
          >
            Upload a screenshot. Pick an edit. Export a ready-to-post MP4.
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              display: "flex",
              padding: "12px 22px",
              borderRadius: 12,
              background: "#97FCE4",
              color: "#000000",
              fontSize: 24,
              fontWeight: 700,
            }}
          >
            Create
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 22,
              color: "rgba(255,255,255,0.45)",
            }}
          >
            9:16 · 720p &amp; 1080p · No signup
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
