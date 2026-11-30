"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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

interface AuthCardFormProps {
  mode: "login" | "register";
}

export function AuthCardForm({ mode }: AuthCardFormProps) {
  const isRegister = mode === "register";
  const router = useRouter();
  const { user, isLoading: isAuthLoading, login, register } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isAuthLoading && user) {
      router.replace("/chat");
    }
  }, [isAuthLoading, user, router]);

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
      router.replace("/chat");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to reach authentication server. Ensure backend is running.");
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="w-full max-w-md rounded-[4px] border-border studio-surface shadow-[0_0_32px_rgba(139,92,246,0.08)]">
      <CardHeader className="space-y-3 border-b border-border pb-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[4px] border border-[#8b5cf6]/40 bg-[#8b5cf6]/15">
              <Sparkles className="size-3.5 text-[#a78bfa]" />
            </div>
            <span className="text-sm font-semibold text-foreground">{APP_NAME}</span>
          </div>
          <Badge
            variant="outline"
            className="h-5 rounded-[2px] border-[#8b5cf6]/40 bg-[#8b5cf6]/10 px-1.5 text-[10px] text-[#a78bfa]"
          >
            Local Studio
          </Badge>
        </div>

        <div>
          <CardTitle className="text-xl font-semibold tracking-tight">
            {isRegister ? "Create your studio account" : "Welcome back"}
          </CardTitle>
          <CardDescription className="mt-1 text-xs text-muted-foreground">
            {isRegister
              ? "Save brainstorming sessions, refined ideas, and mind maps locally."
              : "Sign in to access your saved brainstorming sessions."}
          </CardDescription>
        </div>
      </CardHeader>

      <form onSubmit={handleSubmit} noValidate>
        <CardContent className="space-y-4 pt-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[4px] border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300"
            >
              <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {isRegister && (
            <div className="space-y-1.5">
              <label htmlFor="name" className="text-xs font-medium text-zinc-300">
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
                className="h-9 rounded-[4px] border-border bg-[#09090b] text-xs glow-violet"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="email" className="text-xs font-medium text-zinc-300">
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
              className="h-9 rounded-[4px] border-border bg-[#09090b] text-xs glow-violet"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="text-xs font-medium text-zinc-300">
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
              className="h-9 rounded-[4px] border-border bg-[#09090b] text-xs glow-violet"
            />
          </div>

          <Button
            type="submit"
            disabled={isSubmitting || isAuthLoading}
            className="w-full rounded-[4px] bg-[#8b5cf6] text-xs font-medium text-white shadow-[0_0_16px_rgba(139,92,246,0.28)] transition-all hover:bg-[#7c3aed]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                {isRegister ? "Creating account..." : "Signing in..."}
              </>
            ) : isRegister ? (
              "Create Account"
            ) : (
              "Sign In"
            )}
          </Button>
        </CardContent>
      </form>

      <CardFooter className="flex w-full items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
        <span>{isRegister ? "Already have an account?" : "Need an account?"}</span>
        <Link
          href={isRegister ? "/login" : "/register"}
          className="font-medium text-[#a78bfa] hover:underline"
        >
          {isRegister ? "Sign in" : "Create account"}
        </Link>
      </CardFooter>
    </Card>
  );
}
