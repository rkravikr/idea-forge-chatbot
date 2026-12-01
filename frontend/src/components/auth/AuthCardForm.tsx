"use client";

import { useEffect, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { Link, useRouter, useSearchParams } from "@/lib/router";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Cpu,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Layers,
  Loader2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { SpurMark } from "@/components/brand/SpurMark";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import {
  ApiError,
  getLocalOpenRouterKey,
  saveOpenRouterKey,
  setLocalOpenRouterKey,
} from "@/lib/api";
import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface AuthCardFormProps {
  mode: "login" | "register";
}

const SHOWCASE_SLIDES = [
  {
    eyebrow: "01 · Capture Raw Sparks",
    headline: "Capturing Sparks,",
    accent: "Igniting Clarity.",
    caption:
      `Dump unstructured hunches in calm silence while ${APP_NAME} weaves them into clear conceptual threads.`,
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
  const [openrouterKey, setOpenrouterKey] = useState(() => getLocalOpenRouterKey());
  const [showApiKey, setShowApiKey] = useState(false);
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
    const trimmedApiKey = openrouterKey.trim();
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
    if (
      isRegister &&
      trimmedApiKey &&
      (trimmedApiKey.length < 12 || !trimmedApiKey.startsWith("sk-"))
    ) {
      setError(
        "OpenRouter API key should start with sk-or-... (or leave blank to add later in Settings)."
      );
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
        if (trimmedApiKey) {
          setLocalOpenRouterKey(trimmedApiKey);
          if (isTauri()) {
            try {
              await saveOpenRouterKey(trimmedApiKey);
            } catch {
              // Local storage backup still sends key for current device
            }
          }
        }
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
      {/* Left Visual Showcase Panel (Spur Midnight Aurora Constellation) */}
      <div className="p-3 lg:col-span-5">
        <div className="relative flex min-h-[260px] h-full flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#090912] p-6 text-[#f4f5fa] sm:p-7 lg:min-h-[560px]">
          {/* Midnight Violet & Cyan Aurora Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(95% 70% at 25% 15%, rgba(255, 255, 255, 0.06) 0%, rgba(165, 180, 252, 0.05) 45%, transparent 75%)",
            }}
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 420 520"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
          >
            <defs>
              <linearGradient id="aurora-wave-a" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#09090b" stopOpacity="0.02" />
              </linearGradient>
              <linearGradient id="aurora-wave-b" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#a5b4fc" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#09090b" stopOpacity="0.35" />
              </linearGradient>
            </defs>
            <path
              d="M-20 315 C 95 235, 195 340, 315 265 C 365 234, 405 250, 450 285 L 450 540 L -20 540 Z"
              fill="url(#aurora-wave-a)"
            />
            <path
              d="M-20 385 C 110 330, 220 425, 345 350 C 390 322, 420 340, 450 362 L 450 540 L -20 540 Z"
              fill="url(#aurora-wave-b)"
            />
            {/* Minimal Knowledge Constellation Nodes */}
            <g stroke="#a1a1aa" strokeOpacity="0.28" strokeWidth="1">
              <line x1="92" y1="168" x2="210" y2="128" />
              <line x1="210" y1="128" x2="314" y2="188" />
              <line x1="210" y1="128" x2="184" y2="232" />
            </g>
            <circle cx="92" cy="168" r="3" fill="#f4f4f6" fillOpacity="0.55" />
            <circle cx="210" cy="128" r="4.5" fill="#f4f4f6" fillOpacity="0.9" />
            <circle cx="314" cy="188" r="3" fill="#a5b4fc" fillOpacity="0.65" />
            <circle cx="184" cy="232" r="2.5" fill="#a1a1aa" fillOpacity="0.6" />
          </svg>

          {/* Top Bar inside Showcase */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <Link href="/" className="group flex items-center gap-2">
              <SpurMark
                variant="badge"
                size="sm"
                className="transition-transform duration-200 group-hover:scale-105"
              />
              <span className="font-display text-lg font-bold tracking-tight text-[#f4f5fa]">
                {APP_NAME}
              </span>
            </Link>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-[#f4f5fa]/90 backdrop-blur-md transition-colors hover:bg-white/18"
            >
              <ArrowLeft className="size-3" />
              <span>Back to website</span>
            </Link>
          </div>

          {/* Bottom Statement + Interactive Slide Indicators */}
          <div className="relative z-10 mt-10 space-y-5">
            <div className="space-y-2.5">
              <span className="inline-block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#a1a1aa]">
                {slide.eyebrow}
              </span>
              <h2 className="font-display text-3xl font-bold leading-[1.08] tracking-tight text-[#f4f4f6] sm:text-[2.1rem]">
                {slide.headline}
                <br />
                <span className="bg-gradient-to-r from-[#f4f4f6] to-[#a1a1aa] bg-clip-text text-transparent">
                  {slide.accent}
                </span>
              </h2>
              <p className="max-w-xs text-xs leading-relaxed text-[#f4f4f6]/70 sm:text-[13px]">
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
                        ? "w-8 bg-[#f4f4f6]"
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
            <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
              {isRegister ? "Create your workspace" : `Welcome back to ${APP_NAME}`}
            </h1>

            <p className="text-sm text-muted-foreground">
              {isRegister ? (
                <>
                  Already have an account?{" "}
                  <Link
                    href={`/login${switchSuffix}`}
                    className="font-medium text-foreground underline underline-offset-4 hover:opacity-80"
                  >
                    Sign in
                  </Link>
                </>
              ) : (
                <>
                  New to {APP_NAME}?{" "}
                  <Link
                    href={`/register${switchSuffix}`}
                    className="font-medium text-foreground underline underline-offset-4 hover:opacity-80"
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
                  className="h-11 rounded-xl border-border bg-secondary/45 px-3.5 text-sm focus-visible:border-foreground/30 focus-visible:bg-background"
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
                className="h-11 rounded-xl border-border bg-secondary/45 px-3.5 text-sm focus-visible:border-foreground/30 focus-visible:bg-background"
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
                  className="h-11 rounded-xl border-border bg-secondary/45 pr-10 pl-3.5 text-sm focus-visible:border-foreground/30 focus-visible:bg-background"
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

            {isRegister && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="openrouterKey"
                    className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground font-mono"
                  >
                    <KeyRound className="size-3.5 text-[var(--editorial-accent)]" />
                    <span>OpenRouter API Key</span>
                  </label>
                  <a
                    href="https://openrouter.ai/keys"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
                  >
                    <span>Get free key</span>
                    <ExternalLink className="size-3" />
                  </a>
                </div>

                <div className="relative">
                  <Input
                    id="openrouterKey"
                    name="openrouterKey"
                    type={showApiKey ? "text" : "password"}
                    autoComplete="off"
                    spellCheck={false}
                    value={openrouterKey}
                    onChange={(e) => setOpenrouterKey(e.target.value)}
                    placeholder="sk-or-v1-... (free OpenRouter key)"
                    disabled={isSubmitting}
                    className="h-11 rounded-xl border-border bg-secondary/45 pr-10 pl-3.5 font-mono text-xs focus-visible:border-foreground/30 focus-visible:bg-background"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey((prev) => !prev)}
                    aria-label={showApiKey ? "Hide API key" : "Show API key"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showApiKey ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>

                <div className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/8 px-3 py-2 text-[11px] leading-relaxed text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <p>
                    <strong className="font-mono uppercase tracking-wider">
                      Privacy:
                    </strong>{" "}
                    Your API key stays secret and is stored{" "}
                    <strong>only on your computer</strong> — never saved in any
                    account database. Note: third-party free OpenRouter providers
                    may log prompts under their own upstream terms.
                  </p>
                </div>
              </div>
            )}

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
