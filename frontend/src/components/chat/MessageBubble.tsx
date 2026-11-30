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
          className="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[12px] text-[var(--editorial-accent)]"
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
    <div className="space-y-1.5 text-[15px] leading-relaxed text-foreground/90">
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
        <div className="flex max-w-[82%] items-start gap-2.5 rounded-2xl rounded-tr-sm border border-border bg-secondary/85 px-4 py-3 shadow-2xs">
          <div className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-card">
            <User className="size-3 text-muted-foreground" />
          </div>
          <div className="min-w-0 flex-1">
            <FormattedProse content={message.content} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <Card className="rounded-2xl border-border bg-card shadow-2xs transition-colors hover:border-[var(--editorial-accent-border)]">
      <CardContent className="flex items-start gap-3.5 p-4 sm:p-5">
        <div className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)]">
          <Bot className="size-3.5 text-[var(--editorial-accent)]" />
        </div>

        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-serif text-base font-medium tracking-tight text-foreground">
              {APP_NAME}
            </span>

            {modelUsed && !isStreamingHere && (
              <Badge
                variant="outline"
                className="h-4 rounded-full border-border bg-secondary/80 px-2 font-mono text-[10px] text-muted-foreground"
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
                className="h-7 gap-1.5 rounded-full border-border bg-secondary/60 px-3 text-[11px] text-foreground transition-colors hover:border-[var(--editorial-accent-border)] hover:bg-[var(--editorial-accent-soft)]"
              >
                {isExtractingHere ? (
                  <Loader2 className="size-3 animate-spin text-[var(--editorial-accent)]" />
                ) : (
                  <Sparkles className="size-3 text-[var(--editorial-accent)]" />
                )}
                <span>{isExtractingHere ? "Extracting..." : "Extract Ideas"}</span>
              </Button>

              {extractedNotice && (
                <span className="text-[11px] text-[var(--editorial-accent)]">
                  {extractedNotice}
                </span>
              )}

              {extractedNotice && sessionIdeasHref && (
                <Link
                  href={sessionIdeasHref}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] px-2.5 py-1 text-[11px] text-[var(--editorial-accent)] transition-colors hover:opacity-85"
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
