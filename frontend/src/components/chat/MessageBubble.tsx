"use client";

import { Fragment } from "react";
import Link from "next/link";
import { Bot, Lightbulb, Loader2, Sparkles, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StreamingIndicator } from "@/components/chat/StreamingIndicator";
import { APP_NAME } from "@/lib/constants";
import type { Message } from "@/types";

interface MessageBubbleProps {
  message: Message;
  isStreamingHere?: boolean;
  canExtract?: boolean;
  isExtractingHere?: boolean;
  extractedNotice?: string | null;
  sessionIdeasHref?: string | null;
  onExtractIdeas?: (messageId: string) => void;
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded-[2px] border border-border bg-[#09090b] px-1 py-0.5 font-mono text-[12px] text-[#a78bfa]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function FormattedProse({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-zinc-200">
      {lines.map((line, idx) => {
        if (!line.trim()) {
          return <div key={idx} className="h-1" />;
        }
        return (
          <p key={idx} className="whitespace-pre-wrap break-words">
            {renderInlineFormatting(line)}
          </p>
        );
      })}
    </div>
  );
}

export function MessageBubble({
  message,
  isStreamingHere = false,
  canExtract = false,
  isExtractingHere = false,
  extractedNotice = null,
  sessionIdeasHref = null,
  onExtractIdeas,
}: MessageBubbleProps) {
  const isUser = message.role === "user";
  const modelUsed =
    typeof message.metadata?.model === "string" ? message.metadata.model : null;
  const fallbackUsed = Boolean(message.metadata?.fallback_used);

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="flex max-w-[82%] items-start gap-2.5 rounded-2xl rounded-tr-sm border border-white/[0.08] bg-[#171721]/90 px-4 py-3 shadow-[0_10px_30px_rgba(0,0,0,0.28)]">
          <div className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04]">
            <User className="size-3 text-zinc-400" />
          </div>
          <div className="min-w-0 flex-1 text-zinc-100">
            <FormattedProse content={message.content} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <Card className="rounded-2xl border-white/[0.06] bg-[#0e0e14]/75 shadow-none backdrop-blur-sm transition-colors hover:border-white/[0.1]">
      <CardContent className="flex items-start gap-3.5 p-4 sm:p-5">
        <div className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-[#8b5cf6]/35 bg-[#8b5cf6]/15 shadow-[0_0_16px_rgba(139,92,246,0.2)]">
          <Bot className="size-3.5 text-[#a78bfa]" />
        </div>

        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium tracking-wide text-[#c4b5fd]">
              {APP_NAME}
            </span>

            {modelUsed && !isStreamingHere && (
              <Badge
                variant="outline"
                className="h-4 rounded-full border-white/[0.08] bg-white/[0.03] px-2 font-mono text-[10px] text-zinc-400"
              >
                {modelUsed}
              </Badge>
            )}
          </div>

          {message.content ? (
            <FormattedProse content={message.content} />
          ) : null}

          {isStreamingHere && (
            <StreamingIndicator model={modelUsed} fallbackUsed={fallbackUsed} />
          )}

          {!isStreamingHere && canExtract && message.content && (
            <div className="flex flex-wrap items-center gap-2 pt-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isExtractingHere}
                onClick={() => onExtractIdeas?.(message.id)}
                className="h-7 gap-1.5 rounded-full border-white/[0.08] bg-white/[0.02] px-3 text-[11px] text-zinc-300 transition-colors hover:border-[#8b5cf6]/45 hover:bg-[#8b5cf6]/15 hover:text-white"
              >
                {isExtractingHere ? (
                  <Loader2 className="size-3 animate-spin text-[#a78bfa]" />
                ) : (
                  <Sparkles className="size-3 text-[#a78bfa]" />
                )}
                <span>{isExtractingHere ? "Extracting..." : "Extract Ideas"}</span>
              </Button>

              {extractedNotice && (
                <span className="text-[11px] text-[#c4b5fd]">{extractedNotice}</span>
              )}

              {extractedNotice && sessionIdeasHref && (
                <Link
                  href={sessionIdeasHref}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#8b5cf6]/40 bg-[#8b5cf6]/10 px-2.5 py-1 text-[11px] text-[#c4b5fd] transition-colors hover:bg-[#8b5cf6]/20"
                >
                  <Lightbulb className="size-3" />
                  <span>Open Board</span>
                </Link>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
