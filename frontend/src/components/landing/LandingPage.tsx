"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";
import { APP_NAME, FRAMEWORK_ITEMS } from "@/lib/constants";
import type { BrainstormMode } from "@/types";

const HERO_SAMPLE_TOPICS = [
  {
    label: "SCAMPER a hardware tool",
    prompt:
      "Apply SCAMPER to reinvent an analog notebook for focused hardware engineers.",
    mode: "scamper" as BrainstormMode,
  },
  {
    label: "14 days on mindset shifts",
    prompt:
      "Design a 14-day interactive essay series exploring deliberate creative habits.",
    mode: "freeform" as BrainstormMode,
  },
  {
    label: "Positioning matrix for developer tooling",
    prompt:
      "Evaluate our local-first CLI tool positioning using Six Thinking Hats.",
    mode: "sixhats" as BrainstormMode,
  },
];

const FRAMEWORK_PILLARS = [
  {
    num: "01",
    title: "Rigorous Socratic Pressure",
    body: "IdeaForge doesn’t just agree; it probes your logical leaps, flags unvalidated assumptions, and exposes blind spots before you commit time or capital.",
  },
  {
    num: "02",
    title: "Timeless Mental Lenses",
    body: "Switch structured reasoning modes on demand: Freeform exploration, 7-step SCAMPER, Six Thinking Hats, rapid Idea Shower, or custom templates.",
  },
  {
    num: "03",
    title: "Non-Linear Memory Canvas",
    body: "Insights never get buried inside endless chat history. Extract concepts onto an interactive Idea Board and explore relationships in a spatial Mind Map.",
  },
];

const PRACTITIONER_ROLES = [
  {
    title: "Technical Founders",
    description:
      "Stress-test wedge features, uncover hidden moat risks, and formulate pricing hypotheses before writing production code.",
  },
  {
    title: "Product Architects",
    description:
      "Untangle tangled UX trade-offs with clean problem-decomposition and instant structured option trees.",
  },
  {
    title: "Essayists & Researchers",
    description:
      "Connect disparate notes, challenge counterarguments, and distill loose observations into cohesive arguments.",
  },
  {
    title: "Strategy Operators",
    description:
      "Map competitive second-order effects, evaluate distribution bets, and synthesize crisp executive briefs.",
  },
];

