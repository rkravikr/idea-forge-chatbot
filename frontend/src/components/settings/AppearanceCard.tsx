"use client";

import { Moon, Palette, Sun } from "lucide-react";
import { useTheme } from "@/components/theme/ThemeProvider";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function AppearanceCard() {
  const { theme, setTheme } = useTheme();

  return (
    <Card className="rounded-2xl border-border studio-surface">
      <CardHeader className="p-4 pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-medium">
          <Palette className="size-3.5 text-[var(--editorial-accent)]" />
          Appearance & Theme
        </CardTitle>
        <CardDescription className="text-xs">
          Switch cleanly between Warm Alabaster Paper (Light) and Calm Charcoal
          Obsidian (Dark).
        </CardDescription>
      </CardHeader>

      <CardContent className="grid gap-3 p-4 pt-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setTheme("light")}
          className={cn(
            "flex items-center justify-between rounded-xl border p-3.5 text-left transition-all",
            theme === "light"
              ? "border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] shadow-2xs"
              : "border-border bg-secondary/45 hover:border-[var(--editorial-accent-border)]"
          )}
        >
          <div className="flex items-center gap-3">
            <span className="flex size-8 items-center justify-center rounded-lg border border-[#e5dfd5] bg-[#f8f6f2] text-[#171615]">
              <Sun className="size-4 text-[#b86843]" />
            </span>
            <div>
              <div className="text-xs font-medium text-foreground">
                Warm Paper (Light)
              </div>
              <div className="font-mono text-[10px] text-muted-foreground">
                #f8f6f2 · Terracotta ink
              </div>
            </div>
          </div>
          {theme === "light" && (
            <span className="rounded-full bg-primary px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-primary-foreground">
              Active
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setTheme("dark")}
          className={cn(
            "flex items-center justify-between rounded-xl border p-3.5 text-left transition-all",
            theme === "dark"
              ? "border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] shadow-2xs"
              : "border-border bg-secondary/45 hover:border-[var(--editorial-accent-border)]"
          )}
        >
          <div className="flex items-center gap-3">
            <span className="flex size-8 items-center justify-center rounded-lg border border-white/10 bg-[#0c0c0b] text-[#f4f1ea]">
              <Moon className="size-4 text-[#d98a63]" />
            </span>
            <div>
              <div className="text-xs font-medium text-foreground">
                Warm Obsidian (Dark)
              </div>
              <div className="font-mono text-[10px] text-muted-foreground">
                #0c0c0b · Copper ink
              </div>
            </div>
          </div>
          {theme === "dark" && (
            <span className="rounded-full bg-primary px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-primary-foreground">
              Active
            </span>
          )}
        </button>
      </CardContent>
    </Card>
  );
}
