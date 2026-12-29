import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, expect, it } from "vitest";

import { Field } from "../field/field";
import { DatePicker } from "./date-picker";

function StartDate() {
  const [date, setDate] = useState(new Date(2026, 11, 29));
  return (
    <Field label="Start date">
      {(props) => (
        <DatePicker
          {...props}
          value={date}
          earliest={new Date(2026, 11, 28)}
          onChange={setDate}
        />
      )}
    </Field>
  );
}

const openCalendar = () =>
  fireEvent.click(screen.getByRole("button", { name: /^Start date/ }));

beforeEach(() => void render(<StartDate />));

it("names the control with its label and date", () => {
  expect(
    screen.getByRole("button", { name: "Start date Tue, 29 Dec 2026" }),
  ).toBeInTheDocument();
});

it("changes the date and closes", async () => {
  openCalendar();

  fireEvent.click(screen.getByRole("button", { name: /31.* December 2026/ }));

  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  const trigger = screen.getByRole("button", { name: /Thu, 31 Dec 2026/ });
  expect(trigger).toHaveFocus();
});

it("does not offer days before the earliest one", () => {
  openCalendar();

  expect(
    screen.getByRole("button", { name: /27.* December 2026/ }),
  ).toBeDisabled();
  expect(
    screen.getByRole("button", { name: /28.* December 2026/ }),
  ).toBeEnabled();
});
