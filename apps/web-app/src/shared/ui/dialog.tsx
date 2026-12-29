import { X } from "lucide-react";
import { Dialog as RadixDialog } from "radix-ui";
import { type ComponentProps, type ReactNode, useRef } from "react";

import { cn } from "@/shared/lib/cn";

import { Button } from "./button/button";

interface DialogProps {
  readonly title: string;
  readonly description: string;
  readonly onClose: () => void;
  /** Usually a `DialogBody` and a `DialogFooter`. */
  readonly children: ReactNode;
}

/**
 * A large dialog for a whole task. It is open while it is rendered. Its height stays
 * the same when the content changes, and it fills the screen on phones.
 */
export function Dialog({ title, description, onClose, children }: DialogProps) {
  const opener = useRef<Element>(null);
  return (
    <RadixDialog.Root open onOpenChange={onClose}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay
          data-dialog-overlay
          className="fixed inset-0 z-50 grid place-items-center bg-black/40 sm:p-4"
        >
          <RadixDialog.Content
            // A link or a URL opens the dialog, so Radix has no trigger to return to.
            onOpenAutoFocus={() => {
              opener.current = document.activeElement;
            }}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              if (opener.current instanceof HTMLElement) opener.current.focus();
            }}
            className="flex h-dvh w-full max-w-6xl flex-col bg-card text-card-foreground shadow-lg outline-hidden motion-safe:animate-popup sm:h-[min(52rem,100dvh-2rem)] sm:rounded-xl"
          >
            <header className="flex items-start justify-between gap-4 border-b px-6 py-5">
              <div>
                <RadixDialog.Title className="text-xl font-medium tracking-tight">
                  {title}
                </RadixDialog.Title>
                <RadixDialog.Description className="text-muted-foreground">
                  {description}
                </RadixDialog.Description>
              </div>
              <RadixDialog.Close asChild>
                <Button variant="ghost" size="icon" aria-label="Close">
                  <X aria-hidden className="size-4" />
                </Button>
              </RadixDialog.Close>
            </header>
            {children}
          </RadixDialog.Content>
        </RadixDialog.Overlay>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

/** Scrolls when its content does not fit. */
export function DialogBody({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("min-h-0 flex-1 overflow-y-auto p-6", className)}
      {...props}
    />
  );
}

/** Keeps the actions in view while the body scrolls. */
export function DialogFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t px-6 py-4",
        className,
      )}
      {...props}
    />
  );
}
