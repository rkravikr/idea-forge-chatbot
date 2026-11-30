"use client";

import { Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SIX_HATS, type ThinkingHatItem } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface SixHatsGuideProps {
  activeHatId: string;
  isStreaming: boolean;
  onSelectHat: (hatId: string) => void;
  onApplyHat: (hat: ThinkingHatItem) => void;
}

export function SixHatsGuide({
  activeHatId,
  isStreaming,
  onSelectHat,
  onApplyHat,
}: SixHatsGuideProps) {
  const current =
    SIX_HATS.find((h) => h.id === activeHatId.toLowerCase()) ?? SIX_HATS[0];

  return (
    <div className="border-b border-border bg-card/90 px-4 py-2.5 backdrop-blur-md sm:px-6">
      <div className="mx-auto flex max-w-3xl flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <span className={cn("size-2.5 rounded-full", current.dotClass)} />
            <span className="font-medium text-foreground">Six Thinking Hats</span>
            <Badge
              variant="outline"
              className="h-4 rounded-full border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] px-2 text-[10px] text-[var(--editorial-accent)]"
            >
              {current.name} · Temp {current.temperature}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {SIX_HATS.map((hat) => {
              const selected = hat.id === current.id;
              return (
                <button
                  key={hat.id}
                  type="button"
                  onClick={() => onSelectHat(hat.id)}
                  title={hat.focus}
                  className={cn(
                    "flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] transition-colors",
                    selected
                      ? "border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] font-medium text-foreground"
                      : "border-border bg-secondary/50 text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span className={cn("size-2 rounded-full", hat.dotClass)} />
                  <span>{hat.name.replace(" Hat", "")}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-secondary/45 px-3 py-1.5 text-xs">
          <span className="text-muted-foreground">
            <strong className="font-medium text-foreground">
              {current.focus}:
            </strong>{" "}
            {current.prompt}
          </span>
          <Button
            type="button"
            size="sm"
            disabled={isStreaming}
            onClick={() => onApplyHat(current)}
            className="h-6 shrink-0 rounded-full bg-primary px-3 text-[11px] text-primary-foreground hover:opacity-90"
          >
            <Play className="mr-1 size-2.5" />
            Think ({current.name.replace(" Hat", "")})
          </Button>
        </div>
      </div>
    </div>
  );
}
