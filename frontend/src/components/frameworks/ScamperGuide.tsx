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
    <div className="border-b border-border bg-card/90 px-4 py-2.5 backdrop-blur-md sm:px-6">
      <div className="mx-auto flex max-w-3xl flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <Compass className="size-3.5 text-[var(--editorial-accent)]" />
            <span className="font-medium text-foreground">SCAMPER Lens</span>
            <Badge
              variant="outline"
              className="h-4 rounded-full border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] px-2 text-[10px] text-[var(--editorial-accent)]"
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
                    "flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] transition-colors",
                    selected
                      ? "border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] font-medium text-foreground"
                      : "border-border bg-secondary/50 text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span className="font-mono text-[var(--editorial-accent)]">
                    {item.key}
                  </span>
                  <span className="hidden sm:inline">{item.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-secondary/45 px-3 py-1.5 text-xs">
          <span className="text-muted-foreground">{current.question}</span>
          <Button
            type="button"
            size="sm"
            disabled={isStreaming}
            onClick={() => onApplyStep(current)}
            className="h-6 shrink-0 rounded-full bg-primary px-3 text-[11px] text-primary-foreground hover:opacity-90"
          >
            <Play className="mr-1 size-2.5" />
            Apply {current.title}
          </Button>
        </div>
      </div>
    </div>
  );
}
