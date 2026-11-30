"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { ApiError } from "@/lib/api";
import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface AuthCardFormProps {
  mode: "login" | "register";
}

export function AuthCardForm({ mode }: AuthCardFormProps) {
  const isRegister = mode === "register";
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading: isAuthLoading, login, register } = useAuth();

  const initialEmail = searchParams.get("email") ?? "";
  const pendingPrompt = searchParams.get("prompt");
  const pendingMode = searchParams.get("mode");

  const [name, setName] = useState("");
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const postAuthQuery = new URLSearchParams();
  if (pendingPrompt) postAuthQuery.set("prompt", pendingPrompt);
  if (pendingMode) postAuthQuery.set("mode", pendingMode);
  const destinationUrl = postAuthQuery.toString()
    ? `/chat?${postAuthQuery.toString()}`
    : "/chat";

  const switchQuery = new URLSearchParams();
  if (email.trim()) switchQuery.set("email", email.trim());
  if (pendingPrompt) switchQuery.set("prompt", pendingPrompt);
  if (pendingMode) switchQuery.set("mode", pendingMode);
  const switchSuffix = switchQuery.toString() ? `?${switchQuery.toString()}` : "";

  useEffect(() => {
    if (!isAuthLoading && user) {
      router.replace(destinationUrl);
    }
  }, [isAuthLoading, user, router, destinationUrl]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (isRegister && !name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (isRegister && password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (!isRegister && !password) {
      setError("Please enter your password.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (isRegister) {
        await register({ name: name.trim(), email: trimmedEmail, password });
      } else {
        await login({ email: trimmedEmail, password });
      }
      router.replace(destinationUrl);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(
          "Unable to reach authentication server. Ensure backend is running."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="w-full max-w-md rounded-2xl border-border bg-card shadow-[var(--composer-shadow)]">
      <CardHeader className="space-y-4 border-b border-border/75 pb-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg border border-border bg-[var(--editorial-accent-soft)]">
              <Sparkles className="size-4 text-[var(--editorial-accent)]" />
            </span>
            <span className="font-serif text-lg font-medium tracking-tight text-foreground">
              {APP_NAME}
            </span>
          </div>

          <div className="inline-flex rounded-full border border-border bg-secondary/75 p-0.5 text-xs">
            <Link
              href={`/login${switchSuffix}`}
              className={cn(
                "rounded-full px-3.5 py-1 font-medium transition-colors",
                !isRegister
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Sign In
            </Link>
            <Link
              href={`/register${switchSuffix}`}
              className={cn(
                "rounded-full px-3.5 py-1 font-medium transition-colors",
                isRegister
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Register
            </Link>
          </div>
        </div>

        <div>
          <CardTitle className="font-serif text-3xl font-medium tracking-tight text-foreground">
            {isRegister ? (
              <>
                Begin with clean slate{" "}
                <span className="italic font-normal text-[var(--editorial-accent)]">
                  clarity.
                </span>
              </>
            ) : (
              <>
                Welcome back to your{" "}
                <span className="italic font-normal text-[var(--editorial-accent)]">
                  canvas.
                </span>
              </>
            )}
          </CardTitle>
          <CardDescription className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {pendingPrompt
              ? "Authenticate to immediately open your concept inside the studio."
              : isRegister
                ? "Create your free workspace to save brainstorms, ideas, and mind maps."
                : "Sign in to pick up your saved brainstorming sessions."}
          </CardDescription>
        </div>
      </CardHeader>

      <form onSubmit={handleSubmit} noValidate>
        <CardContent className="space-y-4 pt-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-300"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-500 dark:text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {isRegister && (
            <div className="space-y-1.5">
              <label
                htmlFor="name"
                className="text-sm font-medium text-foreground/90"
              >
                Name
              </label>
              <Input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ada Lovelace"
                disabled={isSubmitting}
                className="h-11 rounded-xl border-border bg-background text-sm glow-violet"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="text-sm font-medium text-foreground/90"
            >
              Email
            </label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              disabled={isSubmitting}
              className="h-11 rounded-xl border-border bg-background text-sm glow-violet"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="password"
              className="text-sm font-medium text-foreground/90"
            >
              Password
            </label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete={isRegister ? "new-password" : "current-password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isRegister ? "At least 8 characters" : "••••••••"}
              disabled={isSubmitting}
              className="h-11 rounded-xl border-border bg-background text-sm glow-violet"
            />
          </div>

          <Button
            type="submit"
            disabled={isSubmitting || isAuthLoading}
            className="h-11 w-full rounded-full bg-primary text-sm font-medium text-primary-foreground shadow-sm transition-all hover:opacity-90"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-1.5 size-4 animate-spin" />
                {isRegister ? "Creating account..." : "Signing in..."}
              </>
            ) : (
              <>
                <span>{isRegister ? "Create Workspace" : "Sign In"}</span>
                <ArrowRight className="ml-1.5 size-4" />
              </>
            )}
          </Button>
        </CardContent>
      </form>

      <CardFooter className="flex w-full items-center justify-between border-t border-border/75 pt-4 text-xs text-muted-foreground sm:text-sm">
        <span>
          {isRegister ? "Already have an account?" : "Need a workspace?"}
        </span>
        <Link
          href={isRegister ? `/login${switchSuffix}` : `/register${switchSuffix}`}
          className="font-medium text-[var(--editorial-accent)] underline-offset-4 hover:underline"
        >
          {isRegister ? "Sign in" : "Create account"}
        </Link>
      </CardFooter>
    </Card>
  );
}
