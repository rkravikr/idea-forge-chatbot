"use client";

import { useState } from "react";
import { ArrowUp, LayoutTemplate, Sparkles, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FRAMEWORK_ITEMS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { BrainstormMode } from "@/types";

interface ChatInputProps {
  onSend: (message: string) => void | Promise<void>;
  onStop?: () => void;
  isStreaming?: boolean;
  selectedModel: string;
  placeholder?: string;
  initialDraft?: string;
  variant?: "hero" | "docked";
  activeMode?: BrainstormMode;
  onSelectMode?: (mode: BrainstormMode) => void;
  onOpenTemplates?: () => void;
}

export function ChatInput({
  onSend,
  onStop,
  isStreaming = false,
  selectedModel,
  placeholder,
  initialDraft = "",
  variant = "docked",
  activeMode = "freeform",
  onSelectMode,
  onOpenTemplates,
}: ChatInputProps) {
  const [draft, setDraft] = useState(initialDraft);
  const isHero = variant === "hero";

  function submitDraft() {
    const trimmed = draft.trim();
    if (!trimmed || isStreaming) return;
    setDraft("");
    void onSend(trimmed);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submitDraft();
    }
  }

  const resolvedPlaceholder =
    placeholder ??
    (isHero
      ? "Dump a half-formed hunch, product bottleneck, or thesis..."
      : "Continue brainstorming, push an angle deeper, or pivot...");

  return (
    <div
      className={cn(
        "glass-composer transition-all duration-300",
        isHero
          ? "rounded-2xl p-4 sm:p-5"
          : "rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3"
      )}
    >
      <Textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        rows={isHero ? 3 : 2}
        disabled={isStreaming}
        placeholder={resolvedPlaceholder}
        aria-label="Brainstorm prompt input"
        className={cn(
          "resize-none border-0 bg-transparent p-0 text-foreground shadow-none placeholder:text-muted-foreground/75 focus-visible:ring-0",
          isHero
            ? "min-h-[82px] max-h-48 text-[15px] leading-relaxed"
            : "min-h-[44px] max-h-36 text-sm leading-relaxed"
        )}
      />

      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-2.5 border-t border-border/75",
          isHero ? "mt-3 pt-3" : "mt-2 pt-2"
        )}
      >
        {isHero ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {onSelectMode &&
              FRAMEWORK_ITEMS.map((item) => {
                const isSelected = activeMode === item.id;
                const shortLabel =
                  item.id === "sixhats" ? "Six Hats" : item.label;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectMode(item.id)}
                    title={item.description}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11px] font-medium transition-all",
                      isSelected
                        ? "bg-[var(--editorial-accent-soft)] text-[var(--editorial-accent)] ring-1 ring-[var(--editorial-accent-border)]"
                        : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                    )}
                  >
                    {shortLabel}
                  </button>
                );
              })}

            {onOpenTemplates && (
              <button
                type="button"
                onClick={onOpenTemplates}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary/60 px-2.5 py-1 text-[11px] font-medium text-foreground/85 transition-colors hover:border-[var(--editorial-accent-border)] hover:bg-secondary"
              >
                <LayoutTemplate className="size-3 text-[var(--editorial-accent)]" />
                Templates
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <span>Enter to send</span>
            <span className="hidden sm:inline">·</span>
            <span className="hidden items-center gap-1.5 font-mono text-[10px] text-emerald-700 dark:text-emerald-300 sm:inline-flex">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Free: {selectedModel}
            </span>
          </div>
        )}

        <div className="ml-auto flex items-center gap-2.5">
          {isHero && (
            <span className="hidden items-center gap-1.5 font-mono text-[10px] text-muted-foreground md:inline-flex">
              <span className="size-1.5 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.6)]" />
              {selectedModel}
            </span>
          )}

          {isStreaming ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onStop}
              className="h-8 rounded-full border-red-500/40 bg-red-500/10 px-3.5 text-xs text-red-600 hover:bg-red-500/20 dark:text-red-200"
            >
              <Square className="mr-1.5 size-3 fill-current" />
              Stop
            </Button>
          ) : isHero ? (
            <Button
              type="button"
              size="sm"
              disabled={!draft.trim()}
              onClick={submitDraft}
              className="h-8 rounded-full bg-primary px-4 text-xs font-medium text-primary-foreground shadow-xs transition-all hover:opacity-90 disabled:opacity-40"
            >
              <Sparkles className="mr-1.5 size-3.5" />
              Spark
            </Button>
          ) : (
            <Button
              type="button"
              size="icon-sm"
              disabled={!draft.trim()}
              onClick={submitDraft}
              aria-label="Send message"
              className="size-8 rounded-full bg-primary text-primary-foreground shadow-xs transition-all hover:opacity-90 disabled:opacity-35"
            >
              <ArrowUp className="size-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
