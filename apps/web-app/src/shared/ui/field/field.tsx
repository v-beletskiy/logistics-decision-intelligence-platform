import { type ComponentProps, type ReactNode, useId } from "react";

import { cn } from "@/shared/lib/cn";

interface ControlProps {
  readonly id: string;
  /** The id of the label, for controls that must name themselves. */
  readonly "aria-labelledby": string;
  readonly "aria-invalid": boolean;
  readonly "aria-describedby": string | undefined;
}

interface FieldProps {
  readonly label: string;
  readonly hint?: string;
  readonly error?: string;
  /** Renders the control. Spread the props on it to connect label and error. */
  readonly children: (control: ControlProps) => ReactNode;
}

export function Field({ label, hint, error, children }: FieldProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const messageId = `${id}-message`;
  const message = error ?? hint;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label id={labelId} htmlFor={id} className="block font-medium">
        {label}
      </label>
      {children({
        id,
        "aria-labelledby": labelId,
        "aria-invalid": error !== undefined,
        "aria-describedby": message ? messageId : undefined,
      })}
      {message && (
        <p
          id={messageId}
          className={cn(
            "text-xs",
            error ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {message}
        </p>
      )}
    </div>
  );
}

/** The look of every control in a form, such as an input or a select. */
export const controlClassName =
  "h-10 w-full rounded-md border border-input bg-card px-3 outline-hidden hover:not-disabled:border-foreground/60 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/20";

interface InputProps extends ComponentProps<"input"> {
  /** A unit shown at the end, such as "min". Name it in the label too. */
  readonly suffix?: string;
}

export function Input({ className, suffix, ...props }: InputProps) {
  const input = (
    <input
      className={cn(
        controlClassName,
        // The arrows would cover the suffix. The arrow keys still work.
        suffix &&
          "pr-12 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none",
        className,
      )}
      {...props}
    />
  );
  if (!suffix) return input;
  return (
    <div className="relative">
      {input}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-muted-foreground"
      >
        {suffix}
      </span>
    </div>
  );
}
