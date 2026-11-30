"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  FolderKanban,
  Layers,
  Lightbulb,
  MessageSquare,
  Network,
  Plus,
  Settings,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { FRAMEWORK_ITEMS, TEMPLATE_PREVIEW_NAMES } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface SidebarProps {
  onNavigate?: () => void;
}

const WORKSPACE_LINKS = [
  { href: "/chat", label: "Chat Studio", icon: MessageSquare, matchPrefix: "/chat" },
  {
    href: "/ideas/demo-session",
    label: "Idea Board",
    icon: Lightbulb,
    matchPrefix: "/ideas",
  },
  {
    href: "/mindmap/demo-session",
    label: "Mind Map",
    icon: Network,
    matchPrefix: "/mindmap",
  },
  { href: "/settings", label: "Settings", icon: Settings, matchPrefix: "/settings" },
] as const;

export function SidebarContent({ onNavigate }: SidebarProps) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-[#111114] text-sidebar-foreground">
      <div className="p-3">
        <Button
          asChild
          className="w-full justify-start gap-2 rounded-[4px] bg-[#8b5cf6] text-xs font-medium text-white shadow-[0_0_16px_rgba(139,92,246,0.28)] transition-all hover:bg-[#7c3aed]"
        >
          <Link href="/chat" onClick={onNavigate}>
            <Plus className="size-4" />
            New Session
          </Link>
        </Button>
      </div>

      <ScrollArea className="flex-1 px-3 pb-4">
        <div className="space-y-5">
          {/* Primary Workspace Navigation */}
          <section className="space-y-1">
            <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Workspace
            </p>
            <nav className="space-y-0.5">
              {WORKSPACE_LINKS.map((item) => {
                const Icon = item.icon;
                const active = pathname.startsWith(item.matchPrefix);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "flex items-center gap-2.5 rounded-[4px] border px-2.5 py-1.5 text-xs transition-colors",
                      active
                        ? "border-[#8b5cf6]/40 bg-[#8b5cf6]/12 font-medium text-foreground shadow-[0_0_12px_rgba(139,92,246,0.12)]"
                        : "border-transparent text-muted-foreground hover:border-border hover:bg-[#1c1c1f] hover:text-foreground"
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-3.5 shrink-0",
                        active ? "text-[#a78bfa]" : "text-muted-foreground"
                      )}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </section>

          <Separator className="bg-border" />

          {/* Recent Sessions (hydrated in Phase 5) */}
          <section className="space-y-1.5">
            <div className="flex items-center justify-between px-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Recent Sessions
              </span>
              <Badge
                variant="outline"
                className="h-4 rounded-[2px] border-border px-1 text-[9px] text-muted-foreground"
              >
                Phase 5
              </Badge>
            </div>
            <Link
              href="/chat/demo-session"
              onClick={onNavigate}
              className={cn(
                "flex items-center justify-between rounded-[4px] border px-2.5 py-2 text-xs transition-colors glow-violet",
                pathname === "/chat/demo-session"
                  ? "border-[#8b5cf6]/40 bg-[#1c1c1f] text-foreground"
                  : "border-border/70 bg-[#18181b]/70 text-muted-foreground hover:text-foreground"
              )}
            >
              <span className="truncate">Preview Session Shell</span>
              <Sparkles className="size-3 shrink-0 text-[#a78bfa]" />
            </Link>
            <p className="px-2 text-[11px] leading-relaxed text-zinc-500">
              Saved sessions will list here once persistence & auth are wired.
            </p>
          </section>

          <Separator className="bg-border" />

          {/* Built-in Templates Preview (wired in Phase 6) */}
          <section className="space-y-1">
            <div className="flex items-center justify-between px-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Templates
              </span>
              <FolderKanban className="size-3 text-zinc-500" />
            </div>
            <div className="space-y-0.5">
              {TEMPLATE_PREVIEW_NAMES.map((name) => (
                <div
                  key={name}
                  className="flex items-center gap-2 rounded-[4px] px-2.5 py-1.5 text-xs text-muted-foreground/85"
                >
                  <Layers className="size-3 shrink-0 text-zinc-500" />
                  <span className="truncate">{name}</span>
                </div>
              ))}
            </div>
          </section>

          <Separator className="bg-border" />

          {/* Brainstorming Frameworks Preview (wired in Phase 7) */}
          <section className="space-y-1">
            <div className="flex items-center justify-between px-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Frameworks
              </span>
              <Compass className="size-3 text-zinc-500" />
            </div>
            <div className="space-y-1">
              {FRAMEWORK_ITEMS.map((fw) => (
                <div
                  key={fw.id}
                  className="rounded-[4px] border border-transparent px-2.5 py-1.5 transition-colors hover:border-border/70 hover:bg-[#18181b]"
                >
                  <div className="text-xs font-medium text-zinc-300">{fw.label}</div>
                  <div className="text-[11px] text-zinc-500">{fw.description}</div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </ScrollArea>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden w-[260px] shrink-0 border-r border-border lg:block">
      <SidebarContent />
    </aside>
  );
}
