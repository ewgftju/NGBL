import type { CSSProperties } from "react";
const paths = {
  arrow: "M4 12h15m-6-6 6 6-6 6",
  back: "M20 12H5m6-6-6 6 6 6",
  up: "M5 19 19 5M6 5h13v13",
  sun: "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  moon: "M20.5 14A8.8 8.8 0 0 1 10 3.5 8.8 8.8 0 1 0 20.5 14Z",
  menu: "M3 6h18M3 12h18M3 18h18",
  close: "m5 5 14 14m0-14L5 19",
  rotate:
    "M3 12c0-3 4-5 9-5 3 0 6 .7 8 2m0-4v4h-4M21 12c0 3-4 5-9 5-3 0-6-.7-8-2m0 4v-4h4",
  pin: "M18.5 9c0 4.5-6.5 11-6.5 11S5.5 13.5 5.5 9a6.5 6.5 0 0 1 13 0ZM14 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z",
  print: "M7 8V3h10v5M7 17H4V9h16v8h-3M7 14h10v7H7zM16 11h1",
  calendar: "M4 5h16v15H4zM8 3v5m8-5v5M4 10h16",
  link: "m9 15 6-6M8 12l-2 2a3 3 0 0 0 4 4l3-3m-2-6 3-3a3 3 0 1 1 4 4l-2 2",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3",
  check: "m4 12 5 5L20 6",
  chev: "m7 10 5 5 5-5",
  play: "m7 4 12 8-12 8z",
  zoomIn: "M15 15l5 5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM7 10h6m-3-3v6",
  zoomOut: "M15 15l5 5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM7 10h6",
  pause: "M8 5v14m8-14v14",
};
export function Icon({
  name,
  size = 20,
  style,
}: {
  name: keyof typeof paths;
  size?: number;
  style?: CSSProperties;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
    >
      <path d={paths[name]} />
    </svg>
  );
}
