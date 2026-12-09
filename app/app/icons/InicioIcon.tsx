import type { SVGProps } from "react";

export default function InicioIcon(props: SVGProps<SVGSVGElement>) {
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
      <rect x="3" y="9" width="18" height="12" rx="1" ry="1" />
      <path d="M3 9 L12 3 L21 9" />
      <rect x="10" y="15" width="4" height="6" rx="0.5" ry="0.5" />
      <rect x="17" y="5" width="2" height="4" rx="0.5" ry="0.5" />
    </svg>
  );
}