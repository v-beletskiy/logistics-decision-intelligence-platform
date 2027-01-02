import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/shared/ui/button/button";

interface PaginationProps {
  /** Names the list for screen readers, such as "Pages of routes". */
  readonly label: string;
  readonly page: number;
  readonly totalPages: number;
  readonly onChange: (page: number) => void;
}

/** Moves between the pages of a list. Hidden when everything fits on one. */
export function Pagination({
  label,
  page,
  totalPages,
  onChange,
}: PaginationProps) {
  if (totalPages <= 1 && page === 1) return null;
  return (
    <nav
      aria-label={label}
      className="flex items-center justify-between gap-4 text-xs"
    >
      <p className="text-muted-foreground tabular-nums">
        Page {page} of {totalPages}
      </p>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          // The list can have become shorter since this page was opened.
          onClick={() => onChange(Math.max(1, Math.min(page - 1, totalPages)))}
        >
          <ChevronLeft aria-hidden className="size-3.5" />
          Previous
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
        >
          Next
          <ChevronRight aria-hidden className="size-3.5" />
        </Button>
      </div>
    </nav>
  );
}
