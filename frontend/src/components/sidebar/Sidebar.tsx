"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutTemplate,
  PanelLeft,
  Search,
  SquarePen,
} from "lucide-react";
import { SpurMark } from "@/components/brand/SpurMark";
import { useWorkspaceChrome } from "@/components/layout/DashboardShell";
import { UserMenu } from "@/components/layout/UserMenu";
import { SettingsSidebarNav } from "@/components/settings/SettingsSidebarNav";
import { SessionList } from "@/components/sidebar/SessionList";
import { Button } from "@/components/ui/button";
import { useModels } from "@/hooks/useModels";
import { useSession } from "@/hooks/useSession";
import { useTemplates } from "@/hooks/useTemplates";
import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface SidebarProps {
  onNavigate?: () => void;
  showCollapseButton?: boolean;
  searchOpen?: boolean;
  onSearchOpenChange?: (open: boolean) => void;
}

export function SidebarContent({
  onNavigate,
  showCollapseButton = false,
  searchOpen: controlledSearchOpen,
  onSearchOpenChange,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { toggleDesktopSidebar } = useWorkspaceChrome();
  const { createSession, setSearchQuery } = useSession();
  const { selectedModel } = useModels();
  const { setPickerOpen } = useTemplates();
  const [uncontrolledSearchOpen, setUncontrolledSearchOpen] = useState(false);

  if (pathname.startsWith("/settings")) {
    return (
      <SettingsSidebarNav
        onNavigate={onNavigate}
        showCollapseButton={showCollapseButton}
      />
    );
  }

  const searchOpen = controlledSearchOpen ?? uncontrolledSearchOpen;
  const setSearchOpen = (next: boolean) => {
    setUncontrolledSearchOpen(next);
    onSearchOpenChange?.(next);
  };

  async function handleNewSession() {
    try {
      const created = await createSession({
        title: "New Conversation",
        model: selectedModel,
      });
      router.push(`/chat/${created.id}`);
      onNavigate?.();
    } catch {
      router.push("/chat");
      onNavigate?.();
    }
  }

  function handleToggleSearch() {
    if (searchOpen) {
      setSearchQuery("");
      setSearchOpen(false);
    } else {
      setSearchOpen(true);
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar text-sidebar-foreground">
      {/* Top Brand Header: left-aligned crisp wordmark + right utility icons */}
      <div className="shrink-0 px-3 pt-3.5 pb-2">
        <div className="flex items-center justify-between gap-2 px-1.5 pb-3">
          <Link
            href="/chat"
            onClick={onNavigate}
            className="group inline-flex items-center gap-2 rounded-md py-0.5 transition-colors"
          >
            <SpurMark
              variant="inline"
              size="sm"
              className="text-foreground transition-transform duration-200 group-hover:scale-105"
            />
            <span className="font-display text-[21px] font-bold tracking-[-0.025em] text-foreground leading-none">
              {APP_NAME}
            </span>
          </Link>

          <div className="flex items-center gap-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleToggleSearch}
              aria-label={searchOpen ? "Close chat search" : "Search conversations"}
              title={searchOpen ? "Close search" : "Search conversations"}
              className={cn(
                "h-8 w-8 rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground",
                searchOpen && "bg-sidebar-accent text-foreground"
              )}
            >
              <Search className="size-4" strokeWidth={1.9} />
            </Button>

            {showCollapseButton && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={toggleDesktopSidebar}
                aria-label="Collapse sidebar"
                title="Hide sidebar"
                className="hidden h-8 w-8 rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground lg:inline-flex"
              >
                <PanelLeft className="size-4" strokeWidth={1.9} />
              </Button>
            )}
          </div>
        </div>

        {/* Clean Action List */}
        <div className="space-y-0.5">
          <Button
            type="button"
            variant="ghost"
            onClick={() => void handleNewSession()}
            className="h-9.5 w-full justify-start gap-2.5 rounded-lg border-0 bg-sidebar-accent/70 px-2.5 text-[13.5px] font-medium text-foreground shadow-none transition-colors hover:bg-sidebar-accent dark:bg-sidebar-accent/70 dark:hover:bg-sidebar-accent"
          >
            <SquarePen className="size-4 text-foreground/90" strokeWidth={1.85} />
            <span>New Conversation</span>
          </Button>

          <button
            type="button"
            onClick={() => {
              setPickerOpen(true);
              onNavigate?.();
            }}
            className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13.5px] font-normal text-foreground/85 transition-colors hover:bg-sidebar-accent/70 hover:text-foreground"
          >
            <LayoutTemplate
              className="size-4 text-muted-foreground"
              strokeWidth={1.85}
            />
            <span>Templates</span>
          </button>
        </div>
      </div>

      {/* Scrollable Conversations Rail */}
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2 pb-4">
        <SessionList
          onNavigate={onNavigate}
          searchOpen={searchOpen}
          onCloseSearch={() => {
            setSearchOpen(false);
            setSearchQuery("");
          }}
        />
      </div>

      {/* Bottom Transparent Account & Settings Menu */}
      <div className="shrink-0 border-t border-sidebar-border/80 bg-sidebar px-2.5 py-2">
        <UserMenu onNavigate={onNavigate} />
      </div>
    </div>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isDesktopSidebarOpen, toggleDesktopSidebar } = useWorkspaceChrome();
  const { createSession } = useSession();
  const { selectedModel } = useModels();
  const { setPickerOpen } = useTemplates();
  const [searchOpen, setSearchOpen] = useState(false);
  const isSettingsRoute = pathname.startsWith("/settings");

  async function handleCompactNewSession() {
    try {
      const created = await createSession({
        title: "New Conversation",
        model: selectedModel,
      });
      router.push(`/chat/${created.id}`);
    } catch {
      router.push("/chat");
    }
  }

  return (
    <aside
      className={cn(
        "hidden h-full min-h-0 shrink-0 overflow-hidden border-r border-sidebar-border bg-sidebar transition-[width] duration-200 ease-out lg:block",
        isDesktopSidebarOpen ? "w-[276px]" : "w-[56px]"
      )}
    >
      {isDesktopSidebarOpen ? (
        <div className="h-full w-[276px]">
          <SidebarContent
            showCollapseButton
            searchOpen={searchOpen}
            onSearchOpenChange={setSearchOpen}
          />
        </div>
      ) : isSettingsRoute ? (
        <SettingsSidebarNav compact />
      ) : (
        <div className="flex h-full w-[56px] flex-col items-center justify-between py-3">
          <div className="flex flex-col items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleDesktopSidebar}
              aria-label="Expand sidebar"
              title="Open sidebar"
              className="group h-9 w-9 rounded-lg text-foreground transition-colors hover:bg-sidebar-accent"
            >
              <SpurMark
                variant="inline"
                size="sm"
                className="group-hover:hidden"
              />
              <PanelLeft
                className="hidden size-4 text-foreground group-hover:block"
                strokeWidth={1.9}
              />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => void handleCompactNewSession()}
              aria-label="New Conversation"
              title="New Conversation"
              className="mt-1 h-9 w-9 rounded-lg bg-sidebar-accent/70 text-foreground transition-colors hover:bg-sidebar-accent"
            >
              <SquarePen className="size-4" strokeWidth={1.85} />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => {
                setSearchOpen(true);
                toggleDesktopSidebar();
              }}
              aria-label="Search conversations"
              title="Search conversations"
              className="h-9 w-9 rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
            >
              <Search className="size-4" strokeWidth={1.9} />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setPickerOpen(true)}
              aria-label="Templates"
              title="Templates"
              className="h-9 w-9 rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
            >
              <LayoutTemplate className="size-4" strokeWidth={1.85} />
            </Button>
          </div>

          <div className="shrink-0">
            <UserMenu compact />
          </div>
        </div>
      )}
    </aside>
  );
}
