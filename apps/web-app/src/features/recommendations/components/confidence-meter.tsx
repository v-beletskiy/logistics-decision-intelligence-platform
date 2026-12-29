interface ConfidenceMeterProps {
  /** From 0 to 100. */
  readonly confidence: number;
}

export function ConfidenceMeter({ confidence }: ConfidenceMeterProps) {
  const percentage = `${Math.round(confidence)}%`;
  return (
    <div className="flex items-center gap-3 tabular-nums">
      <div aria-hidden className="h-1 w-20 rounded-full bg-border">
        <div
          className="h-full rounded-full bg-success-foreground"
          style={{ width: percentage }}
        />
      </div>
      {percentage}
    </div>
  );
}
