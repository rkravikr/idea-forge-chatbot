"use client";

import { PanelLeft } from "lucide-react";
import { useWorkspaceChrome } from "@/components/layout/DashboardShell";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Mobile drawer toggle for <lg viewports (desktop keeps the 56px compact rail).
 */
export function SidebarToggleButton({ className }: { className?: string }) {
  const { openMobileSidebar } = useWorkspaceChrome();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={openMobileSidebar}
      aria-label="Open navigation sidebar"
      className={cn(
        "h-8 w-8 shrink-0 rounded-md border border-border/80 bg-transparent text-muted-foreground hover:bg-secondary hover:text-foreground lg:hidden",
        className
      )}
    >
      <PanelLeft className="size-4" />
    </Button>
  );
}

/**
 * Minimal mobile-only top bar for views without a session workspace bar (e.g.
 * empty Chat home and Settings), preserving full canvas stillness on desktop.
 */
export function WorkspaceTopEdge() {
  return (
    <div className="flex h-12 shrink-0 items-center px-4 sm:px-6 lg:hidden">
      <SidebarToggleButton />
    </div>
  );
}
