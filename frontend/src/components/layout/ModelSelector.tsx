"use client";

import { Cpu } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useModels } from "@/hooks/useModels";

export function ModelSelector() {
  const { models, selectedModel, setSelectedModel } = useModels();

  return (
    <Select value={selectedModel} onValueChange={setSelectedModel}>
      <SelectTrigger
        aria-label="Select AI model"
        className="h-8 w-[170px] rounded-full border-border bg-card/85 px-3 text-xs text-foreground transition-colors hover:border-[var(--editorial-accent-border)] hover:bg-secondary/70 sm:w-[210px]"
      >
        <div className="flex items-center gap-2 truncate">
          <span className="size-1.5 shrink-0 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.55)]" />
          <Cpu className="size-3 shrink-0 text-[var(--editorial-accent)]" />
          <SelectValue placeholder="Free model" />
        </div>
      </SelectTrigger>
      <SelectContent className="max-w-[340px] rounded-xl border-border bg-popover text-popover-foreground">
        {models.map((model) => (
          <SelectItem
            key={model.id}
            value={model.id}
            className="rounded-lg text-xs focus:bg-secondary"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate">{model.name}</span>
              <div className="flex shrink-0 items-center gap-1">
                <Badge
                  variant="outline"
                  className="h-4 rounded-full border-emerald-500/35 bg-emerald-500/10 px-1.5 text-[9px] text-emerald-700 dark:text-emerald-300"
                >
                  FREE
                </Badge>
                <Badge
                  variant="outline"
                  className="h-4 rounded-full border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] px-1.5 text-[10px] text-[var(--editorial-accent)]"
                >
                  {model.tier}
                </Badge>
              </div>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
