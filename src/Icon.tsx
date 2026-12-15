import type { ReactNode } from 'react'

type IconName =
  | "upload"
  | "image"
  | "spark"
  | "trash"
  | "download"
  | "layers"
  | "check"
  | "chevron"
  | "info"
  | "zoom"
  | "refresh";

const iconPaths: Record<IconName, ReactNode> = {
  upload: (
    <>
      <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5" />
      <path d="M5 14.5V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4.5" />
    </>
  ),
  image: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
      <circle cx="8.5" cy="9" r="1.5" />
      <path d="m5 17 4.5-4 3.2 2.8 2.3-2 4 3.2" />
    </>
  ),
  spark: (
    <>
      <path d="m12 3 .8 3.2a6.6 6.6 0 0 0 4.8 4.8l3.2.8-3.2.8a6.6 6.6 0 0 0-4.8 4.8L12 21l-.8-3.2A6.6 6.6 0 0 0 6.4 13L3 12.2l3.4-.9a6.6 6.6 0 0 0 4.8-4.8L12 3Z" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16M9 3h6l1 4H8l1-4Z" />
      <path d="m6.5 7 1 14h9l1-14M10 11v6m4-6v6" />
    </>
  ),
  download: (
    <>
      <path d="M12 3v12m0 0 4-4m-4 4-4-4" />
      <path d="M5 19v2h14v-2" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3-9 5 9 5 9-5-9-5Z" />
      <path d="m3 12 9 5 9-5M3 16l9 5 9-5" />
    </>
  ),
  check: <path d="m5 12 4 4L19 6" />,
  chevron: <path d="m8 10 4 4 4-4" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5m0-8v.1" />
    </>
  ),
  zoom: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 4.5 4.5M10.5 8v5m-2.5-2.5h5" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 7v5h-5" />
      <path d="M19 12a7.5 7.5 0 1 0-2.2 5.3" />
    </>
  ),
};

export default function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      className="icon"
      fill="none"
      height={size}
      viewBox="0 0 24 24"
      width={size}
    >
      {iconPaths[name]}
    </svg>
  );
}

