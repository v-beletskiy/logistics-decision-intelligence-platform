import type { ProposalDecision } from "../../api/use-decide-proposal";

export function DecisionMessage({
  decision,
}: {
  readonly decision: ProposalDecision;
}) {
  return (
    <p
      ref={moveFocus}
      role="status"
      tabIndex={-1}
      className="rounded-lg border border-success/60 bg-success/20 px-4 py-2.5 text-success-foreground outline-none"
    >
      {decision === "acceptance"
        ? "Proposal accepted. The route now uses the new stop order."
        : "Proposal rejected. The route keeps its current stop order."}
    </p>
  );
}

/** The decision removes the focused button, so focus moves to the result. */
function moveFocus(element: HTMLElement | null): void {
  element?.focus();
}
