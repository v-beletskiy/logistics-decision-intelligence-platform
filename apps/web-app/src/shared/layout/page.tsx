import type { ReactNode } from "react";

/** The frame of a page's content: its width and the space between its parts. */
export function Page({ children }: { readonly children: ReactNode }) {
  return <div className="mx-auto max-w-7xl space-y-6">{children}</div>;
}
