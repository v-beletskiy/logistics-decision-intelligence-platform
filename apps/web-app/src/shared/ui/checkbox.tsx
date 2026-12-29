import { Check } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/cn";

/** A native checkbox in our style, so forms and labels work as usual. */
export function Checkbox({
  className,
  ...props
}: Omit<ComponentProps<"input">, "type">) {
  return (
    <span className={cn("relative grid size-4.5 shrink-0", className)}>
      <input
        type="checkbox"
        className="peer appearance-none rounded-sm border border-input bg-card outline-hidden checked:border-primary checked:bg-primary focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 forced-colors:appearance-auto"
        {...props}
      />
      <Check
        aria-hidden
        strokeWidth={3}
        className="pointer-events-none absolute inset-0 m-auto size-3 text-primary-foreground opacity-0 transition-opacity peer-checked:opacity-100 forced-colors:hidden"
      />
    </span>
  );
}
