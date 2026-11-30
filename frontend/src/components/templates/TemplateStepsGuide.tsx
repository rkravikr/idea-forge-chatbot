"use client";

import { Play, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { TemplateStep } from "@/types";

interface TemplateStepsGuideProps {
  templateName: string;
  steps: TemplateStep[];
  activeStep: number;
  isStreaming: boolean;
  onSelectStep: (step: number) => void;
  onRunStep: (step: TemplateStep) => void;
}

export function TemplateStepsGuide({
  templateName,
  steps,
  activeStep,
  isStreaming,
  onSelectStep,
  onRunStep,
}: TemplateStepsGuideProps) {
  const current = steps.find((s) => s.step === activeStep) ?? steps[0];
  if (!current) return null;

  return (
    <div className="border-b border-border bg-card/90 px-4 py-2.5 backdrop-blur-md sm:px-6">
      <div className="mx-auto flex max-w-3xl flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <Sparkles className="size-3.5 text-[var(--editorial-accent)]" />
            <span className="font-medium text-foreground">{templateName}</span>
            <Badge
              variant="outline"
              className="h-4 rounded-full border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] px-2 text-[10px] text-[var(--editorial-accent)]"
            >
              Step {current.step}/{steps.length}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {steps.map((step) => (
              <button
                key={step.step}
                type="button"
                onClick={() => onSelectStep(step.step)}
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-[11px] transition-colors",
                  step.step === current.step
                    ? "border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] font-medium text-foreground"
                    : "border-border bg-secondary/50 text-muted-foreground hover:text-foreground"
                )}
              >
                {step.step}. {step.title}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-secondary/45 px-3 py-1.5 text-xs">
          <span className="text-muted-foreground">{current.prompt}</span>
          <Button
            type="button"
            size="sm"
            disabled={isStreaming}
            onClick={() => onRunStep(current)}
            className="h-6 shrink-0 rounded-full bg-primary px-3 text-[11px] text-primary-foreground hover:opacity-90"
          >
            <Play className="mr-1 size-2.5" />
            Run Step {current.step}
          </Button>
        </div>
      </div>
    </div>
  );
}
