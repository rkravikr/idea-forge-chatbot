"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Cpu,
  Eye,
  EyeOff,
  Layers,
  Loader2,
  Sparkles,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { ApiError } from "@/lib/api";
import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface AuthCardFormProps {
  mode: "login" | "register";
}

const SHOWCASE_SLIDES = [
  {
    eyebrow: "01 · Capture Raw Sparks",
    headline: "Capturing Sparks,",
    accent: "Forging Clarity.",
    caption:
      "Dump unstructured hunches in calm silence while IdeaForge weaves them into clear conceptual threads.",
  },
  {
    eyebrow: "02 · Deliberate Lenses",
    headline: "Pressure-Test Every",
    accent: "Assumption.",
    caption:
      "Switch smoothly between SCAMPER, Six Thinking Hats, and Idea Shower without leaving your flow.",
  },
  {
    eyebrow: "03 · Spatial Memory",
    headline: "Turn Conversations Into",
    accent: "Knowledge Trees.",
    caption:
      "Distill chat insights straight onto an interactive Idea Board and explore branches in a live Mind Map.",
  },
] as const;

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
  const [showPassword, setShowPassword] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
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
  const switchSuffix = switchQuery.toString()
    ? `?${switchQuery.toString()}`
    : "";

  useEffect(() => {
    if (!isAuthLoading && user) {
      router.replace(destinationUrl);
    }
  }, [isAuthLoading, user, router, destinationUrl]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % SHOWCASE_SLIDES.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, []);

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

  const slide = SHOWCASE_SLIDES[activeSlide];

  return (
    <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--composer-shadow)] lg:grid-cols-12">
      {/* Left Visual Showcase Panel (IdeaForge Atmospheric Sculptural Canvas) */}
      <div className="p-3 lg:col-span-5">
        <div className="relative flex min-h-[260px] h-full flex-col justify-between overflow-hidden rounded-2xl border border-black/10 bg-[#171513] p-6 text-[#f4f1ea] dark:border-white/[0.08] dark:bg-[#100f0e] sm:p-7 lg:min-h-[560px]">
          {/* Sculptural Layered Horizon & Warm Copper-Amber Atmosphere */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(95% 70% at 25% 15%, rgba(217, 138, 99, 0.28) 0%, rgba(140, 74, 43, 0.14) 42%, transparent 74%), radial-gradient(80% 60% at 80% 90%, rgba(217, 138, 99, 0.16) 0%, transparent 65%)",
            }}
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 420 520"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
          >
            <defs>
              <linearGradient id="dune-a" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#d98a63" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#171513" stopOpacity="0.05" />
              </linearGradient>
              <linearGradient id="dune-b" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f4f1ea" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#171513" stopOpacity="0.4" />
              </linearGradient>
            </defs>
            <path
              d="M-20 315 C 95 235, 195 340, 315 265 C 365 234, 405 250, 450 285 L 450 540 L -20 540 Z"
              fill="url(#dune-a)"
            />
            <path
              d="M-20 385 C 110 330, 220 425, 345 350 C 390 322, 420 340, 450 362 L 450 540 L -20 540 Z"
              fill="url(#dune-b)"
            />
            {/* Minimal Knowledge Constellation Nodes */}
            <g stroke="#d98a63" strokeOpacity="0.35" strokeWidth="1">
              <line x1="92" y1="168" x2="210" y2="128" />
              <line x1="210" y1="128" x2="314" y2="188" />
              <line x1="210" y1="128" x2="184" y2="232" />
            </g>
            <circle cx="92" cy="168" r="3" fill="#f4f1ea" fillOpacity="0.55" />
            <circle cx="210" cy="128" r="4.5" fill="#d98a63" fillOpacity="0.85" />
            <circle cx="314" cy="188" r="3" fill="#f4f1ea" fillOpacity="0.45" />
            <circle cx="184" cy="232" r="2.5" fill="#d98a63" fillOpacity="0.55" />
          </svg>

          {/* Top Bar inside Showcase */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <Link href="/" className="group flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg border border-white/15 bg-white/5 backdrop-blur-sm">
                <span className="size-2 rotate-45 rounded-[2px] bg-[#d98a63]" />
              </span>
              <span className="font-serif text-lg font-medium tracking-tight text-[#f4f1ea]">
                {APP_NAME}
              </span>
            </Link>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-[#f4f1ea]/90 backdrop-blur-md transition-colors hover:bg-white/18"
            >
              <ArrowLeft className="size-3" />
              <span>Back to website</span>
            </Link>
          </div>

          {/* Bottom Editorial Statement + Interactive Slide Indicators */}
          <div className="relative z-10 mt-10 space-y-5">
            <div className="space-y-2.5">
              <span className="inline-block font-mono text-[10px] uppercase tracking-[0.16em] text-[#d98a63]">
                {slide.eyebrow}
              </span>
              <h2 className="font-serif text-3xl font-medium leading-[1.1] tracking-tight text-[#f4f1ea] sm:text-[2.1rem]">
                {slide.headline}
                <br />
                <span className="italic font-normal text-[#e5a583]">
                  {slide.accent}
                </span>
              </h2>
              <p className="max-w-xs text-xs leading-relaxed text-[#f4f1ea]/70 sm:text-[13px]">
                {slide.caption}
              </p>
            </div>

            <div
              className="flex items-center gap-2"
              role="tablist"
              aria-label="Platform highlights"
            >
              {SHOWCASE_SLIDES.map((item, idx) => {
                const selected = idx === activeSlide;
                return (
                  <button
                    key={item.eyebrow}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-label={item.eyebrow}
                    onClick={() => setActiveSlide(idx)}
                    className={cn(
                      "h-1.5 rounded-full transition-all duration-300",
                      selected
                        ? "w-8 bg-[#f4f1ea]"
                        : "w-3.5 bg-white/25 hover:bg-white/45"
                    )}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Right Authentication Form Panel */}
      <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-7 lg:p-12">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex rounded-full border border-border bg-secondary/70 p-0.5 text-xs">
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

          <ThemeToggle variant="pill" />
        </div>

        <div className="my-auto py-7">
          <div className="space-y-2">
            <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground sm:text-4xl">
              {isRegister ? (
                <>
                  Create your{" "}
                  <span className="italic font-normal text-[var(--editorial-accent)]">
                    canvas
                  </span>
                </>
              ) : (
                <>
                  Welcome back to{" "}
                  <span className="italic font-normal text-[var(--editorial-accent)]">
                    {APP_NAME}
                  </span>
                </>
              )}
            </h1>

            <p className="text-sm text-muted-foreground">
              {isRegister ? (
                <>
                  Already have an account?{" "}
                  <Link
                    href={`/login${switchSuffix}`}
                    className="font-medium text-[var(--editorial-accent)] underline-offset-4 hover:underline"
                  >
                    Sign in
                  </Link>
                </>
              ) : (
                <>
                  New to {APP_NAME}?{" "}
                  <Link
                    href={`/register${switchSuffix}`}
                    className="font-medium text-[var(--editorial-accent)] underline-offset-4 hover:underline"
                  >
                    Create an account
                  </Link>
                </>
              )}
            </p>
          </div>

          {pendingPrompt && (
            <div className="mt-5 flex items-center gap-2 rounded-xl border border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] px-3.5 py-2.5 text-xs text-foreground">
              <Sparkles className="size-3.5 shrink-0 text-[var(--editorial-accent)]" />
              <span className="line-clamp-1">
                Concept queued: “{pendingPrompt}”
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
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
                  className="text-xs font-medium uppercase tracking-wider text-muted-foreground font-mono"
                >
                  Full Name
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
                  className="h-11 rounded-xl border-border bg-secondary/45 px-3.5 text-sm glow-violet focus-visible:bg-background"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="text-xs font-medium uppercase tracking-wider text-muted-foreground font-mono"
              >
                Email Address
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
                className="h-11 rounded-xl border-border bg-secondary/45 px-3.5 text-sm glow-violet focus-visible:bg-background"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="text-xs font-medium uppercase tracking-wider text-muted-foreground font-mono"
              >
                Password
              </label>
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isRegister ? "At least 8 characters" : "Enter your password"}
                  disabled={isSubmitting}
                  className="h-11 rounded-xl border-border bg-secondary/45 pr-10 pl-3.5 text-sm glow-violet focus-visible:bg-background"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting || isAuthLoading}
              className="mt-2 h-11 w-full rounded-full bg-primary text-sm font-medium text-primary-foreground shadow-sm transition-all hover:opacity-90"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  {isRegister ? "Creating workspace..." : "Signing in..."}
                </>
              ) : (
                <>
                  <span>
                    {isRegister ? "Create Workspace" : "Enter Studio"}
                  </span>
                  <ArrowRight className="ml-2 size-4" />
                </>
              )}
            </Button>
          </form>
        </div>

        {/* Bottom Studio Pillars Divider (Platform-Authentic Mirror of Split Reference) */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center gap-3 text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            <span>Included in your studio</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div className="flex items-center gap-2.5 rounded-xl border border-border bg-secondary/45 px-3.5 py-2.5 text-xs text-foreground/85">
              <Cpu className="size-4 shrink-0 text-[var(--editorial-accent)]" />
              <div>
                <div className="font-medium">Free OpenRouter</div>
                <div className="text-[11px] text-muted-foreground">
                  $0 verified reasoning models
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 rounded-xl border border-border bg-secondary/45 px-3.5 py-2.5 text-xs text-foreground/85">
              <Layers className="size-4 shrink-0 text-[var(--editorial-accent)]" />
              <div>
                <div className="font-medium">Lenses & Mind Map</div>
                <div className="text-[11px] text-muted-foreground">
                  SCAMPER, Six Hats & Boards
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
