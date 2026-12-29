import {
  CircleCheck,
  type LucideIcon,
  Sparkles,
  TriangleAlert,
  Waypoints,
} from "lucide-react";

import type {
  RecommendationAnalysis,
  RecommendationFinding,
} from "@/shared/domain/recommendation/recommendation";
import { Card } from "@/shared/ui/card";

import { ConfidenceMeter } from "../../confidence-meter";

interface FindingGroup {
  readonly category: RecommendationFinding["category"];
  readonly title: string;
  readonly icon: LucideIcon;
  readonly iconClassName: string;
}

const groups: readonly FindingGroup[] = [
  {
    category: "RISK",
    title: "Risks to check",
    icon: TriangleAlert,
    iconClassName: "text-warning-foreground",
  },
  {
    category: "STRENGTH",
    title: "What gets better",
    icon: CircleCheck,
    iconClassName: "text-success-foreground",
  },
  {
    category: "ASSUMPTION",
    title: "Assumptions",
    icon: Waypoints,
    iconClassName: "text-muted-foreground",
  },
];

interface AnalysisCardProps {
  /** Omitted while the analysis is still running. */
  readonly analysis?: RecommendationAnalysis;
}

export function AnalysisCard({ analysis }: AnalysisCardProps) {
  return (
    <Card>
      <h2 className="mb-3 flex items-center gap-1.5 font-mono text-xs text-muted-foreground uppercase">
        <Sparkles aria-hidden className="size-3.5 text-ai" />
        AI analysis
      </h2>
      {analysis ? (
        <Analysis {...analysis} />
      ) : (
        <>
          <p className="font-medium">Still in progress</p>
          <p className="text-muted-foreground">
            It appears here when it is ready. You can already decide.
          </p>
        </>
      )}
    </Card>
  );
}

function Analysis({ summary, confidence, findings }: RecommendationAnalysis) {
  return (
    <>
      <p>{summary}</p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-y py-2.5">
        <span className="text-muted-foreground">AI confidence</span>
        <ConfidenceMeter confidence={confidence} />
      </div>
      {groups.map(({ category, title, icon: Icon, iconClassName }) => {
        const matching = findings.filter(
          (finding) => finding.category === category,
        );
        if (matching.length === 0) return null;
        return (
          <section key={category} className="mt-4">
            <h3 className="mb-1.5 flex items-center gap-1.5 font-medium">
              <Icon aria-hidden className={`size-4 ${iconClassName}`} />
              {title}
            </h3>
            <ul className="space-y-2">
              {matching.map((finding) => (
                <li key={finding.title}>
                  <p>{finding.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {finding.description}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
