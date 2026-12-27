import type { ReactNode } from "react";

interface StateMessageProps {
  readonly icon: ReactNode;
  readonly title: string;
  readonly description: string;
  readonly action?: ReactNode;
}

/** Explains why a screen has no content, such as an empty list or an error. */
export function StateMessage({
  icon,
  title,
  description,
  action,
}: StateMessageProps) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <div
        aria-hidden
        className="mb-4 rounded-full bg-muted p-3 text-muted-foreground"
      >
        {icon}
      </div>
      <h2 className="text-base font-medium">{title}</h2>
      <p className="max-w-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
