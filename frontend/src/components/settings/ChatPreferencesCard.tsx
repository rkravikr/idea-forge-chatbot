"use client";

import { Cpu, Eye, Sparkles } from "lucide-react";
import { ModelSelector } from "@/components/layout/ModelSelector";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useModels } from "@/hooks/useModels";
import { cn } from "@/lib/utils";

/**
 * Workspace chat preferences stored in Settings so the primary chat screen
 * remains spacious and distraction-free.
 */
export function ChatPreferencesCard() {
  const {
    autoExtract,
    setAutoExtract,
    showModelDetails,
    setShowModelDetails,
  } = useModels();

  return (
    <Card className="rounded-2xl border-border studio-surface">
      <CardHeader className="p-4 pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Cpu className="size-4 text-[var(--editorial-accent)]" />
          AI Engine & Chat Behavior
        </CardTitle>
        <CardDescription className="text-xs">
          Configure your default free-tier AI model, idea auto-extraction, and
          message metadata visibility.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3 p-4 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-secondary/45 px-3.5 py-3">
          <div className="space-y-0.5">
            <div className="text-xs font-semibold text-foreground">
              Default Brainstorming Model
            </div>
            <div className="text-[11px] text-muted-foreground">
              Applies to new chats, refinements, and idea extraction ($0 verified).
            </div>
          </div>
          <ModelSelector />
        </div>

        <button
          type="button"
          onClick={() => setAutoExtract(!autoExtract)}
          aria-pressed={autoExtract}
          className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-secondary/45 px-3.5 py-3 text-left transition-colors hover:border-[var(--editorial-accent-border)]"
        >
          <div className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-[var(--editorial-accent)]" />
            <div>
              <div className="text-xs font-semibold text-foreground">
                Auto-extract Ideas from Chat
              </div>
              <div className="text-[11px] text-muted-foreground">
                Automatically capture discrete ideas onto your Idea Board after each reply.
              </div>
            </div>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider",
              autoExtract
                ? "border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] text-[var(--editorial-accent)]"
                : "border-border bg-card text-muted-foreground"
            )}
          >
            {autoExtract ? "On" : "Off"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setShowModelDetails(!showModelDetails)}
          aria-pressed={showModelDetails}
          className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-secondary/45 px-3.5 py-3 text-left transition-colors hover:border-[var(--editorial-accent-border)]"
        >
          <div className="flex items-start gap-2.5">
            <Eye className="mt-0.5 size-4 shrink-0 text-[var(--editorial-accent)]" />
            <div>
              <div className="text-xs font-semibold text-foreground">
                Show Model Badges on Chat Messages
              </div>
              <div className="text-[11px] text-muted-foreground">
                Display raw OpenRouter model IDs inside AI response headers.
              </div>
            </div>
          </div>
          <span
            className={cn(
              "shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider",
              showModelDetails
                ? "border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] text-[var(--editorial-accent)]"
                : "border-border bg-card text-muted-foreground"
            )}
          >
            {showModelDetails ? "Visible" : "Hidden"}
          </span>
        </button>
      </CardContent>
    </Card>
  );
}
