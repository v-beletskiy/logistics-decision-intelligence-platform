import type { Meta, StoryObj } from "@storybook/react-vite";

import { Button } from "@/shared/ui/button/button";

const meta = { title: "Foundations" } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const surfaces = [
  ["background", "bg-background"],
  ["card", "bg-card"],
  ["muted", "bg-muted"],
  ["secondary", "bg-secondary"],
  ["accent", "bg-accent"],
  ["border", "bg-border"],
  ["input", "bg-input"],
] as const;

const roles = [
  ["foreground", "bg-foreground", "bg-foreground/10 text-foreground"],
  ["primary", "bg-primary", "text-primary"],
  ["success", "bg-success", "bg-success/20 text-success-foreground"],
  ["warning", "bg-warning", "bg-warning/20 text-warning-foreground"],
  ["destructive", "bg-destructive", "bg-destructive/10 text-destructive"],
  ["ai", "bg-ai", "bg-ai/10 text-ai"],
] as const;

export const Colours: Story = {
  render: () => (
    <div className="grid grid-cols-6 gap-4">
      {surfaces.map(([name, background]) => (
        <div key={name}>
          <div className={`h-14 rounded-lg border ${background}`} />
          {name}
        </div>
      ))}
      {roles.map(([name, background, tint]) => (
        <div key={name}>
          <div className={`mb-2 h-14 rounded-lg ${background}`} />
          <span className={`rounded-full px-2.5 py-0.5 text-xs ${tint}`}>
            {name}
          </span>
        </div>
      ))}
    </div>
  ),
};

export const Typography: Story = {
  render: () => (
    <div className="space-y-4">
      <p className="text-2xl font-medium tracking-tight">Page title, 24px</p>
      <p className="text-xl font-medium tracking-tight">Key figure, 20px</p>
      <p className="font-medium">Row title, 13px medium</p>
      <p>Body text, 13px</p>
      <p className="text-xs text-muted-foreground">Supporting text, 12px</p>
      <p className="font-mono text-xs text-muted-foreground uppercase">
        Section label, 12px mono
      </p>
    </div>
  ),
};

export const RadiusAndShadow: Story = {
  render: () => (
    <div className="grid grid-cols-4 gap-6">
      <div className="rounded-xl border bg-card p-6">Card: xl, no shadow</div>
      <div className="rounded-full bg-card p-6 shadow-sm">
        Map marker: full, sm
      </div>
      <div className="rounded-lg bg-card p-6 shadow-md">Popup: lg, md</div>
      <div className="rounded-xl bg-card p-6 shadow-lg">Dialog: xl, lg</div>
    </div>
  ),
};

/** Shows the tokens working together. */
export const Composition: Story = {
  render: () => (
    <section className="max-w-3xl rounded-xl border bg-card p-6">
      <p className="font-mono text-xs text-muted-foreground uppercase">
        Needs you · 2
      </p>
      <h2 className="mb-4 text-xl font-medium tracking-tight">
        Route proposals
      </h2>
      {(
        [
          ["Paris → Lille", "4 stops", "Expires soon", "warning"],
          ["Paris → Reims", "6 stops", "Ready to review", "success"],
        ] as const
      ).map(([route, stops, status, tone]) => (
        <div
          key={route}
          className="flex items-center justify-between border-t py-2.5"
        >
          <div>
            <p className="font-medium">{route}</p>
            <p className="text-xs text-muted-foreground">{stops}</p>
          </div>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs ${
              tone === "warning"
                ? "border-warning/60 bg-warning/20 text-warning-foreground"
                : "border-success/60 bg-success/20 text-success-foreground"
            }`}
          >
            {status}
          </span>
        </div>
      ))}
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="secondary">Reject</Button>
        <Button>Accept proposal</Button>
      </div>
    </section>
  ),
};
