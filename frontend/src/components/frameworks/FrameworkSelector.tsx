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
  const activeLabel =
    value === "template"
      ? "Template"
      : FRAMEWORK_ITEMS.find((item) => item.id === value)?.label ?? "Freeform";

  return (
    <Select
      value={value}
      disabled={disabled}
      onValueChange={(next) => onChange(next as BrainstormMode)}
    >
      <SelectTrigger
        aria-label="Select brainstorming framework"
        className="h-8 w-auto min-w-[120px] rounded-full border-border/80 bg-secondary/65 px-3 text-xs font-medium text-foreground shadow-none transition-colors hover:border-foreground/20 hover:bg-secondary dark:bg-secondary/65 dark:hover:bg-secondary"
      >
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <Compass className="size-3.5 shrink-0 text-muted-foreground" />
          <SelectValue placeholder="Mode">{activeLabel}</SelectValue>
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
