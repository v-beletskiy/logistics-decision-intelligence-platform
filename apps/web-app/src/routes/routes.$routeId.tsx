import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/routes/$routeId")({
  component: RouteReviewPage,
});

function RouteReviewPage() {
  return (
    <>
      <h1 className="text-2xl font-medium tracking-tight">Route review</h1>
      <p className="text-muted-foreground">This screen is not built yet.</p>
      <Link to="/" className="text-primary underline">
        Back to the decision inbox
      </Link>
    </>
  );
}
