"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme/ThemeProvider";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  variant?: "icon" | "pill";
  className?: string;
}

export function ThemeToggle({ variant = "icon", className }: ThemeToggleProps) {
  const { isDark, setTheme } = useTheme();
  const showLabels = variant === "pill";

  return (
    <div
      role="group"
      aria-label="Color theme"
      className={cn(
        "inline-flex h-8 items-center gap-0.5 rounded-full border border-border bg-secondary/75 p-0.5 shadow-2xs",
        className
      )}
    >
      <button
        type="button"
        onClick={() => setTheme("light")}
        aria-label="Light theme"
        aria-pressed={!isDark}
        title="Daylight Minimal (Light)"
        className={cn(
          "inline-flex h-6.5 items-center gap-1 rounded-full text-[11px] font-medium transition-all",
          showLabels ? "px-2.5" : "w-6.5 justify-center",
          !isDark
            ? "bg-card text-foreground shadow-xs ring-1 ring-border"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <Sun
          className={cn(
            "size-3",
            !isDark ? "text-[var(--editorial-accent)]" : ""
          )}
        />
        {showLabels && <span>Light</span>}
      </button>

      <button
        type="button"
        onClick={() => setTheme("dark")}
        aria-label="Dark theme"
        aria-pressed={isDark}
        title="Matte Obsidian (Dark)"
        className={cn(
          "inline-flex h-6.5 items-center gap-1 rounded-full text-[11px] font-medium transition-all",
          showLabels ? "px-2.5" : "w-6.5 justify-center",
          isDark
            ? "bg-card text-foreground shadow-xs ring-1 ring-border"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <Moon
          className={cn(
            "size-3",
            isDark ? "text-[var(--editorial-accent)]" : ""
          )}
        />
        {showLabels && <span>Dark</span>}
      </button>
    </div>
  );
}
