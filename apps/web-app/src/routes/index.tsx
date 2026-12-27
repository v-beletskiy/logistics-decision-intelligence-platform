import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({ component: DecisionInboxPage });

function DecisionInboxPage() {
  return (
    <>
      <h1 className="text-xl font-semibold">Decision inbox</h1>
      <p className="text-muted-foreground">This screen is not built yet.</p>
    </>
  );
}
