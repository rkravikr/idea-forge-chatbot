"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme/ThemeProvider";
import { cn } from "@/lib/utils";

/**
 * Clean Appearance & Theme selector for the Personalization settings section.
 */
export function AppearanceCard() {
  const { theme, setTheme } = useTheme();

  return (
    <section className="space-y-3">
      <div className="space-y-0.5">
        <h2 className="text-sm font-semibold text-foreground">Appearance</h2>
        <p className="text-xs text-muted-foreground">
          Choose between Matte Obsidian (Dark) and Daylight Minimal (Light).
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setTheme("light")}
          className={cn(
            "flex items-center justify-between rounded-xl border p-3.5 text-left transition-colors",
            theme === "light"
              ? "border-foreground/30 bg-secondary"
              : "border-border bg-card/60 hover:border-foreground/20"
          )}
        >
          <div className="flex items-center gap-3">
            <span className="flex size-8 items-center justify-center rounded-lg border border-[#e5e5ea] bg-[#ffffff] text-[#0d0d12]">
              <Sun className="size-4" />
            </span>
            <div>
              <div className="text-[13px] font-medium text-foreground">
                Daylight Minimal
              </div>
              <div className="text-[11px] text-muted-foreground">Light theme</div>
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
            "flex items-center justify-between rounded-xl border p-3.5 text-left transition-colors",
            theme === "dark"
              ? "border-foreground/30 bg-secondary"
              : "border-border bg-card/60 hover:border-foreground/20"
          )}
        >
          <div className="flex items-center gap-3">
            <span className="flex size-8 items-center justify-center rounded-lg border border-white/15 bg-[#0f0f12] text-[#f4f4f6]">
              <Moon className="size-4" />
            </span>
            <div>
              <div className="text-[13px] font-medium text-foreground">
                Matte Obsidian
              </div>
              <div className="text-[11px] text-muted-foreground">Dark theme</div>
            </div>
          </div>
          {theme === "dark" && (
            <span className="rounded-full bg-primary px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-primary-foreground">
              Active
            </span>
          )}
        </button>
      </div>
    </section>
  );
}
