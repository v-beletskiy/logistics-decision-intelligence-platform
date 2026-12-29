import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Popover } from "radix-ui";
import { type ComponentProps, useState } from "react";
import { DayPicker } from "react-day-picker";
import { enGB } from "react-day-picker/locale";

import { cn } from "@/shared/lib/cn";
import { formatDate } from "@/shared/lib/format/format";

import { controlClassName } from "../field/field";

interface DatePickerProps extends Omit<
  ComponentProps<"button">,
  "value" | "onChange" | "children"
> {
  readonly id: string;
  readonly "aria-labelledby": string;
  readonly value: Date;
  /** Days before this one cannot be chosen. */
  readonly earliest?: Date;
  readonly onChange: (date: Date) => void;
}

export function DatePicker({
  value,
  earliest,
  onChange,
  className,
  id,
  "aria-labelledby": labelId,
  ...triggerProps
}: DatePickerProps) {
  const valueId = `${id}-value`;
  const [isOpen, setIsOpen] = useState(false);

  function choose(date: Date) {
    onChange(date);
    setIsOpen(false);
  }

  return (
    <Popover.Root open={isOpen} onOpenChange={setIsOpen}>
      <Popover.Trigger
        id={id}
        // Reads out the label and the chosen date.
        aria-labelledby={`${labelId} ${valueId}`}
        className={cn(
          controlClassName,
          "flex items-center justify-between gap-2 text-left data-[state=open]:border-ring",
          className,
        )}
        {...triggerProps}
      >
        <span id={valueId} className="truncate">
          {formatDate(value)}
        </span>
        <CalendarDays
          aria-hidden
          className="size-4 shrink-0 text-muted-foreground"
        />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          collisionPadding={8}
          aria-labelledby={labelId}
          className="z-50 rounded-lg border bg-popover p-4 text-popover-foreground shadow-md outline-hidden motion-safe:animate-popup"
        >
          <DayPicker
            mode="single"
            required
            autoFocus
            showOutsideDays
            locale={enGB}
            selected={value}
            defaultMonth={value}
            onSelect={choose}
            startMonth={earliest}
            disabled={earliest && { before: earliest }}
            components={{ Chevron }}
            classNames={calendarClassNames}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

const monthButtonClassName =
  "grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring aria-disabled:opacity-30 aria-disabled:hover:bg-transparent";

const calendarClassNames: ComponentProps<typeof DayPicker>["classNames"] = {
  months: "relative",
  nav: "absolute top-0 right-0 flex gap-1",
  button_previous: monthButtonClassName,
  button_next: monthButtonClassName,
  month_caption: "mb-3 flex h-8 items-center pl-2.5 font-medium",
  month_grid: "border-collapse",
  weekday: "size-9 text-xs font-normal text-muted-foreground",
  day: "group p-0.5",
  day_button:
    "grid size-9 place-items-center rounded-full tabular-nums hover:not-disabled:bg-muted focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring group-data-outside:text-muted-foreground group-data-today:font-semibold group-data-today:text-primary disabled:opacity-40 group-aria-selected:bg-primary group-aria-selected:text-primary-foreground group-aria-selected:hover:not-disabled:bg-primary-hover",
};

function Chevron({ orientation }: { readonly orientation?: string }) {
  const Icon = orientation === "left" ? ChevronLeft : ChevronRight;
  return <Icon aria-hidden className="size-4" />;
}
