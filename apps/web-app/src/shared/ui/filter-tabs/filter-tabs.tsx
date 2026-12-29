import { useSlideFromPrevious } from "@/shared/lib/motion";

interface FilterTabsProps<Value extends string> {
  readonly label: string;
  readonly options: readonly {
    readonly value: Value;
    readonly label: string;
    readonly count?: number;
  }[];
  readonly value: Value;
  readonly onChange: (value: Value) => void;
}

/** Switches between views of the same data. */
export function FilterTabs<Value extends string>({
  label,
  options,
  value,
  onChange,
}: FilterTabsProps<Value>) {
  const pill = useSlideFromPrevious<HTMLSpanElement>(value);
  return (
    <div
      role="group"
      aria-label={label}
      className="relative isolate flex w-fit max-w-full overflow-x-auto rounded-full border bg-card p-1"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="relative h-8 rounded-full px-3.5 text-xs whitespace-nowrap text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-pressed:text-background"
        >
          {option.value === value && (
            <span
              ref={pill}
              aria-hidden
              className="absolute inset-0 -z-10 rounded-full bg-foreground"
            />
          )}
          {option.label}
          {option.count !== undefined && (
            <span className="ml-1.5 tabular-nums">{option.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}
