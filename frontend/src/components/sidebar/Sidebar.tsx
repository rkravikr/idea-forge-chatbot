"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Layers,
  Lightbulb,
  Network,
  Plus,
  Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SessionList } from "@/components/sidebar/SessionList";
import { useModels } from "@/hooks/useModels";
import { useSession } from "@/hooks/useSession";
import { useTemplates } from "@/hooks/useTemplates";
import { cn } from "@/lib/utils";

interface SidebarProps {
  onNavigate?: () => void;
}

const SESSION_PATH_REGEX = /^\/(?:chat|ideas|mindmap)\/([^/]+)/;

export function SidebarContent({ onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { sessions, createSession } = useSession();
  const { selectedModel } = useModels();
  const { setPickerOpen } = useTemplates();

  const pathMatch = SESSION_PATH_REGEX.exec(pathname);
  const currentRouteSessionId = pathMatch?.[1] ?? null;
  const fallbackSessionId =
    sessions.find((s) => s.status === "active")?.id ?? sessions[0]?.id ?? null;
  const targetSessionId = currentRouteSessionId ?? fallbackSessionId;

  async function handleNewSession() {
    try {
      const created = await createSession({
        title: "New Brainstorm",
        model: selectedModel,
      });
      router.push(`/chat/${created.id}`);
      onNavigate?.();
    } catch {
      router.push("/chat");
      onNavigate?.();
    }
  }

  const quickTools = [
    {
      label: "Ideas",
      href: targetSessionId ? `/ideas/${targetSessionId}` : "/chat",
      icon: Lightbulb,
      active: pathname.startsWith("/ideas"),
      onClick: onNavigate,
    },
    {
      label: "Mind Map",
      href: targetSessionId ? `/mindmap/${targetSessionId}` : "/chat",
      icon: Network,
      active: pathname.startsWith("/mindmap"),
      onClick: onNavigate,
    },
    {
      label: "Settings",
      href: "/settings",
      icon: Settings,
      active: pathname.startsWith("/settings"),
      onClick: onNavigate,
    },
  ] as const;

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0a0a0e] text-sidebar-foreground">
      <div className="shrink-0 p-3 pb-2">
        <Button
          type="button"
          onClick={() => void handleNewSession()}
          className="w-full justify-start gap-2 rounded-lg bg-[#8b5cf6] text-xs font-medium text-white shadow-[0_0_24px_-4px_rgba(139,92,246,0.48)] transition-all hover:bg-[#7c3aed]"
        >
          <Plus className="size-4" />
          New Brainstorm
        </Button>
      </div>

      <ScrollArea className="min-h-0 flex-1 overflow-hidden">
        <div className="px-3 py-2 pb-6">
          <SessionList onNavigate={onNavigate} />
        </div>
      </ScrollArea>

      {/* Compact Pinned Footer Utility Dock */}
      <div className="shrink-0 border-t border-white/[0.06] bg-[#08080b] p-2">
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => {
              setPickerOpen(true);
              onNavigate?.();
            }}
            className="flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[11px] text-zinc-400 transition-colors hover:bg-white/[0.05] hover:text-zinc-100"
          >
            <Layers className="size-3.5 text-[#a78bfa]" />
            <span>Templates</span>
          </button>

          {quickTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <Link
                key={tool.label}
                href={tool.href}
                onClick={tool.onClick}
                className={cn(
                  "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[11px] transition-colors",
                  tool.active
                    ? "bg-[#8b5cf6]/15 font-medium text-zinc-100"
                    : "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100"
                )}
              >
                <Icon
                  className={cn(
                    "size-3.5",
                    tool.active ? "text-[#a78bfa]" : "text-zinc-500"
                  )}
                />
                <span>{tool.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden h-full min-h-0 w-[252px] shrink-0 overflow-hidden border-r border-white/[0.06] lg:block">
      <SidebarContent />
    </aside>
  );
}
