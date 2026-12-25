import { ImageResponse } from "next/og";

export const alt = "Ghar FM, your family's own radio show, in everyone's language";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Latin text only: the built-in font has no Indian scripts and fetching one would need the network.
export default function OpenGraphImage() {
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
          background: "#2b180d",
          color: "#f5ead0",
        }}
      >
        <div style={{ display: "flex", fontSize: 140, color: "#cda652", fontWeight: 700 }}>Ghar FM</div>
        <div
          style={{
            display: "flex",
            position: "relative",
            alignItems: "flex-end",
            justifyContent: "space-between",
            width: 960,
            height: 190,
            marginTop: 30,
            padding: "0 40px 24px",
            background: "#f4c766",
            border: "12px solid #cda652",
            borderRadius: 40,
          }}
        >
          {Array.from({ length: 33 }, (_, i) => (
            <div key={i} style={{ display: "flex", width: 4, height: i % 4 === 0 ? 56 : 30, background: "#2b180d" }} />
          ))}
          <div style={{ display: "flex", position: "absolute", left: 600, top: 0, width: 12, height: 166, background: "#a9281a" }} />
        </div>
        <div style={{ display: "flex", fontSize: 42, marginTop: 52 }}>
          Your family&apos;s own radio show, in everyone&apos;s language
        </div>
      </div>
    ),
    size,
  );
}
