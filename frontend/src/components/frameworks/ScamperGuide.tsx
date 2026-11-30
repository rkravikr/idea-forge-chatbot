"use client";

import { Compass, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SCAMPER_STEPS, type ScamperStepItem } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface ScamperGuideProps {
  activeKey: string;
  isStreaming: boolean;
  onSelectStep: (key: string) => void;
  onApplyStep: (step: ScamperStepItem) => void;
}

export function ScamperGuide({
  activeKey,
  isStreaming,
  onSelectStep,
  onApplyStep,
}: ScamperGuideProps) {
  const current =
    SCAMPER_STEPS.find((s) => s.key === activeKey.toUpperCase()) ??
    SCAMPER_STEPS[0];

  return (
    <div className="border-b border-border bg-[#141418]/95 px-4 py-2.5 sm:px-6">
      <div className="mx-auto flex max-w-4xl flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <Compass className="size-3.5 text-[#a78bfa]" />
            <span className="font-medium text-foreground">SCAMPER Lens</span>
            <Badge
              variant="outline"
              className="h-4 rounded-[2px] border-[#8b5cf6]/40 bg-[#8b5cf6]/10 px-1.5 text-[10px] text-[#a78bfa]"
            >
              Step {current.step}/7 · {current.title}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {SCAMPER_STEPS.map((item) => {
              const selected = item.key === current.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onSelectStep(item.key)}
                  title={`${item.title}: ${item.question}`}
                  className={cn(
                    "flex items-center gap-1 rounded-[4px] border px-2 py-0.5 text-[11px] transition-colors",
                    selected
                      ? "border-[#8b5cf6]/55 bg-[#8b5cf6]/20 font-medium text-foreground shadow-[0_0_10px_rgba(139,92,246,0.18)]"
                      : "border-border bg-[#18181b] text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span className="font-mono text-[#a78bfa]">{item.key}</span>
                  <span className="hidden sm:inline">{item.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-border/80 bg-[#09090b]/75 px-3 py-1.5 text-xs">
          <span className="text-muted-foreground">{current.question}</span>
          <Button
            type="button"
            size="sm"
            disabled={isStreaming}
            onClick={() => onApplyStep(current)}
            className="h-6 shrink-0 rounded-[4px] bg-[#8b5cf6] px-2.5 text-[11px] text-white hover:bg-[#7c3aed]"
          >
            <Play className="mr-1 size-2.5" />
            Apply {current.title}
          </Button>
        </div>
      </div>
    </div>
  );
}
