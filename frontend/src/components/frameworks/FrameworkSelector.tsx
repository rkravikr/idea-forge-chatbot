"use client";

import { Compass } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FRAMEWORK_ITEMS } from "@/lib/constants";
import type { BrainstormMode } from "@/types";

interface FrameworkSelectorProps {
  value: BrainstormMode;
  disabled?: boolean;
  onChange: (mode: BrainstormMode) => void;
}

export function FrameworkSelector({
  value,
  disabled = false,
  onChange,
}: FrameworkSelectorProps) {
  return (
    <Select
      value={value}
      disabled={disabled}
      onValueChange={(next) => onChange(next as BrainstormMode)}
    >
      <SelectTrigger
        aria-label="Select brainstorming framework"
        className="h-7 w-[170px] rounded-full border-border bg-card text-xs glow-violet"
      >
        <div className="flex items-center gap-1.5 truncate">
          <Compass className="size-3.5 shrink-0 text-[var(--editorial-accent)]" />
          <SelectValue placeholder="Mode" />
        </div>
      </SelectTrigger>
      <SelectContent className="rounded-xl border-border bg-popover text-popover-foreground">
        {FRAMEWORK_ITEMS.map((item) => (
          <SelectItem
            key={item.id}
            value={item.id}
            className="rounded-lg text-xs focus:bg-secondary"
          >
            <div className="flex flex-col">
              <span className="font-medium text-foreground">{item.label}</span>
              <span className="text-[10px] text-muted-foreground">
                {item.description}
              </span>
            </div>
          </SelectItem>
        ))}
        {value === "template" && (
          <SelectItem
            value="template"
            className="rounded-lg text-xs focus:bg-secondary"
          >
            Template Guided
          </SelectItem>
        )}
      </SelectContent>
    </Select>
  );
}
