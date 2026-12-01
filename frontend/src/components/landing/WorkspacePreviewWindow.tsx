"use client";

import { useState } from "react";
import {
  ArrowRight,
  Compass,
  GitBranch,
  Lightbulb,
  MessageSquare,
  Network,
  Sparkles,
  Star,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { BrainstormMode } from "@/types";

type PreviewSurface = "chat" | "board" | "mindmap";

interface PreviewConceptCard {
  badge: string;
  badgeTone: "violet" | "emerald" | "cyan";
  metric: string;
  title: string;
  body: string;
}

const LENS_SCENARIOS: Record<
  Exclude<BrainstormMode, "template">,
  {
    label: string;
    promptTitle: string;
    cards: PreviewConceptCard[];
    starterPrompt: string;
  }
> = {
  scamper: {
    label: "SCAMPER · 7 Steps",
    promptTitle: "Apply SCAMPER (Adapt & Eliminate) for focused developer tooling",
    cards: [
      {
        badge: "SUBSTITUTE",
        badgeTone: "violet",
        metric: "Priority 5",
        title: "Voice-to-Spec Capture",
        body: "Replace blank markdown docs with 60-second voice hunches parsed directly into testable product assumptions.",
      },
      {
        badge: "COMBINE",
        badgeTone: "cyan",
        metric: "High Leverage",
        title: "Chat + Spatial Tree Sync",
        body: "Bind every streamed AI angle straight to an editable Kanban card and interactive React Flow branch.",
      },
      {
        badge: "ELIMINATE",
        badgeTone: "emerald",
        metric: "Actionable",
        title: "Zero Token Paywall Drift",
        body: "Pre-flight backend allowlist guarantees every run stays verified at $0 via OpenRouter free routes.",
      },
    ],
    starterPrompt:
      "Apply SCAMPER to simplify onboarding for a local-first developer CLI tool...",
  },
  sixhats: {
    label: "Six Thinking Hats",
    promptTitle: "Evaluate team async decision workflow across 6 cognitive perspectives",
    cards: [
      {
        badge: "BLACK HAT · RISKS",
        badgeTone: "violet",
        metric: "Temp 0.50",
        title: "Context Fragmentation",
        body: "Stress-tests whether async memos scatter nuance across Slack threads unless distilled onto one tree.",
      },
      {
        badge: "GREEN HAT · LATERAL",
        badgeTone: "emerald",
        metric: "Temp 0.95",
        title: "Diff-Based Decision Reviews",
        body: "Treat product decisions like pull requests with pros, counterarguments, and explicit owner sign-off.",
      },
      {
        badge: "BLUE HAT · SYNTHESIS",
        badgeTone: "cyan",
        metric: "Action Agenda",
        title: "15-Minute Decision Brief",
        body: "Consolidate 6 hat passes into a ranked specification ready for Markdown or vector PDF export.",
      },
    ],
    starterPrompt:
      "Run Six Thinking Hats on switching our B2B pricing from per-seat to usage-based...",
  },
  freeform: {
    label: "Freeform Studio",
    promptTitle: "Discover underserved B2B micro-SaaS opportunities for technical founders",
    cards: [
      {
        badge: "WEDGE CONCEPT",
        badgeTone: "cyan",
        metric: "High Signal",
        title: "CI Flake Root-Cause Replay",
        body: "Capture failing test diffs locally and synthesize minimal reproducible clusters without uploading proprietary code.",
      },
      {
        badge: "DISTRIBUTION",
        badgeTone: "violet",
        metric: "Open-Core",
        title: "Single-Binary CLI Diagnostics",
        body: "Zero-config local install builds organic engineering trust before introducing workspace team sync.",
      },
      {
        badge: "MOAT",
        badgeTone: "emerald",
        metric: "Verified",
        title: "Non-Destructive Idea Lineage",
        body: "Every refined child concept retains parent context so teams see why a direction was picked or dropped.",
      },
    ],
    starterPrompt:
      "Brainstorm 5 local-first micro-SaaS tools for hardware and firmware engineers...",
  },
  shower: {
    label: "Idea Shower · 1.0",
    promptTitle: "Rapid burst ideation for developer community launch campaigns",
    cards: [
      {
        badge: "BURST 01",
        badgeTone: "emerald",
        metric: "Temp 1.0",
        title: "Live 30-Min Architecture Tear-Down",
        body: "Run interactive weekly live-streams turning raw audience prompts into exportable mind maps in real time.",
      },
      {
        badge: "BURST 02",
        badgeTone: "violet",
        metric: "Interactive",
        title: "Forkable Template Pack",
        body: "Publish curated domain prompt templates engineers can clone into Spur in one click.",
      },
      {
        badge: "BURST 03",
        badgeTone: "cyan",
        metric: "Shareable",
        title: "Export-Ready Spec Snapshots",
        body: "Generate polished vector PDF briefs and Markdown trees ready to embed directly in GitHub PRs.",
      },
    ],
    starterPrompt:
      "Run a rapid Idea Shower for launching a privacy-first AI workspace to solo builders...",
  },
};

const TONE_CLASSES: Record<PreviewConceptCard["badgeTone"], string> = {
  violet:
    "border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] text-[var(--editorial-accent)]",
  emerald:
    "border-emerald-500/35 bg-emerald-500/12 text-emerald-600 dark:text-emerald-300",
  cyan: "border-sky-500/35 bg-sky-500/12 text-sky-600 dark:text-sky-300",
};

interface WorkspacePreviewWindowProps {
  prompt: string;
  onPromptChange: (value: string) => void;
  selectedMode: BrainstormMode;
  onSelectMode: (mode: BrainstormMode) => void;
  onLaunch: () => void;
}

/**
 * Interactive framed workspace window embedded inside the Spur Hero, letting
 * visitors toggle cognitive lenses and preview Chat, Idea Board, and Mind Map
 * surfaces before launching their own session.
 */
export function WorkspacePreviewWindow({
  prompt,
  onPromptChange,
  selectedMode,
  onSelectMode,
  onLaunch,
}: WorkspacePreviewWindowProps) {
  const [surface, setSurface] = useState<PreviewSurface>("chat");
  const modeKey: Exclude<BrainstormMode, "template"> =
    selectedMode === "template" ? "scamper" : selectedMode;
  const activeLens = LENS_SCENARIOS[modeKey];

  const surfaceTabs: Array<{
    id: PreviewSurface;
    label: string;
    icon: typeof MessageSquare;
    count?: number;
  }> = [
    { id: "chat", label: "Chat Studio", icon: MessageSquare },
    { id: "board", label: "Idea Board", icon: Lightbulb, count: 3 },
    { id: "mindmap", label: "Mind Map", icon: Network },
  ];

  const lensTabs: Array<{ id: Exclude<BrainstormMode, "template">; label: string }> =
    [
      { id: "scamper", label: "SCAMPER" },
      { id: "sixhats", label: "Six Hats" },
      { id: "freeform", label: "Freeform" },
      { id: "shower", label: "Idea Shower" },
    ];

  return (
    <div
      id="preview"
      className="mx-auto mt-12 w-full max-w-5xl overflow-hidden rounded-2xl border border-border bg-card shadow-[var(--composer-shadow)]"
    >
      {/* Framed Window Top Chrome */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-[var(--surface-inset)] px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-rose-500/75" />
            <span className="size-2.5 rounded-full bg-amber-400/75" />
            <span className="size-2.5 rounded-full bg-emerald-500/75" />
          </div>
          <span className="text-xs font-semibold text-foreground">
            Product Wedge Studio
          </span>
          <span className="hidden rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-block">
            {activeLens.label}
          </span>
        </div>

        {/* Clickable Framework Switcher Pills */}
        <div className="flex flex-wrap items-center gap-1 rounded-full border border-border bg-card p-0.5">
          {lensTabs.map((tab) => {
            const active = modeKey === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectMode(tab.id)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="hidden items-center gap-2 sm:flex">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-medium text-emerald-600 dark:text-emerald-300">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            FREE-ONLY: AUTO
          </span>
        </div>
      </div>

      {/* Inner Split Workbench */}
      <div className="grid lg:grid-cols-12">
        {/* Mini Preview Sidebar */}
        <div className="border-b border-border bg-[var(--surface-inset)]/70 p-4 text-left lg:col-span-3 lg:border-r lg:border-b-0">
          <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Workspace Surfaces
          </div>

          <div className="mt-2.5 grid grid-cols-3 gap-1.5 lg:grid-cols-1">
            {surfaceTabs.map((item) => {
              const Icon = item.icon;
              const active = surface === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSurface(item.id)}
                  className={cn(
                    "flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-medium transition-all",
                    active
                      ? "border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] text-foreground"
                      : "border-transparent text-muted-foreground hover:bg-secondary/80 hover:text-foreground"
                  )}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Icon
                      className={cn(
                        "size-3.5 shrink-0",
                        active ? "text-[var(--editorial-accent)]" : ""
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.count && (
                    <span className="hidden rounded-full bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground lg:inline-block">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-5 hidden space-y-2 border-t border-border/80 pt-4 lg:block">
            <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Active Cognitive Lens
            </div>
            <div className="rounded-xl border border-border bg-card p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Compass className="size-3.5 text-[var(--editorial-accent)]" />
                <span>{activeLens.label}</span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                Click any lens above or switch workspace tabs to inspect live outputs.
              </p>
            </div>
          </div>
        </div>

        {/* Main Interactive Surface Preview */}
        <div className="flex flex-col justify-between p-5 text-left sm:p-6 lg:col-span-9">
          {surface === "chat" && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-base font-semibold text-foreground sm:text-lg">
                      {activeLens.label} Output
                    </h3>
                    <span className="rounded-full border border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--editorial-accent)]">
                      Live Extraction
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Prompt: “{activeLens.promptTitle}”
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSurface("board")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-3 py-1 text-[11px] font-medium text-foreground transition-colors hover:border-[var(--editorial-accent-border)]"
                >
                  <Sparkles className="size-3 text-[var(--editorial-accent)]" />
                  View on Board
                </button>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {activeLens.cards.map((card) => (
                  <div
                    key={card.title}
                    className="flex flex-col justify-between rounded-xl border border-border bg-[var(--surface-inset)] p-4 transition-colors hover:border-[var(--editorial-accent-border)]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            "rounded-md border px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider",
                            TONE_CLASSES[card.badgeTone]
                          )}
                        >
                          {card.badge}
                        </span>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {card.metric}
                        </span>
                      </div>
                      <h4 className="mt-2.5 font-display text-sm font-semibold text-foreground">
                        {card.title}
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {card.body}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {surface === "board" && (
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-foreground sm:text-lg">
                  Extracted Kanban Board
                </h3>
                <span className="font-mono text-[11px] text-muted-foreground">
                  Raw → Refined → Actionable
                </span>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {(
                  [
                    {
                      lane: "RAW",
                      title: activeLens.cards[0].title,
                      stars: 3,
                      tag: "#early-spark",
                    },
                    {
                      lane: "REFINED",
                      title: activeLens.cards[1].title,
                      stars: 4,
                      tag: "From: Expand",
                    },
                    {
                      lane: "ACTIONABLE",
                      title: activeLens.cards[2].title,
                      stars: 5,
                      tag: "#priority-p5",
                    },
                  ] as const
                ).map((col) => (
                  <div
                    key={col.lane}
                    className="rounded-xl border border-border bg-[var(--surface-inset)] p-3.5"
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      <span>{col.lane}</span>
                      <span>1</span>
                    </div>
                    <div className="mt-2.5 rounded-xl border border-border bg-card p-3 shadow-2xs">
                      <div className="font-display text-sm font-semibold text-foreground">
                        {col.title}
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] px-2 py-0.5 font-mono text-[10px] text-[var(--editorial-accent)]">
                          <GitBranch className="size-2.5" />
                          {col.tag}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[var(--editorial-accent)]">
                          {Array.from({ length: col.stars }).map((_, idx) => (
                            <Star key={idx} className="size-2.5 fill-current" />
                          ))}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {surface === "mindmap" && (
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-foreground sm:text-lg">
                  Spatial Mind Map Lineage
                </h3>
                <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-300">
                  React Flow · Tree & Radial
                </span>
              </div>

              <div className="mt-4 grid items-center gap-3 rounded-xl border border-border bg-[var(--surface-inset)] p-4 sm:grid-cols-3">
                <div className="rounded-xl border border-[var(--editorial-accent-border)] bg-card p-3">
                  <div className="font-mono text-[9px] uppercase tracking-wider text-[var(--editorial-accent)]">
                    Central Topic
                  </div>
                  <div className="mt-1 font-display text-sm font-semibold text-foreground">
                    Product Wedge Studio
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-muted-foreground">
                    {activeLens.label}
                  </div>
                </div>

                <div className="space-y-2">
                  {activeLens.cards.slice(0, 2).map((c) => (
                    <div
                      key={c.title}
                      className="rounded-xl border border-border bg-card p-2.5 text-xs"
                    >
                      <span className="font-mono text-[9px] text-sky-500">
                        {c.badge}
                      </span>
                      <div className="font-medium text-foreground">{c.title}</div>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl border border-emerald-500/35 bg-card p-3">
                  <div className="font-mono text-[9px] uppercase tracking-wider text-emerald-500">
                    Refined Branch
                  </div>
                  <div className="mt-1 font-display text-xs font-semibold text-foreground">
                    {activeLens.cards[2].title}
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-muted-foreground">
                    Linked via parent_idea_id
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Embedded Quick-Launch Prompt Composer */}
          <div className="mt-5 rounded-xl border border-border bg-[var(--surface-inset)] p-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex flex-1 items-center gap-2.5">
                <span className="size-2 shrink-0 rounded-full bg-[var(--editorial-accent)]" />
                <input
                  type="text"
                  value={prompt}
                  onChange={(e) => onPromptChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      onLaunch();
                    }
                  }}
                  placeholder={activeLens.starterPrompt}
                  aria-label="Enter a topic to brainstorm in Spur"
                  className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground/75 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between gap-2 sm:justify-end">
                <button
                  type="button"
                  onClick={() => onPromptChange(activeLens.starterPrompt)}
                  className="rounded-lg border border-border bg-card px-2.5 py-1 font-mono text-[10px] text-muted-foreground transition-colors hover:text-foreground"
                >
                  Fill example
                </button>
                <Button
                  type="button"
                  size="sm"
                  onClick={onLaunch}
                  className="h-8 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-xs hover:opacity-90"
                >
                  <span>Spark</span>
                  <ArrowRight className="ml-1.5 size-3.5" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
