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
    <div className="border-b border-border bg-[#141418]/95 px-4 py-2.5 sm:px-6">
      <div className="mx-auto flex max-w-4xl flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <span className={cn("size-2.5 rounded-full", current.dotClass)} />
            <span className="font-medium text-foreground">Six Thinking Hats</span>
            <Badge
              variant="outline"
              className="h-4 rounded-[2px] border-[#8b5cf6]/40 bg-[#8b5cf6]/10 px-1.5 text-[10px] text-[#a78bfa]"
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
                    "flex items-center gap-1.5 rounded-[4px] border px-2 py-0.5 text-[11px] transition-colors",
                    selected
                      ? "border-[#8b5cf6]/55 bg-[#8b5cf6]/20 font-medium text-foreground shadow-[0_0_10px_rgba(139,92,246,0.18)]"
                      : "border-border bg-[#18181b] text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span className={cn("size-2 rounded-full", hat.dotClass)} />
                  <span>{hat.name.replace(" Hat", "")}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-border/80 bg-[#09090b]/75 px-3 py-1.5 text-xs">
          <span className="text-muted-foreground">
            <strong className="font-medium text-zinc-200">{current.focus}:</strong>{" "}
            {current.prompt}
          </span>
          <Button
            type="button"
            size="sm"
            disabled={isStreaming}
            onClick={() => onApplyHat(current)}
            className="h-6 shrink-0 rounded-[4px] bg-[#8b5cf6] px-2.5 text-[11px] text-white hover:bg-[#7c3aed]"
          >
            <Play className="mr-1 size-2.5" />
            Think ({current.name.replace(" Hat", "")})
          </Button>
        </div>
      </div>
    </div>
  );
}
