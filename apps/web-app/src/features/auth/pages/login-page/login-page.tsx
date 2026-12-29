import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { ApiError } from "@/shared/api/api-client/api-client";
import { Button } from "@/shared/ui/button/button";
import { Card } from "@/shared/ui/card";
import { Field, Input } from "@/shared/ui/field/field";
import { Logo } from "@/shared/ui/logo";

import { useLogin } from "../../api/use-login";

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

  return (
    <main className="grid min-h-screen place-items-center p-4">
      <Card className="w-full max-w-sm">
        <Logo className="mb-5 size-10" />
        <h1 className="text-xl font-medium tracking-tight">Sign in</h1>
        <p className="mb-5 text-muted-foreground">
          Logistics Decision Intelligence
        </p>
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
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </Card>
    </main>
  );
}

function explain(error: Error): string {
  return error instanceof ApiError && error.status === 401
    ? "The email or password is wrong."
    : `You could not be signed in. ${error.message}`;
}
