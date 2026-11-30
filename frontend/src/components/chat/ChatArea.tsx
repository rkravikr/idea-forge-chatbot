"use client";

import { useEffect, useRef } from "react";
import { Compass, Layers, Loader2, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { FRAMEWORK_ITEMS, SCAMPER_STEPS, SIX_HATS } from "@/lib/constants";
import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { BrainstormMode, Message } from "@/types";

const STARTER_TOPICS = [
  {
    title: "Sustainable SaaS Product",
    prompt: "Brainstorm 5 B2B micro-SaaS products for automated carbon footprint tracking.",
    tag: "Product Ideas",
  },
  {
    title: "Developer Tooling Angle",
    prompt: "Generate 5 local-first developer workflow automations powered by open AI.",
    tag: "Startup Ideas",
  },
  {
    title: "Interactive Content Series",
    prompt: "Design a 5-part technical storytelling series for software engineers.",
    tag: "Content & Blog",
  },
];

interface ChatAreaProps {
  messages: Message[];
  isLoadingHistory: boolean;
  isStreaming: boolean;
  activeMode?: BrainstormMode;
  templateName?: string | null;
  canExtract?: boolean;
  extractingMessageId?: string | null;
  extractedMessageStatus?: Record<string, string>;
  sessionIdeasHref?: string | null;
  onExtractMessageIdeas?: (messageId: string) => void;
  onSelectStarter: (prompt: string) => void;
  onSelectMode?: (mode: BrainstormMode) => void;
  onOpenTemplates?: () => void;
}

export function ChatArea({
  messages,
  isLoadingHistory,
  isStreaming,
  activeMode = "freeform",
  templateName = null,
  canExtract = false,
  extractingMessageId = null,
  extractedMessageStatus = {},
  sessionIdeasHref = null,
  onExtractMessageIdeas,
  onSelectStarter,
  onSelectMode,
  onOpenTemplates,
}: ChatAreaProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isStreaming]);

  if (isLoadingHistory) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="size-4 animate-spin text-[#a78bfa]" />
          <span>Loading conversation history...</span>
        </div>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="mx-auto flex min-h-full w-full max-w-4xl flex-col justify-center space-y-6 px-4 py-6 sm:px-6">
        <div className="space-y-2.5">
          <div className="inline-flex items-center gap-2 rounded-[4px] border border-[#8b5cf6]/35 bg-[#8b5cf6]/10 px-2.5 py-1 text-xs text-[#a78bfa]">
            <Sparkles className="size-3.5" />
            <span>{APP_NAME} · Free-Only OpenRouter Brainstorming</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {templateName
              ? `Ready to brainstorm with ${templateName}`
              : "What are we brainstorming today?"}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {templateName
              ? "Run Step 1 from the guided template bar above or type your context below."
              : "Enter a topic below, pick a starter prompt, or launch from a structured brainstorming template."}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {STARTER_TOPICS.map((topic) => (
            <button
              key={topic.title}
              type="button"
              onClick={() => onSelectStarter(topic.prompt)}
              className="text-left"
            >
              <Card className="h-full rounded-[4px] border-border studio-surface glow-violet">
                <CardHeader className="space-y-2 p-4 pb-2">
                  <Badge
                    variant="outline"
                    className="w-fit rounded-[2px] border-border bg-[#18181b] px-1.5 py-0 text-[10px] text-zinc-400"
                  >
                    {topic.tag}
                  </Badge>
                  <CardTitle className="text-sm font-medium">{topic.title}</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0">
                  <CardDescription className="text-xs leading-relaxed text-muted-foreground">
                    {topic.prompt}
                  </CardDescription>
                </CardContent>
              </Card>
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Card className="flex h-full flex-col justify-between rounded-[4px] border-border bg-[#141417]">
            <CardHeader className="p-4 pb-2">
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-zinc-300">
                <span className="flex items-center gap-2">
                  <Compass className="size-3.5 text-[#a78bfa]" />
                  <span>Thinking Mode</span>
                </span>
                <span className="text-[10px] font-normal text-zinc-500">
                  {activeMode === "scamper"
                    ? `${SCAMPER_STEPS.length} steps`
                    : activeMode === "sixhats"
                      ? `${SIX_HATS.length} perspectives`
                      : activeMode === "shower"
                        ? "Temp 1.0"
                        : "Open-ended"}
                </span>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-1.5 p-4 pt-1">
              {FRAMEWORK_ITEMS.map((fw) => {
                const selected = activeMode === fw.id;
                return (
                  <button
                    key={fw.id}
                    type="button"
                    onClick={() => onSelectMode?.(fw.id)}
                    title={fw.description}
                    className={cn(
                      "rounded-[4px] border px-2.5 py-1.5 text-left text-[11px] transition-colors",
                      selected
                        ? "border-[#8b5cf6]/55 bg-[#8b5cf6]/20 font-medium text-foreground shadow-[0_0_10px_rgba(139,92,246,0.18)]"
                        : "border-border bg-[#1c1c1f] text-zinc-300 hover:border-[#8b5cf6]/35 hover:text-white"
                    )}
                  >
                    {fw.label}
                  </button>
                );
              })}
            </CardContent>
          </Card>

          {onOpenTemplates && (
            <Card className="flex h-full flex-col justify-between rounded-[4px] border-border bg-[#141417]">
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center gap-2 text-xs font-medium text-zinc-300">
                  <Layers className="size-3.5 text-[#a78bfa]" />
                  <span>Structured Templates</span>
                </div>
              </CardHeader>
              <CardContent className="flex items-center justify-between gap-3 p-4 pt-1">
                <span className="text-xs leading-relaxed text-muted-foreground">
                  Choose from 7 built-in presets or build your own custom template.
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={onOpenTemplates}
                  className="h-8 shrink-0 rounded-[4px] border-[#8b5cf6]/40 bg-[#8b5cf6]/10 px-3 text-xs text-[#a78bfa] hover:bg-[#8b5cf6]/20"
                >
                  Browse Templates
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 px-4 py-6 sm:px-6">
      {messages.map((msg, index) => {
        const isLastAssistant =
          isStreaming &&
          msg.role === "assistant" &&
          index === messages.length - 1;
        return (
          <MessageBubble
            key={msg.id}
            message={msg}
            isStreamingHere={isLastAssistant}
            canExtract={canExtract}
            isExtractingHere={extractingMessageId === msg.id}
            extractedNotice={extractedMessageStatus[msg.id] ?? null}
            sessionIdeasHref={sessionIdeasHref}
            onExtractIdeas={onExtractMessageIdeas}
          />
        );
      })}
      <div ref={bottomRef} />
    </div>
  );
}
