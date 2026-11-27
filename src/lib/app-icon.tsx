import { ImageResponse } from "next/og";

export function createAppIcon(size: number) {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: "100%",
        background: "black",
        color: "white",
        fontSize: Math.round(size * 0.34),
        fontWeight: 700,
        letterSpacing: -1,
      }}
    >
      IW
    </div>,
    { width: size, height: size },
  );
}
