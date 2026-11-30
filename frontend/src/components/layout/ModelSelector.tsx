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
        className="h-8 w-[195px] sm:w-[240px] rounded-[4px] border-border bg-[#18181b] text-xs glow-violet"
      >
        <div className="flex items-center gap-2 truncate">
          <Cpu className="size-3.5 shrink-0 text-[#a78bfa]" />
          <SelectValue placeholder="Select free model" />
        </div>
      </SelectTrigger>
      <SelectContent className="max-w-[340px] rounded-[4px] border-border bg-[#18181b]">
        {models.map((model) => (
          <SelectItem
            key={model.id}
            value={model.id}
            className="rounded-[2px] text-xs focus:bg-[#27272a]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate">{model.name}</span>
              <div className="flex shrink-0 items-center gap-1">
                <Badge
                  variant="outline"
                  className="h-4 rounded-[2px] border-emerald-500/35 bg-emerald-500/10 px-1 text-[9px] text-emerald-300"
                >
                  FREE
                </Badge>
                <Badge
                  variant="outline"
                  className="h-4 rounded-[2px] border-[#8b5cf6]/40 bg-[#8b5cf6]/10 px-1 text-[10px] text-[#a78bfa]"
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
