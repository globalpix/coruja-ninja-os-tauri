import type { SVGProps } from "react";

export default function TarefasIcon(props: SVGProps<SVGSVGElement>) {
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
      <rect x="6" y="3" width="12" height="18" rx="1" ry="1" />
      <path d="M6 7h12M6 11h12M6 15h8" />
      <path d="M9 3V1M15 3V1" />
    </svg>
  );
}