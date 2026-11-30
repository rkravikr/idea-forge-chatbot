"use client";

import Link from "next/link";
import { Menu, Search, Settings, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { BackendStatusBadge } from "@/components/layout/BackendStatusBadge";
import { ModelSelector } from "@/components/layout/ModelSelector";
import { UserMenu } from "@/components/layout/UserMenu";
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
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-border bg-[#09090b]/95 px-3 sm:px-4 backdrop-blur-md">
      <div className="flex items-center gap-2.5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onOpenMobileSidebar}
          aria-label="Toggle navigation sidebar"
          className="h-8 w-8 rounded-[4px] border border-border bg-[#18181b] lg:hidden"
        >
          <Menu className="size-4" />
        </Button>

        <Link
          href="/chat"
          className="flex items-center gap-2.5 rounded-[4px] px-1 py-1 transition-colors hover:bg-[#18181b]"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-[4px] border border-[#8b5cf6]/40 bg-[#8b5cf6]/15 shadow-[0_0_12px_rgba(139,92,246,0.2)]">
            <Sparkles className="size-3.5 text-[#a78bfa]" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-foreground">
            {APP_NAME}
          </span>
        </Link>

        <Tooltip>
          <TooltipTrigger asChild>
            <Badge
              variant="outline"
              className="hidden sm:inline-flex h-5 rounded-[2px] border-border bg-[#18181b] px-1.5 text-[10px] font-mono uppercase tracking-wider text-muted-foreground"
            >
              Temp Name
            </Badge>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="text-xs">
            Working placeholder name — centralized for easy rebranding later.
          </TooltipContent>
        </Tooltip>
      </div>

      <div className="flex items-center gap-2">
        {onOpenCommandPalette && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onOpenCommandPalette}
            aria-label="Open command palette"
            className="hidden md:inline-flex h-8 items-center gap-2 rounded-[4px] border border-border bg-[#18181b] px-2.5 text-xs text-zinc-400 hover:bg-[#27272a] hover:text-zinc-200 glow-violet"
          >
            <Search className="size-3.5" />
            <span>Quick Jump</span>
            <kbd className="rounded-[2px] border border-border bg-[#09090b] px-1 font-mono text-[10px] text-zinc-400">
              Ctrl+K
            </kbd>
          </Button>
        )}
        <BackendStatusBadge />
        <ModelSelector />
        <Button
          asChild
          variant="ghost"
          size="icon"
          aria-label="Settings"
          className="hidden sm:inline-flex h-8 w-8 rounded-[4px] border border-border bg-[#18181b] hover:bg-[#27272a] glow-violet"
        >
          <Link href="/settings">
            <Settings className="size-3.5 text-muted-foreground" />
          </Link>
        </Button>
        <UserMenu />
      </div>
    </header>
  );
}
