import { Link } from "@tanstack/react-router";

import { formatVolume, formatWeight } from "@/shared/lib/format/format";
import { Button } from "@/shared/ui/button/button";
import { DialogFooter } from "@/shared/ui/dialog";

import type { Load } from "../../../domain/vehicle-fit/vehicle-fit";

interface CreateRouteFooterProps {
  readonly shipmentCount: number;
  readonly stopCount: number;
  readonly load: Load;
  readonly isPending: boolean;
  readonly error: Error | null;
  /** Set when the route was created but its assignment failed. */
  readonly createdRouteId?: string;
  readonly onCancel: () => void;
}

/** Sums up the route and submits the form that it is in. */
export function CreateRouteFooter({
  shipmentCount,
  stopCount,
  load,
  isPending,
  error,
  createdRouteId,
  onCancel,
}: CreateRouteFooterProps) {
  const isRouteCreated = createdRouteId !== undefined;
  return (
    <DialogFooter>
      <div className="min-w-0 flex-1 basis-72">
        {error ? (
          <SubmitError error={error} createdRouteId={createdRouteId} />
        ) : (
          <p className="text-muted-foreground">
            {describeSelection(shipmentCount, stopCount, load)}
          </p>
        )}
      </div>
      <div className="flex gap-2">
        <Button variant="secondary" onClick={onCancel}>
          {isRouteCreated ? "Close" : "Cancel"}
        </Button>
        <Button type="submit" disabled={isPending}>
          {submitLabel(isPending, isRouteCreated)}
        </Button>
      </div>
    </DialogFooter>
  );
}

interface DiscardPromptProps {
  readonly onKeepEditing: () => void;
  readonly onDiscard: () => void;
}

/** Replaces the footer when the user leaves with unsaved work. */
export function DiscardPrompt({
  onKeepEditing,
  onDiscard,
}: DiscardPromptProps) {
  return (
    <DialogFooter>
      <p role="alert">Discard this route? Your choices will be lost.</p>
      <div className="flex gap-2">
        <Button variant="secondary" autoFocus onClick={onKeepEditing}>
          Keep editing
        </Button>
        <Button variant="destructive" onClick={onDiscard}>
          Discard
        </Button>
      </div>
    </DialogFooter>
  );
}

function SubmitError({
  error,
  createdRouteId,
}: {
  readonly error: Error;
  readonly createdRouteId?: string;
}) {
  return (
    <div role="alert" className="text-destructive">
      {createdRouteId ? (
        <>
          <p>
            The route was created, but it has no vehicle and driver yet.{" "}
            {error.message} Choose another one and try again.
          </p>
          <Link
            to="/routes/$routeId"
            params={{ routeId: createdRouteId }}
            replace
            state
            className="underline underline-offset-2"
          >
            Open the route without them
          </Link>
        </>
      ) : (
        <p>The route was not created. {error.message}</p>
      )}
    </div>
  );
}

function submitLabel(isPending: boolean, isRouteCreated: boolean): string {
  if (isPending) return "Saving…";
  return isRouteCreated ? "Assign vehicle and driver" : "Create route";
}

function describeSelection(
  shipmentCount: number,
  stopCount: number,
  { weightKg, volumeM3 }: Load,
): string {
  if (shipmentCount === 0) return "No shipments selected yet";
  return [
    `${shipmentCount} ${shipmentCount === 1 ? "shipment" : "shipments"}`,
    `${stopCount} stops`,
    formatWeight(weightKg),
    formatVolume(volumeM3),
  ].join(" · ");
}
