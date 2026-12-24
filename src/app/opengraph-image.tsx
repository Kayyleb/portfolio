import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// The preview image shown when the site is shared on LinkedIn, iMessage, Slack, etc.
export const alt = "Kayleb Cook, Software Engineer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const photo = await readFile(join(process.cwd(), "public/profile2.jpg"));
  const src = `data:image/jpeg;base64,${photo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          gap: 64,
          padding: "0 96px",
          background: "#F2F1EC",
          color: "#24292B",
        }}
      >
        <img src={src} width={300} height={300} alt="" style={{ borderRadius: 9999, objectFit: "cover", border: "4px solid #DEDCD3" }} />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, fontWeight: 700, letterSpacing: -2 }}>Kayleb Cook</div>
          <div style={{ fontSize: 40, fontWeight: 600, color: "#2F4F44", marginTop: 8 }}>Software Engineer at Harmonee AI</div>
          <div style={{ fontSize: 28, color: "#5A6360", marginTop: 16 }}>Software Engineering · Oregon Tech</div>
          <div style={{ width: 120, height: 6, background: "#D4142F", borderRadius: 3, marginTop: 36 }} />
        </div>
      </div>
    ),
    size,
  );
}
