"use client";

import { ArrowRight, Layers, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Template } from "@/types";

interface TemplateCardProps {
  template: Template;
  isBusy?: boolean;
  onSelect: (template: Template) => void;
  onDelete?: (template: Template) => void;
}

export function TemplateCard({
  template,
  isBusy = false,
  onSelect,
  onDelete,
}: TemplateCardProps) {
  const stepCount = template.steps?.length ?? 0;

  return (
    <Card className="flex flex-col justify-between rounded-[4px] border-border studio-surface glow-violet">
      <div>
        <CardHeader className="space-y-2 p-4 pb-2">
          <div className="flex items-center justify-between gap-2">
            <Badge
              variant="outline"
              className="rounded-[2px] border-border bg-[#18181b] px-1.5 py-0 text-[10px] capitalize text-zinc-400"
            >
              {template.category ?? "general"}
            </Badge>
            <Badge
              variant="outline"
              className={
                template.is_built_in
                  ? "rounded-[2px] border-[#8b5cf6]/40 bg-[#8b5cf6]/10 px-1.5 py-0 text-[10px] text-[#a78bfa]"
                  : "rounded-[2px] border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0 text-[10px] text-emerald-300"
              }
            >
              {template.is_built_in ? "Built-in" : "Custom"}
            </Badge>
          </div>
          <CardTitle className="text-sm font-medium text-foreground">
            {template.name}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-2 p-4 pt-0">
          <CardDescription className="text-xs leading-relaxed text-muted-foreground">
            {template.description || "Custom brainstorming system prompt."}
          </CardDescription>
          {stepCount > 0 && (
            <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
              <Layers className="size-3 text-[#a78bfa]" />
              <span>{stepCount} guided steps</span>
            </div>
          )}
        </CardContent>
      </div>

      <CardFooter className="flex items-center justify-between gap-2 border-t border-border/70 p-3">
        <Button
          type="button"
          size="sm"
          disabled={isBusy}
          onClick={() => onSelect(template)}
          className="h-7 flex-1 rounded-[4px] bg-[#8b5cf6] text-xs text-white hover:bg-[#7c3aed]"
        >
          Use Template
          <ArrowRight className="ml-1.5 size-3" />
        </Button>

        {!template.is_built_in && onDelete && (
          <Button
            type="button"
            size="icon"
            variant="outline"
            disabled={isBusy}
            onClick={() => onDelete(template)}
            aria-label={`Delete custom template ${template.name}`}
            className="h-7 w-7 shrink-0 rounded-[4px] border-border bg-[#18181b] text-red-300 hover:bg-red-500/10"
          >
            <Trash2 className="size-3.5" />
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
