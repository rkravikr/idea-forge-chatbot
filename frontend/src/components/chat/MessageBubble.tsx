"use client";

import { Link } from "@/lib/router";
import { Lightbulb, Loader2, Sparkles } from "lucide-react";
import { SpurMark } from "@/components/brand/SpurMark";
import { MarkdownContent } from "@/components/chat/MarkdownContent";
import { StreamingIndicator } from "@/components/chat/StreamingIndicator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useModels } from "@/hooks/useModels";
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

export function MessageBubble({
  message,
  isStreamingHere = false,
  canExtract = false,
  isExtractingHere = false,
  extractedNotice = null,
  sessionIdeasHref = null,
  onExtractIdeas,
}: MessageBubbleProps) {
  const { showModelDetails } = useModels();
  const isUser = message.role === "user";
  const modelUsed =
    typeof message.metadata?.model === "string"
      ? message.metadata.model
      : typeof message.metadata?.model_used === "string"
        ? message.metadata.model_used
        : null;
  const fallbackUsed = Boolean(message.metadata?.fallback_used);

  if (isUser) {
    return (
      <div className="flex justify-end py-1">
        <div className="max-w-[78%] rounded-3xl border border-border/75 bg-secondary px-5 py-3 shadow-2xs">
          <p className="whitespace-pre-wrap break-words text-[15.5px] leading-[1.68] text-foreground">
            {message.content}
          </p>
        </div>
      </div>
    );
  }

  return (
    <article className="flex items-start gap-4 py-2">
      <SpurMark variant="accent" size="sm" className="mt-0.5 shrink-0" />

      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-semibold tracking-tight text-foreground">
            {APP_NAME}
          </span>

          {showModelDetails && modelUsed && !isStreamingHere && (
            <Badge
              variant="outline"
              className="h-4 rounded-full border-border/75 bg-secondary/70 px-2 font-mono text-[10px] text-muted-foreground"
            >
              {modelUsed}
            </Badge>
          )}

          {fallbackUsed && !isStreamingHere && (
            <Badge
              variant="outline"
              title="Primary free model was rate-limited or unavailable; automatically switched to fallback."
              className="h-4 rounded-full border-amber-500/35 bg-amber-500/10 px-2 font-mono text-[10px] text-amber-700 dark:text-amber-300"
            >
              Fallback
            </Badge>
          )}
        </div>

        {message.content ? <MarkdownContent content={message.content} /> : null}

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
              className="h-7 gap-1.5 rounded-full border-border/80 bg-secondary/45 px-3 text-[11px] font-medium text-muted-foreground transition-colors hover:border-foreground/20 hover:bg-secondary hover:text-foreground"
            >
              {isExtractingHere ? (
                <Loader2 className="size-3 animate-spin" />
              ) : (
                <Sparkles className="size-3" />
              )}
              <span>{isExtractingHere ? "Extracting..." : "Extract Ideas"}</span>
            </Button>

            {extractedNotice && (
              <span className="text-[11px] text-foreground/80">
                {extractedNotice}
              </span>
            )}

            {extractedNotice && sessionIdeasHref && (
              <Link
                href={sessionIdeasHref}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-accent"
              >
                <Lightbulb className="size-3" />
                <span>Open Board</span>
              </Link>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
