"use client";

import Link from "next/link";
import { Menu, Search, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ModelSelector } from "@/components/layout/ModelSelector";
import { UserMenu } from "@/components/layout/UserMenu";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { APP_NAME } from "@/lib/constants";

interface HeaderProps {
  onOpenMobileSidebar?: () => void;
  onOpenCommandPalette?: () => void;
}

export function Header({
  onOpenMobileSidebar,
  onOpenCommandPalette,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-border bg-background/85 px-3 backdrop-blur-xl sm:px-5">
      <div className="flex items-center gap-2.5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onOpenMobileSidebar}
          aria-label="Toggle navigation sidebar"
          className="h-8 w-8 rounded-lg border border-border bg-card lg:hidden"
        >
          <Menu className="size-4" />
        </Button>

        <Link
          href="/chat"
          className="group flex items-center gap-2.5 rounded-lg px-1.5 py-1 transition-colors hover:bg-secondary/70"
        >
          <span className="flex size-7 items-center justify-center rounded-lg border border-border bg-card shadow-xs transition-colors group-hover:border-[var(--editorial-accent-border)]">
            <span className="size-2.5 rotate-45 rounded-[2px] bg-foreground transition-colors group-hover:bg-[var(--editorial-accent)]" />
          </span>
          <span className="font-serif text-xl font-medium tracking-tight text-foreground">
            {APP_NAME}
          </span>
        </Link>
      </div>

      <div className="flex items-center gap-2">
        {onOpenCommandPalette && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onOpenCommandPalette}
            aria-label="Open command palette"
            className="hidden h-8 items-center gap-2 rounded-full border border-border bg-card/85 px-3 text-xs text-muted-foreground transition-colors hover:border-[var(--editorial-accent-border)] hover:bg-secondary hover:text-foreground md:inline-flex"
          >
            <Search className="size-3.5" />
            <span>Quick Jump</span>
            <kbd className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              Ctrl+K
            </kbd>
          </Button>
        )}

        <ModelSelector />

        <ThemeToggle variant="icon" />

        <Button
          asChild
          variant="ghost"
          size="icon"
          aria-label="Settings"
          className="hidden h-8 w-8 rounded-full border border-border bg-card/80 text-muted-foreground hover:border-[var(--editorial-accent-border)] hover:bg-secondary hover:text-foreground sm:inline-flex"
        >
          <Link href="/settings">
            <Settings className="size-3.5" />
          </Link>
        </Button>

        <UserMenu />
      </div>
    </header>
  );
}
