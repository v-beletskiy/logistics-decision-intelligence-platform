import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";

import { mockId } from "@/mocks/database";
import { addWaitingShipments } from "@/mocks/handlers";
import { server } from "@/mocks/server";
import { renderApp, signIn } from "@/testing/render-app";

// Loads the dialog up front, so the first test does not wait for its code.
import "./create-route-dialog";

const FREE_VEHICLE = mockId("vehicle", 2);
const FREE_DRIVER = mockId("driver", 0);

/** Records the commands that the page sends. */
function recordCommands() {
  const commands: { path: string; body: unknown }[] = [];
  server.events.on("request:start", async ({ request }) => {
    if (request.method !== "POST") return;
    const { pathname } = new URL(request.url);
    commands.push({ path: pathname, body: await request.clone().json() });
  });
  return commands;
}

async function selectShipment(reference: string) {
  fireEvent.click(
    await screen.findByRole("checkbox", { name: new RegExp(reference) }),
  );
}

async function choose(label: string, option: RegExp) {
  fireEvent.click(screen.getByRole("combobox", { name: label }));
  fireEvent.click(await screen.findByRole("option", { name: option }));
}

const submit = (name = "Create route") =>
  fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  signIn();
  server.events.removeAllListeners();
});

it("offers only available vehicles and drivers", async () => {
  const searches = new Map<string, string>();
  server.events.on("request:start", ({ request }) => {
    const { pathname, search } = new URL(request.url);
    searches.set(pathname, search);
  });
  renderApp("/routes?dialog=create-route");

  await screen.findByRole("checkbox", { name: /SH-2100/ });

  expect(searches.get("/api/v1/vehicles")).toBe(
    "?status=AVAILABLE&page=1&pageSize=100",
  );
  expect(searches.get("/api/v1/drivers")).toBe(
    "?status=AVAILABLE&sortBy=name&page=1&pageSize=100",
  );
});

it("keeps the chosen shipments when more are loaded", async () => {
  addWaitingShipments(30);
  renderApp("/routes?dialog=create-route");
  await selectShipment("SH-2100");
  expect(screen.queryByRole("checkbox", { name: /SH-9029/ })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Load more shipments" }));

  await selectShipment("SH-9029");
  expect(screen.getByRole("checkbox", { name: /SH-2100/ })).toBeChecked();
  expect(screen.getByText(/^2 shipments · 4 stops/)).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Load more shipments" }),
  ).toBeNull();
});

it("explains what is missing", async () => {
  renderApp("/routes?dialog=create-route");
  await screen.findByRole("checkbox", { name: /SH-2100/ });

  submit();

  expect(
    await screen.findByText("Select at least one shipment."),
  ).toBeInTheDocument();
  expect(screen.getByText("Choose a vehicle.")).toBeInTheDocument();
  expect(screen.getByText("Choose a driver.")).toBeInTheDocument();
});

it("creates the route, assigns the crew, and opens the route", async () => {
  const commands = recordCommands();
  renderApp("/routes?dialog=create-route");
  await selectShipment("SH-2100");
  await selectShipment("SH-2101");
  fireEvent.click(
    screen.getByRole("button", { name: "Move pickup in Compiègne later" }),
  );
  await choose("Vehicle", /HB-351-QC/);
  await choose("Driver", /Amélie Garnier/);

  submit();

  expect(
    await screen.findByRole("heading", { name: "Gennevilliers to Lille" }),
  ).toBeInTheDocument();
  expect(commands).toMatchObject([
    {
      path: "/api/v1/routes",
      body: {
        stops: [
          { shipmentId: mockId("shipment", 2100), operationType: "PICKUP" },
          { shipmentId: mockId("shipment", 2100), operationType: "DELIVERY" },
          { shipmentId: mockId("shipment", 2101), operationType: "PICKUP" },
          { shipmentId: mockId("shipment", 2101), operationType: "DELIVERY" },
        ],
      },
    },
    {
      path: "/api/v1/assignments",
      body: { vehicleId: FREE_VEHICLE, driverId: FREE_DRIVER },
    },
  ]);
});

