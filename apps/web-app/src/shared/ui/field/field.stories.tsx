import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

import { Checkbox } from "../checkbox";
import { DatePicker } from "../date-picker/date-picker";
import { Select } from "../select/select";
import { Field, Input } from "./field";

const meta = { title: "shared/ui/Field" } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: function Default() {
    const [vehicle, setVehicle] = useState("");
    const [date, setDate] = useState(new Date(2026, 11, 29));
    return (
      <div className="max-w-sm space-y-5">
        <Field label="Name">{(props) => <Input {...props} />}</Field>
        <Field label="Minutes at each stop">
          {(props) => (
            <Input {...props} type="number" suffix="min" defaultValue={20} />
          )}
        </Field>
        <Field label="Start date">
          {(props) => (
            <DatePicker
              {...props}
              value={date}
              earliest={new Date(2026, 11, 10)}
              onChange={setDate}
            />
          )}
        </Field>
        <Field label="Vehicle" hint="Only available vehicles are listed.">
          {(props) => (
            <Select
              {...props}
              placeholder="Choose a vehicle"
              value={vehicle}
              onChange={setVehicle}
              options={[
                {
                  value: "small",
                  label: "Renault Master · GK-218-ZT",
                  detail: "1,300 kg · 13 m³ · 240 kg over",
                  isDisabled: true,
                },
                {
                  value: "large",
                  label: "Renault D 12t · HB-351-QC",
                  detail: "6,500 kg · 45 m³",
                },
              ]}
            />
          )}
        </Field>
        <label className="flex w-fit items-center gap-3">
          <Checkbox defaultChecked /> Notify the driver
        </label>
      </div>
    );
  },
};

export const Invalid: Story = {
  render: () => (
    <div className="max-w-sm">
      <Field label="Email" error="Enter your email address.">
        {(props) => <Input {...props} />}
      </Field>
    </div>
  ),
};

export const Disabled: Story = {
  render: () => (
    <div className="max-w-sm">
      <Field label="Name">
        {(props) => <Input {...props} disabled value="Paul" readOnly />}
      </Field>
    </div>
  ),
};
