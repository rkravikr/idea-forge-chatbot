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
          <Palette className="size-3.5 text-foreground" />
          Appearance & Theme
        </CardTitle>
        <CardDescription className="text-xs">
          Switch cleanly between Daylight Minimal (Light) and Matte Obsidian
          (Dark).
        </CardDescription>
      </CardHeader>

      <CardContent className="grid gap-3 p-4 pt-2 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setTheme("light")}
          className={cn(
            "flex items-center justify-between rounded-xl border p-3.5 text-left transition-all",
            theme === "light"
              ? "border-foreground/30 bg-secondary shadow-2xs"
              : "border-border bg-secondary/45 hover:border-foreground/20"
          )}
        >
          <div className="flex items-center gap-3">
            <span className="flex size-8 items-center justify-center rounded-lg border border-[#e5e5ea] bg-[#ffffff] text-[#0d0d12]">
              <Sun className="size-4 text-[#0d0d12]" />
            </span>
            <div>
              <div className="text-xs font-semibold text-foreground">
                Daylight Minimal (Light)
              </div>
              <div className="font-mono text-[10px] text-muted-foreground">
                #ffffff · Monochrome Ink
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
              ? "border-foreground/30 bg-secondary shadow-2xs"
              : "border-border bg-secondary/45 hover:border-foreground/20"
          )}
        >
          <div className="flex items-center gap-3">
            <span className="flex size-8 items-center justify-center rounded-lg border border-white/15 bg-[#0f0f12] text-[#f4f4f6]">
              <Moon className="size-4 text-[#f4f4f6]" />
            </span>
            <div>
              <div className="text-xs font-semibold text-foreground">
                Matte Obsidian (Dark)
              </div>
              <div className="font-mono text-[10px] text-muted-foreground">
                #0f0f12 · Matte Obsidian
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
