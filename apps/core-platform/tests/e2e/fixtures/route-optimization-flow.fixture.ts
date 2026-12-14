export const routeOptimizationShipments = [
  {
    pickup: { latitude: 43.7274, longitude: 7.4151 },
    delivery: { latitude: 43.7292, longitude: 7.4138 },
  },
  {
    pickup: { latitude: 43.7474, longitude: 7.4328 },
    delivery: { latitude: 43.7481, longitude: 7.4376 },
  },
  {
    pickup: { latitude: 43.7372, longitude: 7.4259 },
    delivery: { latitude: 43.7402, longitude: 7.4282 },
  },
];

const routeStopPlan = [
  [0, "PICKUP"],
  [1, "PICKUP"],
  [1, "DELIVERY"],
  [2, "PICKUP"],
  [2, "DELIVERY"],
  [0, "DELIVERY"],
] as const;

export function createShipmentBody(
  shipment: (typeof routeOptimizationShipments)[number],
) {
  return {
    pickup: endpoint(shipment.pickup),
    delivery: endpoint(shipment.delivery),
    weight: { value: 100, unit: "KILOGRAM" },
    dimensions: { length: 1, width: 1, height: 1, unit: "METER" },
  };
}

export function createRouteBody(shipmentIds: readonly string[]) {
  return {
    stops: routeStopPlan.map(([shipmentIndex, operationType], index) => {
      const hour = String(8 + index).padStart(2, "0");
      return {
        shipmentId: shipmentIds[shipmentIndex],
        operationType,
        plannedArrivalAt: `2030-01-01T${hour}:00:00.000Z`,
        plannedDepartureAt: `2030-01-01T${hour}:05:00.000Z`,
      };
    }),
  };
}

function endpoint(location: { latitude: number; longitude: number }) {
  return {
    address: {
      country: "MC",
      city: "Monaco",
      street: "Smoke test route",
      buildingNumber: "1",
      postalCode: "98000",
    },
    location,
    timeWindow: {
      start: "2030-01-01T00:00:00.000Z",
      end: "2030-01-10T00:00:00.000Z",
    },
  };
}
