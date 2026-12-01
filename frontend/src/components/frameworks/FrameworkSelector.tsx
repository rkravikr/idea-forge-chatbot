"use client";

import {
  Check,
  ChevronDown,
  Compass,
  Hexagon,
  Layers,
  LayoutTemplate,
  Zap,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FRAMEWORK_ITEMS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { BrainstormMode } from "@/types";

interface FrameworkSelectorProps {
  value: BrainstormMode;
  disabled?: boolean;
  onChange: (mode: BrainstormMode) => void;
}

const MODE_ICONS: Record<
  BrainstormMode,
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  freeform: Compass,
  scamper: Layers,
  sixhats: Hexagon,
  shower: Zap,
  template: LayoutTemplate,
};

/**
 * Popover mode picker positioned cleanly above the composer bar with generous
 * padding, mode icons, clear hierarchy, and active checkmark feedback.
 */
export function FrameworkSelector({
  value,
  disabled = false,
  onChange,
}: FrameworkSelectorProps) {
  const activeItem = FRAMEWORK_ITEMS.find((item) => item.id === value);
  const activeLabel =
    value === "template" ? "Template" : (activeItem?.label ?? "Freeform");
  const ActiveIcon = MODE_ICONS[value] ?? Compass;

  const options: Array<{
    id: BrainstormMode;
    label: string;
    description: string;
  }> = [
    ...FRAMEWORK_ITEMS,
    ...(value === "template"
      ? [
          {
            id: "template" as const,
            label: "Template Guided",
            description: "Structured step-by-step template prompt",
          },
        ]
      : []),
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={disabled}>
        <button
          type="button"
          disabled={disabled}
          aria-label="Select brainstorming framework"
          className="group inline-flex h-8 items-center gap-2 rounded-full border border-border/80 bg-secondary/65 px-3 text-xs font-medium text-foreground shadow-none outline-none transition-colors hover:border-foreground/20 hover:bg-secondary focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50"
        >
          <ActiveIcon
            className="size-3.5 shrink-0 text-muted-foreground"
            strokeWidth={1.9}
          />
          <span className="whitespace-nowrap">{activeLabel}</span>
          <ChevronDown className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-150 group-data-[state=open]:rotate-180" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        side="top"
        align="end"
        sideOffset={10}
        className="w-[304px] rounded-2xl border border-border bg-popover/95 p-2 text-popover-foreground shadow-2xl backdrop-blur-xl"
      >
        <DropdownMenuLabel className="px-2.5 pt-1 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          Thinking Mode
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="mx-1 mb-1.5" />

        <div className="space-y-1">
          {options.map((item) => {
            const Icon = MODE_ICONS[item.id] ?? Compass;
            const isSelected = value === item.id;
            return (
              <DropdownMenuItem
                key={item.id}
                onSelect={() => onChange(item.id)}
                className={cn(
                  "cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2.5 outline-none transition-colors",
                  isSelected
                    ? "bg-secondary/85 text-foreground focus:bg-secondary"
                    : "text-foreground/90 focus:bg-secondary/65"
                )}
              >
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg border transition-colors",
                    isSelected
                      ? "border-foreground/20 bg-background text-foreground shadow-2xs"
                      : "border-border/75 bg-secondary/55 text-muted-foreground"
                  )}
                >
                  <Icon className="size-4" strokeWidth={1.85} />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold leading-tight text-foreground">
                    {item.label}
                  </div>
                  <div className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                    {item.description}
                  </div>
                </div>

                {isSelected && (
                  <Check
                    className="size-4 shrink-0 text-foreground"
                    strokeWidth={2.2}
                  />
                )}
              </DropdownMenuItem>
            );
          })}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
