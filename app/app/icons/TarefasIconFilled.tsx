import type { SVGProps } from "react";

export default function TarefasIconFilled(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="none"
      aria-hidden="true"
      {...props}
    >
      <path d="M6 3 L18 3 L18 21 L6 21 Z" />
      <rect x="6" y="3" width="12" height="4" rx="1" ry="1" fill="#000000" />
      <path d="M6 11h12v2H6z M6 15h8v2H6z" fill="#000000" />
      <path d="M9 1v2h6V1z" fill="#000000" />
    </svg>
  );
}