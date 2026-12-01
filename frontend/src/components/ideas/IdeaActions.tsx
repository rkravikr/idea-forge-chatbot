"use client";

import { useState } from "react";
import { Link } from "@/lib/router";
import {
  AlertCircle,
  ArrowUpRight,
  GitMerge,
  Loader2,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import type {
  ChatRefinePayload,
  ChatRefineResponse,
  Idea,
  RefinementAction,
} from "@/types";

export const REFINEMENT_META: Record<
  RefinementAction,
  {
    label: string;
    description: string;
    placeholder: string;
    icon: typeof ArrowUpRight;
    accentClass: string;
  }
> = {
  expand: {
    label: "Expand",
    description:
      "Flesh out execution steps, target persona, implementation milestones, and hurdles.",
    placeholder:
      "Optional focus (e.g. target SMB retail stores first, keep budget under $5k)...",
    icon: ArrowUpRight,
    accentClass:
      "border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] text-[var(--editorial-accent)]",
  },
  combine: {
    label: "Combine",
    description:
      "Synthesize 2+ selected ideas into a single novel hybrid with stronger value.",
    placeholder:
      "Optional blend constraint (e.g. prioritize subscription revenue or offline-first UX)...",
    icon: GitMerge,
    accentClass:
      "border-sky-500/40 bg-sky-500/12 text-sky-700 dark:text-sky-300",
  },
  challenge: {
    label: "Challenge",
    description:
      "Devil's advocate critique: expose blind spots, risks, and hardening pivots.",
    placeholder:
      "Optional stress-test lens (e.g. regulatory compliance, cold-start growth risk)...",
    icon: ShieldAlert,
    accentClass:
      "border-amber-500/40 bg-amber-500/12 text-amber-700 dark:text-amber-300",
  },
  reframe: {
    label: "Reframe",
    description:
      "Re-imagine this concept through an unexpected audience, industry, or pricing model.",
    placeholder:
      "Optional new lens (e.g. B2B developer tool, zero-UI voice workflow, micro-rent)...",
    icon: RefreshCw,
    accentClass:
      "border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  },
};

interface RefineIdeaDialogProps {
  open: boolean;
  sessionId: string;
  action: RefinementAction;
  targetIdeas: Idea[];
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onActionChange: (nextAction: RefinementAction) => void;
  onSubmit: (
    payload: Omit<ChatRefinePayload, "model">
  ) => Promise<ChatRefineResponse>;
}

export function RefineIdeaDialog({
  open,
  sessionId,
  action,
  targetIdeas,
  isSubmitting,
  onOpenChange,
  onActionChange,
  onSubmit,
}: RefineIdeaDialogProps) {
  const [instructions, setInstructions] = useState("");
  const [createChildCard, setCreateChildCard] = useState(true);
  const [result, setResult] = useState<ChatRefineResponse | null>(null);
  const [refineError, setRefineError] = useState<string | null>(null);

  const meta = REFINEMENT_META[action];
  const Icon = meta.icon;
  const singleActions: RefinementAction[] = ["expand", "challenge", "reframe"];

  function resetTransientState() {
    setResult(null);
    setRefineError(null);
  }

  async function handleRun(e: React.FormEvent) {
    e.preventDefault();
    if (targetIdeas.length === 0 || isSubmitting) return;
    if (action === "combine" && targetIdeas.length < 2) {
      setRefineError("Select at least 2 ideas on the board to Combine them.");
      return;
    }

    setRefineError(null);
    try {
      const res = await onSubmit({
        action,
        idea_ids: targetIdeas.map((item) => item.id),
        instructions: instructions.trim() || null,
        create_child_card: createChildCard,
      });
      setResult(res);
    } catch (err) {
      setRefineError(
        err instanceof ApiError
          ? err.message
          : "Refinement failed. Verify OpenRouter free API configuration."
      );
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setInstructions("");
          resetTransientState();
        }
        onOpenChange(next);
      }}
    >
      <DialogContent className="rounded-2xl border-border bg-card text-foreground sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-xl font-semibold">
            <span
              className={cn(
                "flex size-7 items-center justify-center rounded-lg border",
                meta.accentClass
              )}
            >
              <Icon className="size-3.5" />
            </span>
            <span>{meta.label} Idea</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {meta.description}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void handleRun(e)} className="space-y-4">
          {action !== "combine" && (
            <div className="flex flex-wrap gap-1.5">
              {singleActions.map((mode) => {
                const modeMeta = REFINEMENT_META[mode];
                const ModeIcon = modeMeta.icon;
                const active = action === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => {
                      resetTransientState();
                      onActionChange(mode);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors",
                      active
                        ? modeMeta.accentClass
                        : "border-border bg-secondary text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <ModeIcon className="size-3" />
                    <span>{modeMeta.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="space-y-1.5">
            <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              Seed Idea{targetIdeas.length > 1 ? `s (${targetIdeas.length})` : ""}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {targetIdeas.map((item) => (
                <Badge
                  key={item.id}
                  variant="outline"
                  className="rounded-full border-border bg-secondary/70 px-2.5 py-0.5 text-xs font-normal text-foreground"
                >
                  {item.title}
                </Badge>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground/85">
              Direction or Constraint (optional)
            </label>
            <Textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder={meta.placeholder}
              rows={2}
              disabled={isSubmitting}
              className="rounded-xl border-border bg-background text-xs"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground/85">
            <input
              type="checkbox"
              checked={createChildCard}
              onChange={(e) => setCreateChildCard(e.target.checked)}
              disabled={isSubmitting}
              className="h-3.5 w-3.5 rounded border-border accent-[var(--editorial-accent)]"
            />
            <span>Create linked Refined Idea card on board after analysis</span>
          </label>

          {refineError && (
            <div className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-200">
              <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-red-500 dark:text-red-400" />
              <span>{refineError}</span>
            </div>
          )}

          {result && (
            <div className="space-y-2.5 rounded-xl border border-[var(--editorial-accent-border)] bg-background p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-3.5 text-[var(--editorial-accent)]" />
                  <span className="text-xs font-medium text-foreground">
                    Refinement Output
                  </span>
                  <Badge
                    variant="outline"
                    className="h-4 rounded-full border-border bg-secondary px-2 font-mono text-[10px] text-muted-foreground"
                  >
                    {result.model}
                  </Badge>
                </div>

                {result.refined_idea && (
                  <Badge
                    variant="outline"
                    className="h-4 rounded-full border-emerald-500/40 bg-emerald-500/10 px-2 text-[10px] text-emerald-700 dark:text-emerald-300"
                  >
                    Saved: {result.refined_idea.title}
                  </Badge>
                )}
              </div>

              <ScrollArea className="max-h-60 pr-2">
                <div className="whitespace-pre-wrap text-xs leading-relaxed text-foreground/90">
                  {result.analysis}
                </div>
              </ScrollArea>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Link
              href={`/chat/${encodeURIComponent(sessionId)}`}
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-[var(--editorial-accent)]"
            >
              <MessageSquare className="size-3.5" />
              <span>View Chat History</span>
            </Link>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="h-8 rounded-full border-border bg-secondary text-xs"
              >
                {result ? "Done" : "Cancel"}
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting || targetIdeas.length === 0}
                className="h-8 gap-1.5 rounded-full bg-primary text-xs text-primary-foreground hover:opacity-90"
              >
                {isSubmitting ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Icon className="size-3.5" />
                )}
                <span>
                  {isSubmitting
                    ? `Running ${meta.label}...`
                    : result
                      ? `Run ${meta.label} Again`
                      : `Run ${meta.label}`}
                </span>
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
