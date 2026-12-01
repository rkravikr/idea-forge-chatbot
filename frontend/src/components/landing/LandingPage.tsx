"use client";

import { useState } from "react";
import { Link, useRouter } from "@/lib/router";
import {
  ArrowRight,
  Check,
  Compass,
  Download,
  GitBranch,
  Layers,
  Network,
  Sparkles,
  Zap,
} from "lucide-react";
import { SpurMark } from "@/components/brand/SpurMark";
import { WorkspacePreviewWindow } from "@/components/landing/WorkspacePreviewWindow";
import { DesktopDownloadButton } from "@/components/layout/DesktopDownloadButton";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { APP_NAME, FRAMEWORK_ITEMS, TEMPLATE_PREVIEW_NAMES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { BrainstormMode } from "@/types";

const PLATFORM_SPECS = [
  {
    stat: "$0 / $0",
    label: "Strict Verified OpenRouter Free-Only Models",
    accentClass: "text-emerald-600 dark:text-emerald-400",
  },
  {
    stat: "4 Lenses",
    label: "Freeform, SCAMPER, Six Hats & Idea Shower",
    accentClass: "spur-gradient-text",
  },
  {
    stat: "7 Presets",
    label: "Guided Built-in Templates + Custom Builder",
    accentClass: "text-sky-600 dark:text-sky-400",
  },
  {
    stat: "3 Formats",
    label: "Sanitized Markdown, JSON & Vector PDF Export",
    accentClass: "spur-gradient-text",
  },
] as const;

const BENTO_LENS_TAGS = [
  {
    name: "SCAMPER (7 Steps)",
    detail: "Systematic S→R prompts (Substitute, Combine, Adapt, Modify, Eliminate, Reverse).",
  },
  {
    name: "Six Thinking Hats",
    detail: "Switch White (Facts), Red (Gut), Black (Risks), Yellow (Upside), Green (Lateral), Blue (Next).",
  },
  {
    name: "Idea Shower (Temp 1.0)",
    detail: "High-temperature lateral bursts tuned to break creative deadlocks quickly.",
  },
  {
    name: "7 Domain Templates",
    detail: "Product Ideas, Startup Wedges, Content Angles, Problem Solving, Marketing & Feature Brainstorms.",
  },
] as const;

export function LandingPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [heroPrompt, setHeroPrompt] = useState("");
  const [heroMode, setHeroMode] = useState<BrainstormMode>("scamper");
  const [selectedLensIdx, setSelectedLensIdx] = useState(0);
  const [inviteEmail, setInviteEmail] = useState("");

  function handleLaunchConcept() {
    const trimmed = heroPrompt.trim();
    const query = new URLSearchParams();
    if (trimmed) query.set("prompt", trimmed);
    if (heroMode !== "freeform") query.set("mode", heroMode);
    const suffix = query.toString() ? `?${query.toString()}` : "";

    if (user) {
      router.push(`/chat${suffix}`);
      return;
    }
    router.push(`/register${suffix}`);
  }

  function handleInviteSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedEmail = inviteEmail.trim();
    const query = new URLSearchParams();
    if (trimmedEmail) query.set("email", trimmedEmail);
    const suffix = query.toString() ? `?${query.toString()}` : "";

    if (user) {
      router.push("/chat");
      return;
    }
    router.push(`/register${suffix}`);
  }

  const emailQuery = inviteEmail.trim()
    ? `?email=${encodeURIComponent(inviteEmail.trim())}`
    : "";

  return (
    <div className="min-h-screen bg-background text-foreground studio-header-wash">
      {/* Top Sticky Glass Header */}
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="group flex items-center gap-2.5">
            <SpurMark
              variant="badge"
              size="md"
              className="transition-transform duration-200 group-hover:scale-105"
            />
            <span className="font-display text-xl font-bold tracking-tight text-foreground sm:text-[1.35rem]">
              {APP_NAME}
            </span>
            <span className="hidden rounded-md border border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--editorial-accent)] sm:inline-block">
              Studio
            </span>
          </Link>

          <nav
            aria-label="Landing sections"
            className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex"
          >
            <a href="#preview" className="transition-colors hover:text-foreground">
              Interactive Preview
            </a>
            <a href="#architecture" className="transition-colors hover:text-foreground">
              Frameworks
            </a>
            <a href="#pipeline" className="transition-colors hover:text-foreground">
              Mind Map
            </a>
            <a href="#access" className="transition-colors hover:text-foreground">
              Launch
            </a>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <DesktopDownloadButton variant="header" />
            <ThemeToggle variant="pill" />

            {!isLoading && user ? (
              <Button
                asChild
                size="sm"
                className="h-9 rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-90"
              >
                <Link href="/chat">
                  Open Studio
                  <ArrowRight className="ml-1.5 size-3.5" />
                </Link>
              </Button>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-2.5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground sm:text-sm"
                >
                  Sign In
                </Link>
                <Button
                  asChild
                  size="sm"
                  className="h-9 rounded-full bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-90 sm:px-5"
                >
                  <Link href="/register">
                    Start Free
                    <ArrowRight className="ml-1.5 size-3.5" />
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section + Embedded Live Workspace Preview */}
        <section className="relative overflow-hidden px-4 pt-14 pb-20 sm:px-6 sm:pt-20 sm:pb-24">
          <div className="relative z-10 mx-auto max-w-5xl text-center">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] px-4 py-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--editorial-accent)]">
              <Sparkles className="size-3.5" />
              <span>{APP_NAME} · Parallel Cognitive Workspace</span>
            </div>

            <h1 className="mt-7 font-display text-5xl font-bold leading-[1.04] tracking-[-0.035em] text-foreground sm:text-6xl md:text-[4.5rem]">
              Think in Parallel.
              <br />
              <span className="spur-gradient-text">Spark in Seconds.</span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Stop burying strong concepts in endless linear chat logs.{" "}
              {APP_NAME} pairs structured lenses like <strong>SCAMPER</strong>,{" "}
              <strong>Six Thinking Hats</strong>, and live{" "}
              <strong>Idea Extraction</strong> with interactive{" "}
              <strong>Spatial Mind Maps</strong>.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button
                type="button"
                size="lg"
                onClick={handleLaunchConcept}
                className="h-11 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-sm hover:opacity-90"
              >
                <span>{user ? "Launch Studio" : "Explore Live Canvas"}</span>
                <ArrowRight className="ml-2 size-4" />
              </Button>

              <DesktopDownloadButton variant="hero" />

              <Button
                asChild
                variant="outline"
                size="lg"
                className="h-11 rounded-full border-border bg-card/85 px-6 text-sm font-semibold text-foreground hover:border-[var(--editorial-accent-border)] hover:bg-secondary"
              >
                <a href="#architecture">Browse {FRAMEWORK_ITEMS.length} Lenses</a>
              </Button>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Check className="size-3.5 text-emerald-500" />
                Verified $0 OpenRouter Models
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="size-3.5 text-emerald-500" />
                Zero-Paywall Enforcement
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="size-3.5 text-emerald-500" />
                Local SQLite + Export Anywhere
              </span>
            </div>

            {/* Interactive Embedded Preview Window */}
            <WorkspacePreviewWindow
              prompt={heroPrompt}
              onPromptChange={setHeroPrompt}
              selectedMode={heroMode}
              onSelectMode={setHeroMode}
              onLaunch={handleLaunchConcept}
            />
          </div>
        </section>

        {/* Clean 4-Column Spec Metrics Strip */}
        <section className="border-y border-border/80 bg-[var(--surface-inset)]/70 px-4 py-12 sm:px-6">
          <div className="mx-auto grid max-w-5xl grid-cols-2 gap-8 md:grid-cols-4">
            {PLATFORM_SPECS.map((item) => (
              <div key={item.stat} className="text-center">
                <div
                  className={cn(
                    "font-display text-3xl font-bold tracking-tight sm:text-4xl",
                    item.accentClass
                  )}
                >
                  {item.stat}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Bento Cognitive Architecture Section */}
        <section id="architecture" className="px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-5xl">
            <div className="mx-auto max-w-2xl text-center">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--editorial-accent)]">
                Cognitive Architecture
              </p>
              <h2 className="mt-2.5 font-display text-3xl font-bold leading-tight tracking-[-0.025em] text-foreground sm:text-4xl lg:text-[2.65rem]">
                Structured thought beats endless open chat
              </h2>
              <p className="mt-3.5 text-base leading-relaxed text-muted-foreground">
                Linear chat windows mix signal with noise. {APP_NAME} enforces
                deliberate thinking modes that turn raw sparks into structured,
                traceable artifacts.
              </p>
            </div>

            <div className="mt-12 grid gap-6 lg:grid-cols-12">
              {/* Top-Left Bento Card: Frameworks */}
              <div className="rounded-2xl border border-border bg-card p-6 shadow-xs transition-colors hover:border-[var(--editorial-accent-border)] lg:col-span-7 sm:p-7">
                <div className="flex size-10 items-center justify-center rounded-xl border border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)]">
                  <Compass className="size-5 text-[var(--editorial-accent)]" />
                </div>

                <h3 className="mt-5 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                  Preset Battle-Tested Frameworks
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Skip blank-page prompt engineering. Switch structured prompt
                  layers mid-conversation across {TEMPLATE_PREVIEW_NAMES.length}{" "}
                  built-in presets or create your own custom templates.
                </p>

                <div className="mt-5 flex flex-wrap gap-2">
                  {BENTO_LENS_TAGS.map((lens, idx) => {
                    const active = idx === selectedLensIdx;
                    return (
                      <button
                        key={lens.name}
                        type="button"
                        onClick={() => setSelectedLensIdx(idx)}
                        className={cn(
                          "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                          active
                            ? "border-[var(--editorial-accent-border)] bg-primary text-primary-foreground shadow-xs"
                            : "border-border bg-secondary/75 text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {lens.name}
                      </button>
                    );
                  })}
                </div>

                <p className="mt-4 rounded-xl border border-border bg-[var(--surface-inset)] px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                  {BENTO_LENS_TAGS[selectedLensIdx].detail}
                </p>
              </div>

              {/* Top-Right Bento Card: Multi-Surface Pipeline */}
              <div
                id="pipeline"
                className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-xs transition-colors hover:border-[var(--editorial-accent-border)] lg:col-span-5 sm:p-7"
              >
                <div>
                  <div className="flex size-10 items-center justify-center rounded-xl border border-sky-500/35 bg-sky-500/12">
                    <Network className="size-5 text-sky-500 dark:text-sky-400" />
                  </div>
                  <h3 className="mt-5 font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                    Multi-Surface Output
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Transform conversations seamlessly into React Flow node
                    trees, Kanban priority boards, or vector PDF reports.
                  </p>
                </div>

                <div className="mt-6 space-y-3">
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-[var(--surface-inset)] px-3.5 py-3 font-mono text-[11px]">
                    <span className="text-[var(--editorial-accent)]">LIVE CHAT</span>
                    <span className="text-muted-foreground">→</span>
                    <span className="text-sky-500 dark:text-sky-400">MIND MAP</span>
                    <span className="text-muted-foreground">→</span>
                    <span className="text-emerald-600 dark:text-emerald-400">
                      ACTION PLAN
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-border bg-[var(--surface-inset)] px-3.5 py-2.5 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-2 font-medium text-foreground">
                      <Download className="size-3.5 text-[var(--editorial-accent)]" />
                      Export Artifacts
                    </span>
                    <span className="font-mono text-[11px]">
                      .md · .json · .pdf
                    </span>
                  </div>
                </div>
              </div>

              {/* Bottom Full-Width Bento Card: Real-Time Extraction & Lineage */}
              <div className="rounded-2xl border border-border bg-card p-6 shadow-xs transition-colors hover:border-[var(--editorial-accent-border)] lg:col-span-12 sm:p-8">
                <div className="grid items-center gap-8 lg:grid-cols-12">
                  <div className="space-y-4 lg:col-span-6">
                    <div className="flex size-10 items-center justify-center rounded-xl border border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)]">
                      <Layers className="size-5 text-[var(--editorial-accent)]" />
                    </div>
                    <h3 className="font-display text-2xl font-bold tracking-tight text-foreground">
                      Real-Time Extraction & Refinement Lineage
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                      Extract discrete ideas automatically or on demand without
                      losing conversation context. Run <strong>Expand</strong>,{" "}
                      <strong>Challenge</strong>, <strong>Combine</strong>, or{" "}
                      <strong>Reframe</strong> to branch non-destructive child
                      cards tied directly to their parent ideas.
                    </p>
                    <ul className="space-y-2 text-xs text-muted-foreground sm:text-sm">
                      <li className="flex items-center gap-2">
                        <Check className="size-4 text-emerald-500" />
                        Automatic duplicate detection & priority scoring (1–5)
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="size-4 text-emerald-500" />
                        Parent-child lineage rendered live inside Mind Map
                      </li>
                    </ul>
                  </div>

                  <div className="rounded-xl border border-border bg-[var(--surface-inset)] p-4 lg:col-span-6 sm:p-5">
                    <div className="flex items-center justify-between border-b border-border/80 pb-2.5 font-mono text-[11px]">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <span className="size-2 rounded-full bg-emerald-500" />
                        Live Synthesis Feed
                      </span>
                      <span className="text-muted-foreground">2 Cards Synced</span>
                    </div>

                    <div className="mt-3.5 space-y-3">
                      <div className="rounded-xl border border-[var(--editorial-accent-border)] bg-card p-3.5">
                        <div className="flex items-center justify-between font-mono text-[10px]">
                          <span className="font-semibold text-[var(--editorial-accent)]">
                            ACTIONABLE · P5
                          </span>
                          <span className="text-muted-foreground">#architecture</span>
                        </div>
                        <p className="mt-1.5 text-xs font-medium text-foreground sm:text-sm">
                          Glare-free drafting surface with hardware lens switch for SCAMPER.
                        </p>
                      </div>

                      <div className="rounded-xl border border-emerald-500/35 bg-card p-3.5">
                        <div className="flex items-center justify-between font-mono text-[10px]">
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                            <GitBranch className="size-3" />
                            REFINED CHILD
                          </span>
                          <span className="text-muted-foreground">Expand · Linked</span>
                        </div>
                        <p className="mt-1.5 text-xs font-medium text-foreground sm:text-sm">
                          Swappable preset profiles paired with encrypted local SQLite vault.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Final Centered CTA Banner */}
        <section id="access" className="px-4 py-16 sm:px-6 sm:py-24">
          <div className="relative mx-auto max-w-3xl overflow-hidden rounded-3xl border border-border bg-card px-6 py-12 text-center shadow-[var(--composer-shadow)] sm:px-12 sm:py-16">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(75% 55% at 50% 0%, rgba(165, 180, 252, 0.08) 0%, transparent 72%)",
              }}
            />

            <div className="relative z-10">
              <div className="mx-auto flex size-12 items-center justify-center rounded-2xl border border-border bg-secondary">
                <Zap className="size-5 text-foreground" />
              </div>

              <h2 className="mt-6 font-display text-3xl font-bold tracking-[-0.025em] text-foreground sm:text-4xl">
                Ready to {APP_NAME} Your Next Big Breakthrough?
              </h2>

              <p className="mx-auto mt-3.5 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
                Create your free local workspace in seconds and turn raw prompts
                into structured boards and interactive mind maps.
              </p>

              {user ? (
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  <Button
                    asChild
                    size="lg"
                    className="h-11 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-sm hover:opacity-90"
                  >
                    <Link href="/chat">
                      Continue as {user.name}
                      <ArrowRight className="ml-2 size-4" />
                    </Link>
                  </Button>
                </div>
              ) : (
                <>
                  <form
                    onSubmit={handleInviteSubmit}
                    className="mx-auto mt-8 flex max-w-md flex-col gap-2.5 sm:flex-row sm:items-center"
                  >
                    <Input
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="you@example.com"
                      aria-label="Email address to register"
                      className="h-11 flex-1 rounded-full border-border bg-background px-4 text-sm"
                    />
                    <Button
                      type="submit"
                      className="h-11 shrink-0 rounded-full bg-primary px-6 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-90 sm:text-sm"
                    >
                      Launch Canvas (Free)
                      <ArrowRight className="ml-1.5 size-4" />
                    </Button>
                  </form>

                  <p className="mt-4 text-xs text-muted-foreground">
                    Already have a workspace?{" "}
                    <Link
                      href={`/login${emailQuery}`}
                      className="font-semibold text-foreground underline underline-offset-4 hover:opacity-80"
                    >
                      Sign in here
                    </Link>
                  </p>
                </>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Crisp Footer */}
      <footer className="border-t border-border/80 px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-xs text-muted-foreground sm:flex-row">
          <div className="flex items-center gap-2.5">
            <SpurMark variant="inline" size="xs" className="text-foreground" />
            <span className="font-display text-sm font-bold text-foreground">
              {APP_NAME}
            </span>
            <span>·</span>
            <span>Cognitive Ideation Workspace · OpenRouter Free Verified</span>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium">
            <a href="#preview" className="hover:text-foreground">
              Preview
            </a>
            <a href="#architecture" className="hover:text-foreground">
              Frameworks
            </a>
            <Link href="/login" className="hover:text-foreground">
              Sign In
            </Link>
            <Link href="/register" className="hover:text-foreground">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
