"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Plus, Settings } from "lucide-react";
import { SpurMark } from "@/components/brand/SpurMark";
import { UserMenu } from "@/components/layout/UserMenu";
import { SessionList } from "@/components/sidebar/SessionList";
import { Button } from "@/components/ui/button";
import { useModels } from "@/hooks/useModels";
import { useSession } from "@/hooks/useSession";
import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface SidebarProps {
  onNavigate?: () => void;
}

export function SidebarContent({ onNavigate }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { createSession } = useSession();
  const { selectedModel } = useModels();

  const isSettingsActive = pathname.startsWith("/settings");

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

  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar text-sidebar-foreground">
      {/* Top Brand Header + Clean Primary New Brainstorm Row */}
      <div className="shrink-0 space-y-3 px-3.5 pt-3.5 pb-2.5">
        <Link
          href="/chat"
          onClick={onNavigate}
          className="group inline-flex items-center gap-2.5 rounded-lg px-1 py-1 transition-colors"
        >
          <SpurMark
            variant="badge"
            size="sm"
            className="transition-transform duration-200 group-hover:scale-105"
          />
          <span className="font-display text-lg font-bold tracking-tight text-foreground">
            {APP_NAME}
          </span>
        </Link>

        <Button
          type="button"
          onClick={() => void handleNewSession()}
          className="h-10 w-full justify-start gap-2.5 rounded-xl border border-border bg-secondary/75 px-3.5 text-sm font-medium text-foreground shadow-none transition-colors hover:bg-secondary"
        >
          <Plus className="size-4 text-foreground" strokeWidth={2.1} />
          <span>New Brainstorm</span>
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-2 pb-6">
        <SessionList onNavigate={onNavigate} />
      </div>

      {/* Bottom Profile + Single Settings Bar */}
      <div className="shrink-0 border-t border-sidebar-border bg-sidebar p-3">
        <div className="flex items-center gap-2">
          <UserMenu />

          <Link
            href="/settings"
            onClick={onNavigate}
            aria-label="Settings"
            title="Workspace Settings"
            className={cn(
              "inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-colors",
              isSettingsActive
                ? "border-foreground/25 bg-secondary text-foreground"
                : "border-border/80 bg-card/70 text-muted-foreground hover:bg-secondary/80 hover:text-foreground"
            )}
          >
            <Settings className="size-5" strokeWidth={1.85} />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden h-full min-h-0 w-[276px] shrink-0 overflow-hidden border-r border-sidebar-border lg:block">
      <SidebarContent />
    </aside>
  );
}
