import { createFileRoute } from "@tanstack/react-router";

import { DecisionInboxPage } from "@/features/decision-inbox/pages/decision-inbox-page/decision-inbox-page";

export const Route = createFileRoute("/")({ component: DecisionInboxPage });
