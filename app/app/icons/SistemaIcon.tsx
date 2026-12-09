import type { SVGProps } from "react";

export default function SistemaIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <rect x="2" y="3" width="20" height="8" rx="1" ry="1" />
      <rect x="2" y="13" width="20" height="8" rx="1" ry="1" />
      <circle cx="6" cy="7" r="1.5" />
      <circle cx="12" cy="7" r="1.5" />
      <circle cx="18" cy="7" r="1.5" />
      <circle cx="6" cy="17" r="1.5" />
      <circle cx="12" cy="17" r="1.5" />
      <circle cx="18" cy="17" r="1.5" />
    </svg>
  );
}