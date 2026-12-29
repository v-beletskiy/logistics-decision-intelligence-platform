import { ArrowRight } from "lucide-react";

interface RoutePathProps {
  readonly from: string;
  readonly to: string;
}

export function RoutePath({ from, to }: RoutePathProps) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {from} <ArrowRight aria-hidden className="size-3.5 shrink-0" />
      <span className="sr-only">to</span> {to}
    </span>
  );
}
