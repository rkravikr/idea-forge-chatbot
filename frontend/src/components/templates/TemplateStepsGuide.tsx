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
    <div className="border-b border-border bg-[#141418]/90 px-4 py-2.5 sm:px-6">
      <div className="mx-auto flex max-w-4xl flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <Sparkles className="size-3.5 text-[#a78bfa]" />
            <span className="font-medium text-foreground">{templateName}</span>
            <Badge
              variant="outline"
              className="h-4 rounded-[2px] border-[#8b5cf6]/40 bg-[#8b5cf6]/10 px-1.5 text-[10px] text-[#a78bfa]"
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
                  "rounded-[4px] border px-2 py-0.5 text-[11px] transition-colors",
                  step.step === current.step
                    ? "border-[#8b5cf6]/50 bg-[#8b5cf6]/20 font-medium text-foreground"
                    : "border-border bg-[#18181b] text-muted-foreground hover:text-foreground"
                )}
              >
                {step.step}. {step.title}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-border/80 bg-[#09090b]/70 px-3 py-1.5 text-xs">
          <span className="text-muted-foreground">{current.prompt}</span>
          <Button
            type="button"
            size="sm"
            disabled={isStreaming}
            onClick={() => onRunStep(current)}
            className="h-6 shrink-0 rounded-[4px] bg-[#8b5cf6] px-2.5 text-[11px] text-white hover:bg-[#7c3aed]"
          >
            <Play className="mr-1 size-2.5" />
            Run Step {current.step}
          </Button>
        </div>
      </div>
    </div>
  );
}
