import type { IconName } from "../types";

/**
 * Small stroke icons on a 24×24 grid, drawn for this project. Rendered with
 * stroke="currentColor", so they take the colour of their context.
 */
const PATHS: Record<IconName, string> = {
  globe: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3",
  laptop: "M5 6h14v9H5zM3 18h18M9 18l.5-1.5h5L15 18",
  phone: "M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1M11 18h2",
  server: "M4 5h16v5H4zM4 14h16v5H4zM7.5 7.5h.01M7.5 16.5h.01M11 7.5h5M11 16.5h5",
  database: "M12 4c4.4 0 8 1.3 8 3s-3.6 3-8 3s-8-1.3-8-3s3.6-3 8-3M4 7v10c0 1.7 3.6 3 8 3s8-1.3 8-3V7M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.5v2",
  key: "M14.5 4a5 5 0 1 1-4.6 7L4 17v3h3v-2h2v-2h2l1.9-1.9A5 5 0 0 1 14.5 4M16 8h.01",
  shield: "M12 3l7 3v5c0 4.4-3 8.1-7 10c-4-1.9-7-5.6-7-10V6zM9 12l2 2l4-4",
  money: "M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5M6 10v4M18 10v4",
  bank: "M3 9l9-5l9 5M5 9v8M9.5 9v8M14.5 9v8M19 9v8M3 20h18",
  mail: "M3 6h18v12H3zM3 7l9 6l9-6",
  sms: "M4 5h16v11H9l-5 4zM8 10h.01M12 10h.01M16 10h.01",
  chart: "M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6",
  sparkle: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 1.8l1.8.7l-1.8.7L19 21l-.7-1.8l-1.8-.7l1.8-.7z",
  doc: "M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5",
  check: "M5 12.5l4.5 4.5L19 7.5",
  eye: "M2.5 12s3.5-6.5 9.5-6.5s9.5 6.5 9.5 6.5s-3.5 6.5-9.5 6.5S2.5 12 2.5 12M12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5",
  bolt: "M13 3L5 13.5h6L10 21l8-10.5h-6z",
  users: "M9 11a3.5 3.5 0 1 0 0-7a3.5 3.5 0 1 0 0 7M2.5 20c.6-3.4 3.2-5.5 6.5-5.5s5.9 2.1 6.5 5.5M16 4.3a3.5 3.5 0 0 1 0 6.4M18.5 14.8c1.7.8 2.8 2.6 3 5.2",
  user: "M12 12a4 4 0 1 0 0-8a4 4 0 1 0 0 8M4.5 20.5c.8-4 3.8-6.5 7.5-6.5s6.7 2.5 7.5 6.5",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  gear: "M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M12 2.5v3M12 18.5v3M4.2 6.2l2.1 2.1M17.7 15.7l2.1 2.1M2.5 12h3M18.5 12h3M4.2 17.8l2.1-2.1M17.7 8.3l2.1-2.1",
  flask: "M9.5 3h5M10.5 3v6L5 19a1.3 1.3 0 0 0 1.2 2h11.6A1.3 1.3 0 0 0 19 19l-5.5-10V3M7.5 15h9",
  rocket: "M12 15l-3-3c1.5-5 4.5-8 10-9c-1 5.5-4 8.5-9 10zM9 12l-4 .5L3 15l4 1M12 15l-.5 4L9 21l-1-4M14.5 8.5h.01",
  branch: "M6 4v12M6 16a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5M18 4a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5M18 9c0 5-6 4-12 9",
  cloud: "M7 18h10.5a4 4 0 0 0 .6-8a6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18",
  box: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5l8-4.5M12 12v9",
  layers: "M12 3l9 5l-9 5l-9-5zM3 12.5l9 5l9-5M3 17l9 5l9-5",
  clock: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 7v5l3.5 2",
  flag: "M5 21V4M5 4h12l-2 4l2 4H5",
  receipt: "M6 3h12v18l-2.5-1.5L13 21l-2-1.5L9 21l-2.5-1.5L6 21zM9 8h6M9 12h6M9 16h4",
  swap: "M4 8h14M14 4l4 4l-4 4M20 16H6M10 12l-4 4l4 4",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20.5a2 2 0 0 0 4 0",
  code: "M8 7l-5 5l5 5M16 7l5 5l-5 5M14 4l-4 16",
  map: "M3 6l6-2l6 2l6-2v14l-6 2l-6-2l-6 2zM9 4v14M15 6v14",
  scale: "M12 3v18M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0zM8 21h8",
};

export function Icon({ name, size = 16, strokeWidth = 1.8, className }: {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

/** The same icon as an SVG group, for use inside the scene's <svg>. */
export function SceneIcon({ name, x, y, size = 18, color }: {
  name: IconName;
  x: number;
  y: number;
  size?: number;
  color: string;
}) {
  const s = size / 24;
  return (
    <g transform={`translate(${x - size / 2} ${y - size / 2}) scale(${s})`} aria-hidden="true">
      <path d={PATHS[name]} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}
