import type { SVGProps } from "react";

export default function InicioIconFilled(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="none"
      aria-hidden="true"
      {...props}
    >
      <path d="M3 9 L12 3 L21 9 L21 21 L3 21 Z" />
      <path d="M10 15 L10 21 L14 21 L14 15 Z" fill="#000000" />
      <rect x="17" y="5" width="2" height="4" rx="0.5" ry="0.5" />
    </svg>
  );
}