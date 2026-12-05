import type { CSSProperties } from "react";
import { kitColors, type Team } from "@/lib/league";

// Each silhouette is drawn on the same 48-unit badge grid.
const marks: Record<string, React.ReactNode> = {
  strizhi: <path d="M6 15l20 6 14-8-8 12 10-2-13 7-10 7 3-9-13-6 11 1z" />,
  impuls: <path d="M26 8h11L25 22h10L14 41l7-16H11z" />,
  orbita: (
    <>
      <circle cx="24" cy="24" r="8" />
      <ellipse
        cx="24"
        cy="24"
        rx="18"
        ry="7.5"
        transform="rotate(-35 24 24)"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
      />
      <circle cx="37" cy="12" r="3.1" />
    </>
  ),
  fakel: (
    <>
      <path d="M26 7c2 7 11 8 7 17 4-1 5-4 5-6 4 11-4 16-12 16-8 0-14-6-11-13 1 3 3 4 5 4-2-9 7-11 6-18z" />
      <path d="M18 36h15l-7 8z" />
    </>
  ),
  iskra: (
    <path d="M24 6l4 12 11-4-7 10 9 6-13-1-3 13-4-13-12 4 8-10-9-6 12 1z" />
  ),
  temp: (
    <>
      <path d="M8 14h21l-4 5H5zm1 9h13l-4 5H6zm8 9h8l-4 5h-8z" />
      <path d="M31 11l10 10-16 17h-7l15-17-7-7z" />
    </>
  ),
  kaspiy: (
    <>
      <path d="M5 29c6 1 9-8 15-14 7-7 17-6 21 0-7-2-11 1-11 6 0 6 6 7 11 3-4 11-15 12-21 6-4 5-9 6-15 3z" />
      <path d="M11 37c6 1 9-1 12-3 3 2 7 3 13 2-6 5-15 7-25 1z" />
    </>
  ),
  manul: (
    <path
      fillRule="evenodd"
      d="M8 15l10 3 6-2 6 2 10-3-2 11 3 3-6 1-3 5-8 5-8-5-3-5-6-1 3-3zm6 9 7 1-2 3-4-1zm20 0-7 1 2 3 4-1zm-13 7 3 3 3-3z"
    />
  ),
  berkut: (
    <path
      fillRule="evenodd"
      d="m6 29 8-11 12-7 11 1-4 4 8 5-1 6-5-3-7 2-8 11 1-7-9 5 3-6zm20-11 5-1-2 3z"
    />
  ),
  sokol: (
    <path
      fillRule="evenodd"
      d="M6 13l19 3 10-2 6 6-6 1-10 9-9 8 4-11-12-6 12 1zm22 6 5 1-5 2z"
    />
  ),
  volna: (
    <>
      <path d="M5 23c6-8 11-10 16-10 8 0 9 5 7 10 4 0 7-2 13-7-3 11-9 17-15 17-7 0-9-5-8-10-4 0-8 4-13 8z" />
      <path d="M14 34c5-5 8 5 17 1-6 7-13 6-17 3l-4 1z" />
    </>
  ),
  ryvok: (
    <path d="M7 12h8l12 12-17 16h-7l16-16zm14 0h9l12 12-17 16h-8l16-16z" />
  ),
};
export function TeamCrest({ t, size = 32 }: { t: Team; size?: number }) {
  return (
    <svg
      className="team-crest"
      data-team={t.id}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      aria-hidden="true"
      focusable="false"
      style={{ "--badge": kitColors[t.kit] } as CSSProperties}
    >
      <path
        className="crest-shell"
        d="M3 8 24 3l21 5v15c0 10-10 18-21 22C13 41 3 33 3 23z"
      />
      <g fill="currentColor" transform="translate(3.6 3.1) scale(.85)">
        {marks[t.id]}
      </g>
    </svg>
  );
}
