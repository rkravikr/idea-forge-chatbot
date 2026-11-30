"use client";

import Link from "next/link";
import { Menu, Search, Settings, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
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
    <header className="sticky top-0 z-30 flex h-13 shrink-0 items-center justify-between border-b border-white/[0.06] bg-[#07070a]/85 px-3 backdrop-blur-xl sm:px-5">
      <div className="flex items-center gap-2.5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onOpenMobileSidebar}
          aria-label="Toggle navigation sidebar"
          className="h-8 w-8 rounded-lg border border-white/[0.08] bg-white/[0.03] lg:hidden"
        >
          <Menu className="size-4" />
        </Button>

        <Link
          href="/chat"
          className="group flex items-center gap-2.5 rounded-lg px-1.5 py-1 transition-colors hover:bg-white/[0.04]"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#8b5cf6]/45 bg-gradient-to-br from-[#8b5cf6]/25 to-cyan-500/10 shadow-[0_0_18px_rgba(139,92,246,0.28)] transition-shadow group-hover:shadow-[0_0_24px_rgba(139,92,246,0.45)]">
            <Sparkles className="size-3.5 text-[#c4b5fd]" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-zinc-100">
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
            className="hidden h-8 items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 text-xs text-zinc-400 transition-colors hover:border-[#8b5cf6]/40 hover:bg-white/[0.06] hover:text-zinc-100 md:inline-flex"
          >
            <Search className="size-3.5 text-zinc-500" />
            <span>Quick Jump</span>
            <kbd className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
              Ctrl+K
            </kbd>
          </Button>
        )}

        <ModelSelector />

        <Button
          asChild
          variant="ghost"
          size="icon"
          aria-label="Settings"
          className="hidden h-8 w-8 rounded-full border border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:border-[#8b5cf6]/40 hover:bg-white/[0.06] hover:text-zinc-100 sm:inline-flex"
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
