"use client";

import { useState } from "react";
import { ArrowUp, LayoutTemplate, Square } from "lucide-react";
import { FrameworkSelector } from "@/components/frameworks/FrameworkSelector";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { BrainstormMode } from "@/types";

interface ChatInputProps {
  onSend: (message: string) => void | Promise<void>;
  onStop?: () => void;
  isStreaming?: boolean;
  selectedModel?: string;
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
    <div className="group/composer relative isolate">
      <div
        aria-hidden="true"
        className="spur-composer-glow pointer-events-none absolute -inset-2 -z-10 rounded-[24px] opacity-75 blur-xl transition-opacity duration-500 group-focus-within/composer:opacity-100"
      />
      <div
        className={cn(
          "relative rounded-[16px] border border-border bg-[var(--composer-bg)] shadow-[var(--composer-shadow)] transition-colors focus-within:border-foreground/25",
          isHero
            ? "px-4 pt-3.5 pb-3 sm:px-6 sm:pt-5 sm:pb-4"
            : "px-3.5 pt-3 pb-2.5 sm:px-5 sm:pt-4 sm:pb-3.5"
        )}
      >
      <Textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={handleKeyDown}
        rows={isHero ? 2 : 1}
        disabled={isStreaming}
        placeholder={resolvedPlaceholder}
        aria-label="Brainstorm prompt input"
        className={cn(
          "resize-none rounded-none border-0 bg-transparent px-1.5 py-1 text-foreground shadow-none placeholder:text-muted-foreground/70 focus-visible:ring-0 dark:bg-transparent",
          isHero
            ? "min-h-[72px] max-h-44 text-[15.5px] leading-relaxed"
            : "min-h-[40px] max-h-36 text-[15px] leading-relaxed"
        )}
      />

      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-3 border-t border-border/55",
          isHero ? "mt-3 pt-3.5" : "mt-2.5 pt-3"
        )}
      >
        {isHero && onOpenTemplates ? (
          <button
            type="button"
            onClick={onOpenTemplates}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border/80 bg-secondary/55 px-3.5 text-xs font-medium text-muted-foreground transition-colors hover:border-foreground/20 hover:bg-secondary hover:text-foreground"
          >
            <LayoutTemplate className="size-3.5" />
            <span>Templates</span>
          </button>
        ) : (
          <div />
        )}

        <div className="ml-auto flex items-center gap-2">
          {onSelectMode && (
            <FrameworkSelector
              value={activeMode}
              disabled={isStreaming}
              onChange={onSelectMode}
            />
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
          ) : (
            <Button
              type="button"
              size="icon-sm"
              disabled={!draft.trim()}
              onClick={submitDraft}
              aria-label="Send message"
              className={cn(
                "rounded-full bg-primary text-primary-foreground shadow-xs transition-all hover:opacity-90 disabled:opacity-25",
                isHero ? "size-9" : "size-8"
              )}
            >
              <ArrowUp className="size-4" />
            </Button>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
