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
    <Card className="flex flex-col justify-between rounded-2xl border-border studio-surface transition-colors hover:border-foreground/20">
      <div>
        <CardHeader className="space-y-2 p-4 pb-2">
          <div className="flex items-center justify-between gap-2">
            <Badge
              variant="outline"
              className="rounded-full border-border bg-secondary px-2 py-0 text-[10px] capitalize text-muted-foreground"
            >
              {template.category ?? "general"}
            </Badge>
            <Badge
              variant="outline"
              className={
                template.is_built_in
                  ? "rounded-full border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] px-2 py-0 text-[10px] text-[var(--editorial-accent)]"
                  : "rounded-full border-emerald-500/35 bg-emerald-500/10 px-2 py-0 text-[10px] text-emerald-700 dark:text-emerald-300"
              }
            >
              {template.is_built_in ? "Built-in" : "Custom"}
            </Badge>
          </div>
          <CardTitle className="font-display text-base font-semibold text-foreground">
            {template.name}
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-2 p-4 pt-0">
          <CardDescription className="text-xs leading-relaxed text-muted-foreground">
            {template.description || "Custom brainstorming system prompt."}
          </CardDescription>
          {stepCount > 0 && (
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Layers className="size-3 text-[var(--editorial-accent)]" />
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
          className="h-7 flex-1 rounded-full bg-primary text-xs text-primary-foreground hover:opacity-90"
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
            className="h-7 w-7 shrink-0 rounded-full border-border bg-card text-red-600 hover:bg-red-500/10 dark:text-red-300"
          >
            <Trash2 className="size-3.5" />
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
