import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

import { Card } from "./card";

/** Holds a table whose rows reach the edges of the card. */
export function TableCard({ children }: { readonly children: ReactNode }) {
  return <Card className="overflow-hidden px-0 pt-5 pb-2">{children}</Card>;
}

interface TableProps {
  /** Names the table for screen readers. */
  readonly caption: string;
  readonly className?: string;
  readonly children: ReactNode;
}

/**
 * Column widths come from the header cells, not the content, so they stay the same
 * when the rows change. Give each `th` a width class.
 */
export function Table({ caption, className, children }: TableProps) {
  return (
    <div className="relative overflow-x-auto">
      <table
        className={cn("w-full min-w-4xl table-fixed text-left", className)}
      >
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

export function TableHeader({ children }: { readonly children: ReactNode }) {
  return (
    <thead className="font-mono text-xs text-muted-foreground uppercase">
      <tr className="border-b [&>th]:px-3 [&>th]:pb-2.5 [&>th]:font-normal [&>th]:first:pl-6 [&>th]:last:pr-6">
        {children}
      </tr>
    </thead>
  );
}

export function TableRow({ className, ...props }: ComponentProps<"tr">) {
  return (
    <tr
      className={cn(
        "relative border-b last:border-b-0 hover:bg-accent [&>td]:px-3 [&>td]:py-3 [&>td]:first:pl-6 [&>td]:last:pr-6",
        className,
      )}
      {...props}
    />
  );
}

/** Makes a link cover its whole `TableRow`. */
export const rowLinkClassName =
  "font-medium outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-ring";

/** The secondary line of a table cell. */
export function CellDetail({ children }: { readonly children: ReactNode }) {
  return <div className="text-xs text-muted-foreground">{children}</div>;
}
