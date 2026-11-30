"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme/ThemeProvider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  variant?: "icon" | "pill";
  className?: string;
}

export function ThemeToggle({ variant = "icon", className }: ThemeToggleProps) {
  const { isDark, toggleTheme } = useTheme();
  const label = isDark ? "Switch to light theme" : "Switch to dark theme";

  if (variant === "pill") {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={toggleTheme}
        aria-label={label}
        title={label}
        className={cn(
          "h-8 gap-1.5 rounded-full border border-border bg-card/85 px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
          className
        )}
      >
        {isDark ? (
          <>
            <Sun className="size-3.5 text-[var(--editorial-accent)]" />
            <span>Light</span>
          </>
        ) : (
          <>
            <Moon className="size-3.5 text-[var(--editorial-accent)]" />
            <span>Dark</span>
          </>
        )}
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={cn(
        "h-8 w-8 rounded-full border border-border bg-card/80 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground",
        className
      )}
    >
      {isDark ? (
        <Sun className="size-3.5 text-[var(--editorial-accent)]" />
      ) : (
        <Moon className="size-3.5 text-muted-foreground" />
      )}
    </Button>
  );
}