it("does not create a second route when only the assignment fails", async () => {
  const commands = recordCommands();
  renderApp("/routes?dialog=create-route");
  await selectShipment("SH-2100");
  await choose("Vehicle", /HB-351-QC/);
  await choose("Driver", /Mateusz Nowak/);

  submit();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "The route was created, but it has no vehicle and driver yet.",
  );
  expect(screen.getByRole("checkbox", { name: /SH-2100/ })).toBeDisabled();

  await choose("Driver", /Amélie Garnier/);
  submit("Assign vehicle and driver");

  await screen.findByRole("heading", { name: "Gennevilliers to Beauvais" });
  expect(commands.map(({ path }) => path)).toEqual([
    "/api/v1/routes",
    "/api/v1/assignments",
    "/api/v1/assignments",
  ]);
});

it("greys out vehicles that are too small and says why", async () => {
  renderApp("/routes?dialog=create-route");
  await selectShipment("SH-2102");

  fireEvent.click(screen.getByRole("combobox", { name: "Vehicle" }));

  const option = await screen.findByRole("option", { name: /GK-218-ZT/ });
  expect(option).toHaveAttribute("aria-disabled", "true");
  expect(option).toHaveTextContent("800 kg over");
});

it("does not start a route in the past", async () => {
  const commands = recordCommands();
  renderApp("/routes?dialog=create-route");
  await selectShipment("SH-2100");
  const today = new Date();
  fireEvent.click(screen.getByRole("button", { name: /^Start date/ }));
  const calendar = within(
    await screen.findByRole("dialog", { name: "Start date" }),
  );
  if (tomorrowIsNextMonth(today)) {
    fireEvent.click(calendar.getByRole("button", { name: /previous month/i }));
  }
  fireEvent.click(calendar.getByRole("button", { name: /^Today/ }));
  await choose("Start time", /^00:00$/);

  submit();

  expect(
    await screen.findByText("Choose a time in the future."),
  ).toBeInTheDocument();
  expect(commands).toEqual([]);
});

function tomorrowIsNextMonth(today: Date): boolean {
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  return tomorrow.getMonth() !== today.getMonth();
}

it("rejects a vehicle that became too small", async () => {
  const commands = recordCommands();
  renderApp("/routes?dialog=create-route");
  await selectShipment("SH-2100");
  await choose("Vehicle", /GK-218-ZT/);
  await choose("Driver", /Amélie Garnier/);
  await selectShipment("SH-2102");
  expect(screen.getByText("2,940 of 1,300 kg")).toBeInTheDocument();

  submit();

  expect(
    await screen.findByText("The load is too big for this vehicle."),
  ).toBeInTheDocument();
  await waitFor(() => expect(commands).toEqual([]));
});

it("opens over the current list and leads back to it from the new route", async () => {
  const router = renderApp("/shipments?view=waiting");
  fireEvent.click(await screen.findByRole("link", { name: "Create route" }));
  await selectShipment("SH-2100");
  await choose("Vehicle", /HB-351-QC/);
  await choose("Driver", /Amélie Garnier/);

  submit();

  await screen.findByRole("heading", { name: "Gennevilliers to Beauvais" });
  fireEvent.click(
    within(screen.getByRole("main")).getByRole("link", { name: "Shipments" }),
  );
  await screen.findByRole("heading", { name: "Shipments" });
  expect(router.state.location.href).toBe("/shipments?view=waiting");
});

it("closes at once when nothing was chosen", async () => {
  const router = renderApp("/shipments?view=waiting&dialog=create-route");
  await screen.findByRole("checkbox", { name: /SH-2100/ });

  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(router.state.location.href).toBe("/shipments?view=waiting");
});

it("asks before it discards choices", async () => {
  renderApp("/routes?dialog=create-route");
  await selectShipment("SH-2100");

  fireEvent.keyDown(document.activeElement!, { key: "Escape" });
  const keepEditing = await screen.findByRole("button", {
    name: "Keep editing",
  });
  expect(keepEditing).toHaveFocus();
  fireEvent.click(keepEditing);
  expect(await screen.findByRole("button", { name: "Cancel" })).toBeVisible();
  expect(screen.getByRole("checkbox", { name: /SH-2100/ })).toBeChecked();

  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  fireEvent.click(await screen.findByRole("button", { name: "Discard" }));

  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});
