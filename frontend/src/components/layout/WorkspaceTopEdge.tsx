"use client";

import { Menu, Search } from "lucide-react";
import { useWorkspaceChrome } from "@/components/layout/DashboardShell";
import { Button } from "@/components/ui/button";

/**
 * Unified top-right Quick Jump (Ctrl+K) command trigger.
 */
export function QuickJumpButton() {
  const { openCommandPalette } = useWorkspaceChrome();

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={openCommandPalette}
      aria-label="Open command palette"
      className="h-8 items-center gap-2 rounded-full border border-border/80 bg-transparent px-3 text-xs text-muted-foreground transition-colors hover:bg-secondary/75 hover:text-foreground"
    >
      <Search className="size-3.5" />
      <span className="hidden sm:inline">Quick Jump</span>
      <kbd className="hidden rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline">
        Ctrl+K
      </kbd>
    </Button>
  );
}

/**
 * Minimal top-edge controls for views without a session workspace bar (e.g.
 * empty Chat home and Settings), preserving full canvas stillness.
 */
export function WorkspaceTopEdge() {
  const { openMobileSidebar } = useWorkspaceChrome();

  return (
    <div className="flex h-14 shrink-0 items-center justify-between px-4 sm:px-6">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={openMobileSidebar}
        aria-label="Toggle navigation sidebar"
        className="h-9 w-9 rounded-xl border border-border bg-card lg:hidden"
      >
        <Menu className="size-4" />
      </Button>

      <div className="ml-auto">
        <QuickJumpButton />
      </div>
    </div>
  );
}
