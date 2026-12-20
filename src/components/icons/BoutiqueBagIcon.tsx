import type { SVGProps } from "react";

/**
 * Minimalist luxury boutique shopping tote icon:
 * crisp structured rectangle with a single clean arch handle on top.
 */
export function BoutiqueBagIcon({
  className = "h-5 w-5",
  strokeWidth = 1.75,
  ...props
}: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M8.5 8V6.5a3.5 3.5 0 0 1 7 0V8" />
      <rect x="4.5" y="8" width="15" height="12.5" rx="1.25" />
    </svg>
  );
}
