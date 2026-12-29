import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { Button } from "../button/button";
import type { MapLine, MapMarker } from "./draw-on-map";
import { MapView } from "./map-view";

const paris = { latitude: 48.857, longitude: 2.352 };
const amiens = { latitude: 49.894, longitude: 2.296 };
const lille = { latitude: 50.629, longitude: 3.057 };
const lyon = { latitude: 45.764, longitude: 4.836 };

const north = {
  lines: [
    { id: "direct", points: [paris, lille], variant: "dashed" },
    { id: "route", points: [paris, amiens, lille], variant: "primary" },
  ] satisfies MapLine[],
  markers: [paris, amiens, lille].map(toMarker),
};
const south = {
  lines: [
    { id: "route", points: [paris, lyon], variant: "primary" },
  ] satisfies MapLine[],
  markers: [paris, lyon].map(toMarker),
};

const meta = { title: "shared/ui/MapView" } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const LinesAndMarkers: Story = {
  render: function LinesAndMarkers() {
    const [isNorth, setIsNorth] = useState(true);
    return (
      <div className="space-y-4">
        <Button variant="secondary" onClick={() => setIsNorth(!isNorth)}>
          Show another route
        </Button>
        <MapView
          {...(isNorth ? north : south)}
          errorMessage="The map could not be loaded."
          className="h-80"
        />
      </div>
    );
  },
};

function toMarker(location: MapMarker["location"], index: number): MapMarker {
  return { location, label: String(index + 1) };
}
