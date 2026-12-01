"use client";

import { Check, Cpu, RefreshCw, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useModels } from "@/hooks/useModels";
import { cn } from "@/lib/utils";

export function OpenRouterModelsCard() {
  const { models, selectedModel, setSelectedModel, status, isLoading, refreshModels } =
    useModels();

  return (
    <Card className="rounded-2xl border-border studio-surface">
      <CardHeader className="p-4 pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Cpu className="size-4 text-[var(--editorial-accent)]" />
              Verified OpenRouter Free Pool
            </CardTitle>
            <CardDescription className="text-xs">
              {status
                ? `${status.detail} Click any model below to set it as your default.`
                : "Strict $0/$0 free-only enforcement enabled. Click any model to select."}
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="h-6 gap-1 rounded-full border-emerald-500/40 bg-emerald-500/10 px-2.5 text-[10px] text-emerald-700 dark:text-emerald-300"
            >
              <ShieldCheck className="size-3" />
              Free-Only Active
            </Badge>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoading}
              onClick={() => void refreshModels()}
              className="h-6 rounded-full border-border bg-card px-2.5 text-[11px]"
            >
              <RefreshCw
                className={`mr-1 size-3 ${isLoading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-2 p-4 pt-2">
        {models.map((model) => {
          const isSelected = selectedModel === model.id;
          return (
            <button
              key={model.id}
              type="button"
              onClick={() => setSelectedModel(model.id)}
              className={cn(
                "flex w-full flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors",
                isSelected
                  ? "border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] shadow-2xs"
                  : "border-border bg-secondary/45 hover:border-[var(--editorial-accent-border)]"
              )}
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 font-semibold text-foreground">
                  <span>{model.name}</span>
                  {isSelected && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-primary-foreground">
                      <Check className="size-2.5" />
                      Active
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {model.summary}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <code className="hidden font-mono text-[11px] text-muted-foreground sm:inline">
                  {model.id}
                </code>
                <Badge
                  variant="outline"
                  className="h-5 rounded-full border-emerald-500/35 bg-emerald-500/10 px-2 text-[10px] text-emerald-700 dark:text-emerald-300"
                >
                  $0
                </Badge>
                <Badge
                  variant="outline"
                  className="h-5 rounded-full border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] px-2 text-[10px] text-[var(--editorial-accent)]"
                >
                  {model.tier}
                </Badge>
              </div>
            </button>
          );
        })}
      </CardContent>
    </Card>
  );
}