export function LandingPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [heroPrompt, setHeroPrompt] = useState("");
  const [heroMode, setHeroMode] = useState<BrainstormMode>("scamper");
  const [inviteEmail, setInviteEmail] = useState("");

  const activeFramework =
    FRAMEWORK_ITEMS.find((item) => item.id === heroMode) ?? FRAMEWORK_ITEMS[0];

  function cycleMode() {
    const idx = FRAMEWORK_ITEMS.findIndex((item) => item.id === heroMode);
    const next = FRAMEWORK_ITEMS[(idx + 1) % FRAMEWORK_ITEMS.length];
    setHeroMode(next.id);
  }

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
      {/* Sticky Minimal Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-border/75 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="group flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg border border-border bg-card shadow-xs transition-colors group-hover:border-[var(--editorial-accent-border)]">
              <span className="size-2.5 rotate-45 rounded-[2px] bg-foreground transition-colors group-hover:bg-[var(--editorial-accent)]" />
            </span>
            <span className="font-serif text-xl font-medium tracking-tight text-foreground sm:text-2xl">
              {APP_NAME}
            </span>
            <span className="size-1.5 rounded-full bg-[var(--editorial-accent)]" />
          </Link>

          <nav
            aria-label="Landing sections"
            className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex"
          >
            <a
              href="#philosophy"
              className="transition-colors hover:text-foreground"
            >
              Philosophy
            </a>
            <a
              href="#frameworks"
              className="transition-colors hover:text-foreground"
            >
              Frameworks
            </a>
            <a
              href="#deconstruction"
              className="transition-colors hover:text-foreground"
            >
              Deconstruction
            </a>
            <a
              href="#practitioners"
              className="transition-colors hover:text-foreground"
            >
              Practitioners
            </a>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <ThemeToggle variant="pill" />

            {!isLoading && user ? (
              <Button
                asChild
                size="sm"
                className="h-9 rounded-full bg-primary px-5 text-xs font-medium text-primary-foreground hover:opacity-90"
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
                  className="px-2.5 py-1.5 font-mono text-xs uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
                >
                  Sign In
                </Link>
                <Button
                  asChild
                  size="sm"
                  className="h-9 rounded-full bg-primary px-4 font-mono text-[11px] uppercase tracking-wider text-primary-foreground hover:opacity-90"
                >
                  <Link href="/register">
                    Open Canvas
                    <ArrowRight className="ml-1.5 size-3.5" />
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden px-4 pt-16 pb-20 sm:px-6 sm:pt-24 sm:pb-28">
          <div className="futuristic-grid pointer-events-none absolute inset-0 opacity-75" />

          <div className="relative z-10 mx-auto max-w-4xl text-center">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-border bg-secondary/80 px-4 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--editorial-accent)]">
              <Sparkles className="size-3.5" />
              <span>A calm sanctuary for non-linear thinkers</span>
            </div>

            <h1 className="mt-7 font-serif text-5xl font-medium leading-[1.06] tracking-[-0.02em] text-foreground sm:text-6xl md:text-[4.5rem]">
              A calm canvas for your
              <br />
              <span className="italic font-normal text-[var(--editorial-accent)]">
                loudest breakthroughs.
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Raw ideas begin as unstructured sparks. {APP_NAME} listens to messy
              thoughts, breaks down hidden assumptions, and weaves them into
              clear, operational knowledge trees.
            </p>

            {/* Interactive Preview Composer */}
            <div className="mx-auto mt-10 w-full max-w-2xl rounded-2xl glass-composer p-5 text-left sm:p-6">
              <div className="flex items-center justify-between border-b border-border/75 pb-3">
                <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  <span className="size-2 rounded-full bg-[var(--editorial-accent)]" />
                  Prompt / Raw Thoughts
                </span>

                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                  <span className="hidden items-center gap-1 sm:inline-flex">
                    <span className="size-1.5 rounded-full bg-border" />
                    <span className="size-1.5 rounded-full bg-border" />
                    <span className="size-1.5 rounded-full bg-border" />
                  </span>
                  <span className="rounded-full border border-border bg-secondary/70 px-3 py-0.5 text-[10px]">
                    Free-Only OpenRouter
                  </span>
                </div>
              </div>

              <Textarea
                rows={3}
                value={heroPrompt}
                onChange={(e) => setHeroPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    handleLaunchConcept();
                  }
                }}
                aria-label="Describe a raw thought or concept"
                placeholder="Dump a half-formed hunch, a product bottleneck, or a novel distribution thesis..."
                className="mt-3.5 min-h-[90px] resize-none border-0 bg-transparent p-0 text-base leading-relaxed text-foreground shadow-none placeholder:text-muted-foreground/75 focus-visible:ring-0 sm:text-[17px]"
              />

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/75 pt-4">
                <button
                  type="button"
                  onClick={cycleMode}
                  title="Click to switch reasoning mode"
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-secondary/70 px-3.5 py-1.5 text-xs transition-colors hover:border-[var(--editorial-accent-border)] hover:bg-secondary"
                >
                  <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    Mode:
                  </span>
                  <span className="font-medium text-foreground">
                    {activeFramework.label}
                  </span>
                </button>

                <Button
                  type="button"
                  size="sm"
                  onClick={handleLaunchConcept}
                  className="h-9 rounded-full bg-primary px-5 text-xs font-medium text-primary-foreground shadow-sm transition-all hover:opacity-90 sm:text-sm"
                >
                  <span>Dissect Concept</span>
                  <ArrowRight className="ml-1.5 size-4" />
                </Button>
              </div>
            </div>

            {/* Sample Topic Chips */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <span className="font-mono text-xs text-muted-foreground">
                Topics:
              </span>
              {HERO_SAMPLE_TOPICS.map((topic) => (
                <button
                  key={topic.label}
                  type="button"
                  onClick={() => {
                    setHeroPrompt(topic.prompt);
                    setHeroMode(topic.mode);
                  }}
                  className="rounded-full border border-border bg-card/85 px-3.5 py-1.5 text-xs text-muted-foreground transition-colors hover:border-[var(--editorial-accent-border)] hover:text-foreground sm:text-[13px]"
                >
                  “{topic.label}”
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Section 2: Anatomy of Clarity / Deconstruction */}
        <section
          id="deconstruction"
          className="border-t border-border/75 px-4 py-20 sm:px-6"
        >
          <div className="mx-auto max-w-5xl">
            <div className="max-w-xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--editorial-accent)]">
                The Anatomy of Clarity
              </p>
              <h2 className="mt-2 font-serif text-3xl font-medium leading-tight tracking-[-0.015em] text-foreground sm:text-4xl lg:text-[2.65rem]">
                From raw brain dump to crystalline architecture.
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {/* Stage 01 */}
              <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-xs">
                <div>
                  <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em]">
                    <span className="text-muted-foreground">Stage 01</span>
                    <span className="text-[var(--editorial-accent)]">Raw Spark</span>
                  </div>

                  <div className="mt-5 -rotate-1 rounded-xl border border-border bg-[var(--surface-inset)] p-4 shadow-xs">
                    <p className="font-serif text-base leading-relaxed italic text-foreground/90 sm:text-[17px]">
                      “Trying to keep technical brainstorms coherent feels
                      impossible before specs exist. What if I could think out
                      loud like a calm private notebook?”
                    </p>
                    <p className="mt-3 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                      Voice Synthesis · Initial Hunch
                    </p>
                  </div>
                </div>

                <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
                  No rigid taxonomy upfront; let raw intuition speak without
                  premature self-censorship.
                </p>
              </div>

              {/* Stage 02 */}
              <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-xs">
                <div>
                  <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em]">
                    <span className="text-muted-foreground">Stage 02</span>
                    <span className="text-[var(--editorial-accent)]">
                      Deconstruction
                    </span>
                  </div>

                  <div className="mt-5 space-y-3.5 rounded-xl border border-border bg-[var(--surface-inset)] p-4">
                    <div>
                      <div className="text-sm font-medium text-foreground">
                        • Tension
                      </div>
                      <div className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">
                        Creative speed vs. premature structural friction.
                      </div>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-foreground">
                        • Domain Transfer
                      </div>
                      <div className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">
                        Editorial commonplace books meet guided Socratic chat.
                      </div>
                    </div>
                    <div>
                      <div className="text-sm font-medium text-foreground">
                        • First-Principles Seed
                      </div>
                      <div className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">
                        Instant extraction turns prose into structured nodes.
                      </div>
                    </div>
                  </div>
                </div>

                <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
                  The studio exposes tacit assumptions, blind spots, and applies
                  time-tested heuristic lenses.
                </p>
              </div>

              {/* Stage 03 */}
              <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6 shadow-xs">
                <div>
                  <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em]">
                    <span className="text-muted-foreground">Stage 03</span>
                    <span className="text-[var(--editorial-accent)]">Artifacts</span>
                  </div>

                  <div className="mt-5 rounded-xl border border-border bg-[#161614] p-4 font-mono text-xs text-[#f4f1ea] shadow-sm">
                    <div className="flex items-center justify-between border-b border-white/10 pb-2 text-[11px]">
                      <span className="text-[var(--editorial-accent)]">
                        IDEA SPEC MATRIX
                      </span>
                      <span className="text-zinc-400">Ready to Export</span>
                    </div>
                    <div className="mt-3 space-y-2 text-xs leading-relaxed text-zinc-200">
                      <p>01: North-star hypothesis tree</p>
                      <p>02: Priority-scored Idea Board</p>
                      <p>03: Interactive Mind Map synced</p>
                    </div>
                  </div>
                </div>

                <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
                  Outputs clean specifications, prioritized boards, and visual
                  mind maps ready for action.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Philosophy & Frameworks */}
        <section
          id="philosophy"
          className="border-t border-border/75 px-4 py-20 sm:px-6"
        >
          <div id="frameworks" className="mx-auto max-w-5xl">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="font-serif text-3xl font-medium leading-tight tracking-[-0.015em] text-foreground sm:text-4xl lg:text-[2.65rem]">
                Built against algorithmic noise.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                Most AI chat interfaces rush to generate shallow answers.{" "}
                {APP_NAME} acts as a quiet thinking partner that surfaces sharper
                questions first.
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {FRAMEWORK_PILLARS.map((pillar) => (
                <div
                  key={pillar.num}
                  className="rounded-2xl border border-border bg-card p-6 shadow-xs transition-colors hover:border-[var(--editorial-accent-border)]"
                >
                  <span className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-secondary font-mono text-xs text-muted-foreground">
                    {pillar.num}
                  </span>
                  <h3 className="mt-5 font-serif text-xl font-medium tracking-tight text-foreground sm:text-2xl">
                    {pillar.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                    {pillar.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 4: Practitioners */}
        <section
          id="practitioners"
          className="border-t border-border/75 px-4 py-20 sm:px-6"
        >
          <div className="mx-auto grid max-w-5xl items-start gap-10 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--editorial-accent)]">
                For Practitioners
              </p>
              <h2 className="font-serif text-3xl font-medium leading-tight tracking-[-0.015em] text-foreground sm:text-4xl">
                Refined for deliberate crafts.
              </h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                Whether stress-testing product mechanics, structuring essays, or
                mapping competitive strategy, {APP_NAME} adapts to your cadence
                without visual fatigue.
              </p>
              <div className="inline-flex items-center gap-2 pt-1 font-mono text-xs text-muted-foreground">
                <span className="size-2 rounded-full bg-[var(--editorial-accent)]" />
                <span>Free-only OpenRouter models · Local SQLite privacy</span>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              {PRACTITIONER_ROLES.map((role) => (
                <div
                  key={role.title}
                  className="rounded-2xl border border-border bg-card p-6 shadow-xs"
                >
                  <h3 className="font-serif text-xl font-medium tracking-tight text-foreground">
                    {role.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {role.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Section 5: Clean Slate Invitation / Register & Login Entry */}
        <section id="access" className="px-4 py-20 sm:px-6">
          <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-card px-6 py-12 text-center shadow-[var(--composer-shadow)] sm:px-12 sm:py-14">
            <div className="mx-auto flex size-10 items-center justify-center rounded-full border border-border bg-[var(--editorial-accent-soft)] font-serif text-base italic text-[var(--editorial-accent)]">
              1
            </div>

            <h2 className="mt-5 font-serif text-3xl font-medium tracking-[-0.015em] text-foreground sm:text-4xl">
              Begin with clean slate clarity.
            </h2>

            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
              Step into an AI ideation studio built for depth over dopamine.
              Create your free local workspace or sign in to resume your sessions.
            </p>

            {user ? (
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Button
                  asChild
                  size="sm"
                  className="h-11 rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground hover:opacity-90"
                >
                  <Link href="/chat">
                    Continue as {user.name}
                    <ArrowRight className="ml-1.5 size-4" />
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
                    placeholder="Enter your email address"
                    aria-label="Email address to register"
                    className="h-11 flex-1 rounded-full border-border bg-background px-4 text-sm"
                  />
                  <Button
                    type="submit"
                    className="h-11 shrink-0 rounded-full bg-primary px-6 font-mono text-xs uppercase tracking-wider text-primary-foreground hover:opacity-90"
                  >
                    Create Account
                    <ArrowRight className="ml-1.5 size-4" />
                  </Button>
                </form>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-muted-foreground sm:text-[13px]">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider">
                    <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                    Free OpenRouter tier · Instant setup
                  </span>
                  <span>·</span>
                  <span>
                    Already registered?{" "}
                    <Link
                      href={`/login${emailQuery}`}
                      className="font-medium text-[var(--editorial-accent)] underline-offset-4 hover:underline"
                    >
                      Sign in here
                    </Link>
                  </span>
                </div>
              </>
            )}
          </div>
        </section>
      </main>

      {/* Editorial Footer */}
      <footer className="border-t border-border/75 px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-xs text-muted-foreground sm:flex-row">
          <div className="flex items-center gap-2.5">
            <span className="size-2.5 rotate-45 rounded-[2px] bg-foreground" />
            <span className="font-serif text-base font-medium text-foreground">
              {APP_NAME}
            </span>
            <span>·</span>
            <span>Quiet thinking studio. OpenRouter Free verified.</span>
          </div>

          <div className="flex flex-wrap items-center gap-6 font-mono text-[11px] uppercase tracking-wider">
            <a href="#philosophy" className="hover:text-foreground">
              Philosophy
            </a>
            <a href="#frameworks" className="hover:text-foreground">
              Frameworks
            </a>
            <Link href="/login" className="hover:text-foreground">
              Sign In
            </Link>
            <Link href="/register" className="hover:text-foreground">
              Create Account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
