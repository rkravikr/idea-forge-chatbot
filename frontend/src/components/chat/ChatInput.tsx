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
  variant = "docked",
  activeMode = "freeform",
  onSelectMode,
  onOpenTemplates,
}: ChatInputProps) {
  const [draft, setDraft] = useState("");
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
      ? "Describe a product, dilemma, or wild concept to spark..."
      : "Continue brainstorming, push an angle deeper, or pivot...");

  return (
    <div
      className={cn(
        "glass-composer transition-all duration-300",
        isHero
          ? "rounded-2xl p-4 sm:p-5"
          : "rounded-2xl px-3.5 py-2.5 sm:px-4 sm:py-3",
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
          "resize-none border-0 bg-transparent p-0 text-zinc-100 shadow-none placeholder:text-zinc-500 focus-visible:ring-0",
          isHero
            ? "min-h-[82px] max-h-48 text-[15px] leading-relaxed"
            : "min-h-[44px] max-h-36 text-sm leading-relaxed",
        )}
      />

      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-2.5 border-t border-white/[0.06]",
          isHero ? "mt-3 pt-3" : "mt-2 pt-2",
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
                        ? "bg-[#8b5cf6]/20 text-violet-200 ring-1 ring-[#8b5cf6]/45 shadow-[0_0_14px_rgba(139,92,246,0.2)]"
                        : "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200",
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
                className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.02] px-2.5 py-1 text-[11px] font-medium text-zinc-300 transition-all hover:border-[#8b5cf6]/40 hover:bg-[#8b5cf6]/10 hover:text-violet-200"
              >
                <LayoutTemplate className="size-3 text-[#a78bfa]" />
                Templates
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-[11px] text-zinc-500">
            <span>Enter to send</span>
            <span className="hidden sm:inline">·</span>
            <span className="hidden sm:inline-flex items-center gap-1.5 font-mono text-[10px] text-emerald-300/90">
              <span className="size-1.5 rounded-full bg-emerald-400" />
              Free: {selectedModel}
            </span>
          </div>
        )}

        <div className="ml-auto flex items-center gap-2.5">
          {isHero && (
            <span className="hidden md:inline-flex items-center gap-1.5 font-mono text-[10px] text-zinc-500">
              <span className="size-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.7)]" />
              {selectedModel}
            </span>
          )}

          {isStreaming ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onStop}
              className="h-8 rounded-full border-red-500/40 bg-red-500/10 px-3.5 text-xs text-red-200 hover:bg-red-500/20"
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
              className="h-8 rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#6d28d9] px-4 text-xs font-medium text-white shadow-[0_0_20px_rgba(139,92,246,0.38)] transition-all hover:brightness-110 disabled:opacity-40"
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
              className="size-8 rounded-full bg-[#8b5cf6] text-white shadow-[0_0_16px_rgba(139,92,246,0.35)] transition-all hover:bg-[#7c3aed] disabled:opacity-35"
            >
              <ArrowUp className="size-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
