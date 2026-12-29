import type { ComponentProps } from "react";

/** The product mark, a route between two stops. `public/favicon.svg` is a copy. */
export function Logo(props: ComponentProps<"svg">) {
  return (
    <svg aria-hidden viewBox="0 0 32 32" fill="none" {...props}>
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <g className="stroke-primary-foreground" strokeWidth="2">
        <path d="M12.75 22H17.5a3 3 0 0 0 0-6h-3a3 3 0 0 1 0-6h4.75" />
        <circle cx="10" cy="22" r="2.75" />
      </g>
      <circle cx="22" cy="10" r="3.5" className="fill-primary-foreground" />
    </svg>
  );
}
