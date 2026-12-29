import { Check, ChevronDown } from "lucide-react";
import { Select as RadixSelect } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/shared/lib/cn";

import { controlClassName } from "../field/field";

export interface SelectOption {
  readonly value: string;
  readonly label: string;
  /** A second line that helps to choose, such as a capacity. */
  readonly detail?: string;
  readonly isDisabled?: boolean;
}

interface SelectProps extends Omit<
  ComponentProps<"button">,
  "value" | "onChange" | "children"
> {
  readonly options: readonly SelectOption[];
  /** An empty string shows the placeholder. */
  readonly value: string;
  readonly placeholder?: string;
  readonly onChange: (value: string) => void;
}

export function Select({
  options,
  value,
  placeholder,
  onChange,
  disabled,
  className,
  ...triggerProps
}: SelectProps) {
  const selected = options.find((option) => option.value === value);
  return (
    <RadixSelect.Root
      value={value}
      onValueChange={onChange}
      disabled={disabled}
    >
      <RadixSelect.Trigger
        className={cn(
          controlClassName,
          "group flex items-center justify-between gap-2 text-left data-placeholder:text-muted-foreground",
          className,
        )}
        {...triggerProps}
      >
        <span className="truncate">
          <RadixSelect.Value placeholder={placeholder}>
            {selected?.label}
          </RadixSelect.Value>
        </span>
        <ChevronDown
          aria-hidden
          className="size-4 shrink-0 text-muted-foreground motion-safe:transition-transform group-data-[state=open]:rotate-180"
        />
      </RadixSelect.Trigger>
      <RadixSelect.Portal>
        <RadixSelect.Content
          position="popper"
          sideOffset={6}
          className="z-50 max-h-[min(20rem,var(--radix-select-content-available-height))] w-(--radix-select-trigger-width) overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-md motion-safe:animate-popup"
        >
          <RadixSelect.Viewport className="space-y-0.5 p-1.5">
            {options.map((option) => (
              <SelectItem key={option.value} option={option} />
            ))}
          </RadixSelect.Viewport>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  );
}

function SelectItem({
  option: { value, label, detail, isDisabled },
}: {
  readonly option: SelectOption;
}) {
  return (
    <RadixSelect.Item
      value={value}
      textValue={label}
      disabled={isDisabled}
      className="flex cursor-pointer items-center justify-between gap-2 rounded-sm px-2.5 py-2 outline-hidden select-none data-disabled:cursor-not-allowed data-disabled:text-muted-foreground data-highlighted:bg-muted"
    >
      <RadixSelect.ItemText>
        <span className="block">{label}</span>
        {detail && (
          <span className="block text-xs text-muted-foreground tabular-nums">
            {detail}
          </span>
        )}
      </RadixSelect.ItemText>
      <RadixSelect.ItemIndicator>
        <Check aria-hidden className="size-4 text-primary" />
      </RadixSelect.ItemIndicator>
    </RadixSelect.Item>
  );
}
