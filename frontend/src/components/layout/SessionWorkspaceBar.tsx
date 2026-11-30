"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Download, Lightbulb, MessageSquare, Network } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SessionWorkspaceBarProps {
  sessionId: string;
  title?: string;
  frameworkLabel?: string;
}

export function SessionWorkspaceBar({
  sessionId,
  title = "Brainstorm Session Preview",
  frameworkLabel = "Freeform",
}: SessionWorkspaceBarProps) {
  const pathname = usePathname();
  const safeId = encodeURIComponent(sessionId);

  const views = [
    {
      href: `/chat/${safeId}`,
      label: "Chat",
      icon: MessageSquare,
      active: pathname.startsWith("/chat/"),
    },
    {
      href: `/ideas/${safeId}`,
      label: "Ideas",
      icon: Lightbulb,
      active: pathname.startsWith("/ideas/"),
    },
    {
      href: `/mindmap/${safeId}`,
      label: "Mind Map",
      icon: Network,
      active: pathname.startsWith("/mindmap/"),
    },
  ] as const;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-[#111114]/90 px-4 py-2.5 sm:px-6">
      <div className="flex min-w-0 items-center gap-2.5">
        <h1 className="truncate text-sm font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        <Badge
          variant="outline"
          className="h-5 rounded-[2px] border-[#8b5cf6]/40 bg-[#8b5cf6]/10 px-1.5 text-[10px] font-medium text-[#a78bfa]"
        >
          {frameworkLabel}
        </Badge>
        <Badge
          variant="outline"
          className="hidden sm:inline-flex h-5 rounded-[2px] border-border bg-[#18181b] px-1.5 font-mono text-[10px] text-zinc-400"
        >
          #{sessionId}
        </Badge>
      </div>

      <div className="flex items-center gap-1.5">
        <nav className="flex items-center gap-1 rounded-[4px] border border-border bg-[#18181b] p-0.5">
          {views.map((view) => {
            const Icon = view.icon;
            return (
              <Link
                key={view.href}
                href={view.href}
                className={cn(
                  "flex items-center gap-1.5 rounded-[2px] px-2.5 py-1 text-xs transition-colors",
                  view.active
                    ? "bg-[#8b5cf6]/20 font-medium text-[#fafafa] border border-[#8b5cf6]/40"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="size-3.5" />
                <span>{view.label}</span>
              </Link>
            );
          })}
        </nav>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled
          title="Export activates in Phase 11"
          className="h-7 rounded-[4px] border-border bg-[#18181b] text-xs text-muted-foreground"
        >
          <Download className="mr-1.5 size-3" />
          Export
        </Button>
      </div>
    </div>
  );
}
