"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  FolderKanban,
  Layers,
  Lightbulb,
  MessageSquare,
  Network,
  Plus,
  Settings,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { SessionList } from "@/components/sidebar/SessionList";
import { useModels } from "@/hooks/useModels";
import { useSession } from "@/hooks/useSession";
import { useTemplates } from "@/hooks/useTemplates";
import { FRAMEWORK_ITEMS } from "@/lib/constants";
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
  const { templates, setPickerOpen, startFromTemplate } = useTemplates();

  const pathMatch = SESSION_PATH_REGEX.exec(pathname);
  const currentRouteSessionId = pathMatch?.[1] ?? null;
  const fallbackSessionId =
    sessions.find((s) => s.status === "active")?.id ?? sessions[0]?.id ?? null;
  const targetSessionId = currentRouteSessionId ?? fallbackSessionId;

  const workspaceLinks = [
    {
      href: "/chat",
      label: "Chat Studio",
      icon: MessageSquare,
      matchPrefix: "/chat",
    },
    {
      href: targetSessionId ? `/ideas/${targetSessionId}` : "/chat",
      label: "Idea Board",
      icon: Lightbulb,
      matchPrefix: "/ideas",
    },
    {
      href: targetSessionId ? `/mindmap/${targetSessionId}` : "/chat",
      label: "Mind Map",
      icon: Network,
      matchPrefix: "/mindmap",
    },
    {
      href: "/settings",
      label: "Settings",
      icon: Settings,
      matchPrefix: "/settings",
    },
  ] as const;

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

  async function handleStartFramework(modeId: string) {
    try {
      if (modeId === "shower") {
        const created = await createSession({
          title: "Idea Shower Session",
          framework: "freeform",
          model: selectedModel,
          settings: { mode: "shower", temperature: 1.0 },
        });
        router.push(`/chat/${created.id}`);
      } else {
        const fw =
          modeId === "scamper" || modeId === "sixhats" ? modeId : "freeform";
        const label =
          fw === "scamper"
            ? "SCAMPER Brainstorm"
            : fw === "sixhats"
              ? "Six Thinking Hats"
              : "Freeform Brainstorm";
        const created = await createSession({
          title: label,
          framework: fw,
          model: selectedModel,
          settings:
            fw === "scamper"
              ? { scamper_step: "S" }
              : fw === "sixhats"
                ? { hat: "white" }
                : {},
        });
        router.push(`/chat/${created.id}`);
      }
      onNavigate?.();
    } catch {
      router.push("/chat");
      onNavigate?.();
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#111114] text-sidebar-foreground">
      <div className="shrink-0 p-3">
        <Button
          type="button"
          onClick={() => void handleNewSession()}
          className="w-full justify-start gap-2 rounded-[4px] bg-[#8b5cf6] text-xs font-medium text-white shadow-[0_0_16px_rgba(139,92,246,0.28)] transition-all hover:bg-[#7c3aed]"
        >
          <Plus className="size-4" />
          New Session
        </Button>
      </div>

      <ScrollArea className="min-h-0 flex-1 overflow-hidden">
        <div className="space-y-4 px-3 pb-8">
          {/* Primary Workspace Navigation */}
          <section className="space-y-1">
            <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Workspace
            </p>
            <nav className="space-y-0.5">
              {workspaceLinks.map((item) => {
                const Icon = item.icon;
                const active = pathname.startsWith(item.matchPrefix);

                return (
                  <Link
                    key={item.label}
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

          {/* Live User Sessions */}
          <section>
            <SessionList onNavigate={onNavigate} />
          </section>

          <Separator className="bg-border" />

          {/* Live Brainstorming Templates */}
          <section className="space-y-1">
            <div className="flex items-center justify-between px-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Templates
              </span>
              <button
                type="button"
                onClick={() => {
                  setPickerOpen(true);
                  onNavigate?.();
                }}
                className="inline-flex items-center gap-1 text-[10px] font-medium text-[#a78bfa] hover:underline"
              >
                <FolderKanban className="size-3" />
                Browse
              </button>
            </div>
            <div className="space-y-0.5">
              {templates.slice(0, 5).map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => {
                    void startFromTemplate(template);
                    onNavigate?.();
                  }}
                  className="flex w-full items-center gap-2 rounded-[4px] border border-transparent px-2.5 py-1.5 text-left text-xs text-muted-foreground/90 transition-colors hover:border-border hover:bg-[#1c1c1f] hover:text-foreground"
                >
                  <Layers className="size-3 shrink-0 text-[#a78bfa]/75" />
                  <span className="truncate">{template.name}</span>
                </button>
              ))}
              {templates.length === 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setPickerOpen(true);
                    onNavigate?.();
                  }}
                  className="flex w-full items-center gap-2 rounded-[4px] px-2.5 py-1.5 text-left text-xs text-zinc-500 hover:text-zinc-300"
                >
                  <Layers className="size-3 shrink-0" />
                  <span>Open Template Picker...</span>
                </button>
              )}
            </div>
          </section>

          <Separator className="bg-border" />

          {/* Brainstorming Frameworks */}
          <section className="space-y-1">
            <div className="flex items-center justify-between px-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Frameworks
              </span>
              <Compass className="size-3 text-zinc-500" />
            </div>
            <div className="space-y-1">
              {FRAMEWORK_ITEMS.map((fw) => (
                <button
                  key={fw.id}
                  type="button"
                  onClick={() => void handleStartFramework(fw.id)}
                  className="w-full rounded-[4px] border border-transparent px-2.5 py-1.5 text-left transition-colors hover:border-border/70 hover:bg-[#18181b]"
                >
                  <div className="text-xs font-medium text-zinc-300">{fw.label}</div>
                  <div className="text-[11px] text-zinc-500">{fw.description}</div>
                </button>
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
    <aside className="hidden h-full min-h-0 w-[260px] shrink-0 overflow-hidden border-r border-border lg:block">
      <SidebarContent />
    </aside>
  );
}
