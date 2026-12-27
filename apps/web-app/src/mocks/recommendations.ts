import type { PendingRecommendation } from "@/features/decision-inbox/domain/recommendation";

const HOUR_MS = 60 * 60 * 1000;
const QUARTER_HOUR_MS = HOUR_MS / 4;

interface RecommendationSeed {
  readonly number: number;
  readonly from: string;
  readonly to: string;
  readonly stopCount: number;
  readonly startsInHours: number;
  readonly createdHoursAgo: number;
  /** Before and after. */
  readonly km: readonly [number, number];
  readonly minutes: readonly [number, number];
  readonly score: number;
  /** Omit while the analysis is still running. */
  readonly confidence?: number;
  readonly risks?: readonly string[];
}

const seeds: readonly RecommendationSeed[] = [
  {
    number: 1042,
    from: "Gennevilliers",
    to: "Lille",
    stopCount: 6,
    startsInHours: 3,
    createdHoursAgo: 0.4,
    km: [318, 274],
    minutes: [305, 258],
    score: 14.6,
    confidence: 91,
    risks: ["Tight delivery window in Arras"],
  },
  {
    number: 1038,
    from: "Rungis",
    to: "Orléans",
    stopCount: 4,
    startsInHours: 5,
    createdHoursAgo: 1.2,
    km: [167, 148],
    minutes: [172, 151],
    score: 11.8,
    confidence: 88,
  },
  {
    number: 1047,
    from: "Roissy-en-France",
    to: "Reims",
    stopCount: 5,
    startsInHours: 18,
    createdHoursAgo: 0.05,
    km: [204, 189],
    minutes: [196, 184],
    score: 6.9,
  },
  {
    number: 1051,
    from: "Bonneuil-sur-Marne",
    to: "Dijon",
    stopCount: 8,
    startsInHours: 31,
    createdHoursAgo: 2,
    km: [412, 341],
    minutes: [398, 336],
    score: 16.5,
    confidence: 84,
    risks: ["Longer first leg", "Driver break falls on a delivery"],
  },
  {
    number: 1053,
    from: "Gennevilliers",
    to: "Rouen",
    stopCount: 5,
    startsInHours: 42,
    createdHoursAgo: 3.5,
    km: [176, 152],
    minutes: [168, 171],
    score: 7.2,
    confidence: 73,
    risks: ["More time on city roads"],
  },
  {
    number: 1056,
    from: "Rungis",
    to: "Tours",
    stopCount: 7,
    startsInHours: 54,
    createdHoursAgo: 20,
    km: [289, 268],
    minutes: [281, 266],
    score: 6.3,
    confidence: 90,
  },
];

function toRecommendation(
  seed: RecommendationSeed,
  now: number,
): PendingRecommendation {
  const suffix = String(seed.number).padStart(12, "0");
  const startsAt =
    Math.round((now + seed.startsInHours * HOUR_MS) / QUARTER_HOUR_MS) *
    QUARTER_HOUR_MS;
  return {
    id: `00000000-0000-4000-8000-${suffix}`,
    score: seed.score,
    createdAt: new Date(now - seed.createdHoursAgo * HOUR_MS).toISOString(),
    facts: [
      {
        metric: "TOTAL_DISTANCE",
        baselineValue: seed.km[0],
        recommendedValue: seed.km[1],
        unit: "KILOMETERS",
      },
      {
        metric: "TOTAL_DURATION",
        baselineValue: seed.minutes[0] * 60,
        recommendedValue: seed.minutes[1] * 60,
        unit: "SECONDS",
      },
    ],
    analysisStatus: seed.confidence === undefined ? "PENDING" : "COMPLETED",
    analysis:
      seed.confidence === undefined
        ? undefined
        : {
            summary: "The new stop order removes a detour.",
            confidence: seed.confidence,
            findings: (seed.risks ?? []).map((title) => ({
              category: "RISK",
              title,
              description: title,
            })),
          },
    route: {
      id: `10000000-0000-4000-8000-${suffix}`,
      reference: `RT-${seed.number}`,
      originCity: seed.from,
      destinationCity: seed.to,
      stopCount: seed.stopCount,
      startsAt: new Date(startsAt).toISOString(),
    },
  };
}

/** Dates are relative to `now`, so the demo data never looks out of date. */
export function pendingRecommendations(
  now = new Date(),
): readonly PendingRecommendation[] {
  return seeds.map((seed) => toRecommendation(seed, now.getTime()));
}
