import type { SVGProps } from "react";

export default function SistemaIconFilled(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="none"
      aria-hidden="true"
      {...props}
    >
      <path d="M2 3 L22 3 L22 11 L2 11 Z" />
      <path d="M2 13 L22 13 L22 21 L2 21 Z" />
      <circle cx="6" cy="7" r="1.5" fill="#000000" />
      <circle cx="12" cy="7" r="1.5" fill="#000000" />
      <circle cx="18" cy="7" r="1.5" fill="#000000" />
      <circle cx="6" cy="17" r="1.5" fill="#000000" />
      <circle cx="12" cy="17" r="1.5" fill="#000000" />
      <circle cx="18" cy="17" r="1.5" fill="#000000" />
    </svg>
  );
}