import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ApiError } from "@/shared/api/api-client/api-client";
import { hasDemoExpired } from "@/shared/auth/session";
import { Button } from "@/shared/ui/button/button";
import { Card } from "@/shared/ui/card";
import { Field, Input } from "@/shared/ui/field/field";
import { Logo } from "@/shared/ui/logo";

import { useLogin } from "../../api/use-login";
import { useStartDemo } from "../../api/use-start-demo";

const loginSchema = z.object({
  email: z.email("Enter your email address."),
  password: z.string().min(1, "Enter your password."),
});

export function LoginPage() {
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors } = formState;
  const { mutate, isPending, error } = useLogin();
  // Core Platform must allow demo tenants too.
  const isDemoAvailable = import.meta.env.VITE_DEMO_ENABLED === "true";

  return (
    <main className="grid min-h-screen place-items-center p-4">
      <Card className="w-full max-w-sm">
        <Logo className="mb-5 size-10" />
        <h1 className="text-xl font-medium tracking-tight">Sign in</h1>
        <p className="mb-5 text-muted-foreground">
          Logistics Decision Intelligence
        </p>
        {isDemoAvailable && <DemoAccess />}
        <form
          noValidate
          onSubmit={(event) =>
            void handleSubmit((credentials) => mutate(credentials))(event)
          }
          className="space-y-4"
        >
          <Field label="Email" error={errors.email?.message}>
            {(props) => (
              <Input
                type="email"
                autoComplete="username"
                {...props}
                {...register("email")}
              />
            )}
          </Field>
          <Field label="Password" error={errors.password?.message}>
            {(props) => (
              <Input
                type="password"
                autoComplete="current-password"
                {...props}
                {...register("password")}
              />
            )}
          </Field>
          {error && (
            <p role="alert" className="text-destructive">
              {explain(error)}
            </p>
          )}
          <Button
            type="submit"
            variant={isDemoAvailable ? "secondary" : "primary"}
            className="w-full"
            disabled={isPending}
          >
            {isPending ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </Card>
    </main>
  );
}

function DemoAccess() {
  const { mutate, isPending, isSuccess, error } = useStartDemo();
  const isStarting = isPending || isSuccess;

  return (
    <>
      {hasDemoExpired() && !isStarting && (
        <p role="status" className="mb-4">
          Your demo has ended. You can start a new one.
        </p>
      )}
      <Button
        className="w-full"
        disabled={isStarting}
        onClick={() => mutate()}
      >
        {isStarting ? "Preparing your demo…" : "Try the demo"}
      </Button>
      {error ? (
        <p role="alert" className="mt-2 text-destructive">
          The demo could not be started. {error.message}
        </p>
      ) : (
        <p className="mt-2 text-center text-xs text-muted-foreground">
          No sign-up. You get your own sample company.
        </p>
      )}
      <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
        <span aria-hidden className="h-px flex-1 bg-border" />
        or sign in
        <span aria-hidden className="h-px flex-1 bg-border" />
      </div>
    </>
  );
}

function explain(error: Error): string {
  return error instanceof ApiError && error.status === 401
    ? "The email or password is wrong."
    : `You could not be signed in. ${error.message}`;
}
