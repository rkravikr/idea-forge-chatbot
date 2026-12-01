"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Archive,
  ArrowLeft,
  Cpu,
  Keyboard,
  LogOut,
  PanelLeft,
  Settings,
  SlidersHorizontal,
  User,
} from "lucide-react";
import { useWorkspaceChrome } from "@/components/layout/DashboardShell";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { useAuth } from "@/hooks/useAuth";
import { useSession } from "@/hooks/useSession";
import {
  SETTINGS_SECTIONS,
  resolveSettingsSection,
  type SettingsSectionId,
} from "@/lib/settingsNav";
import { cn } from "@/lib/utils";

const SECTION_ICONS: Record<
  SettingsSectionId,
  React.ComponentType<{ className?: string; strokeWidth?: number }>
> = {
  personalization: SlidersHorizontal,
  models: Cpu,
  profile: User,
  archived: Archive,
  system: Keyboard,
};

interface SettingsSidebarNavProps {
  onNavigate?: () => void;
  showCollapseButton?: boolean;
  compact?: boolean;
}

/**
 * Dedicated Settings navigation rail replacing conversation history whenever
 * the user opens `/settings`, exposing every settings category and Log out.
 */
export function SettingsSidebarNav({
  onNavigate,
  showCollapseButton = false,
  compact = false,
}: SettingsSidebarNavProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toggleDesktopSidebar } = useWorkspaceChrome();
  const { user, logout } = useAuth();
  const { sessions } = useSession();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const activeSection = resolveSettingsSection(searchParams.get("section"));
  const archivedCount = useMemo(
    () => sessions.filter((item) => item.status === "archived").length,
    [sessions]
  );

  async function handleLogout() {
    setIsLoggingOut(true);
    try {
      await logout();
      onNavigate?.();
      router.replace("/login");
    } finally {
      setIsLoggingOut(false);
    }
  }

  if (compact) {
    return (
      <div className="flex h-full w-[56px] flex-col items-center justify-between py-3">
        <div className="flex flex-col items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleDesktopSidebar}
            aria-label="Expand sidebar"
            title="Open settings sidebar"
            className="group h-9 w-9 rounded-lg text-foreground transition-colors hover:bg-sidebar-accent"
          >
            <Settings
              className="size-4 text-foreground group-hover:hidden"
              strokeWidth={1.9}
            />
            <PanelLeft
              className="hidden size-4 text-foreground group-hover:block"
              strokeWidth={1.9}
            />
          </Button>

          <Link
            href="/chat"
            aria-label="Back to chat"
            title="Back to workspace"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
          >
            <ArrowLeft className="size-4" strokeWidth={1.9} />
          </Link>

          <div className="my-1 h-px w-6 bg-sidebar-border" />

          {SETTINGS_SECTIONS.map((section) => {
            const Icon = SECTION_ICONS[section.id];
            const active = activeSection === section.id;
            return (
              <Link
                key={section.id}
                href={`/settings?section=${section.id}`}
                aria-label={section.label}
                title={section.label}
                className={cn(
                  "inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors",
                  active
                    ? "bg-sidebar-accent text-foreground"
                    : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground"
                )}
              >
                <Icon className="size-4" strokeWidth={1.85} />
              </Link>
            );
          })}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={isLoggingOut}
          onClick={() => void handleLogout()}
          aria-label="Log out"
          title="Log out"
          className="h-9 w-9 rounded-lg text-red-500 transition-colors hover:bg-red-500/10 hover:text-red-400"
        >
          <LogOut className="size-4" strokeWidth={1.9} />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar text-sidebar-foreground">
      <div className="shrink-0 px-3 pt-3.5 pb-2">
        <div className="flex items-center justify-between gap-2 pb-2.5">
          <Link
            href="/chat"
            onClick={onNavigate}
            className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" strokeWidth={2} />
            <span>Back to workspace</span>
          </Link>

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

        <div className="px-2 pb-1">
          <h2 className="font-display text-[21px] font-bold tracking-[-0.025em] text-foreground">
            Settings
          </h2>
        </div>
      </div>

      <nav
        aria-label="Settings sections"
        className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-3 py-2"
      >
        {SETTINGS_SECTIONS.map((section) => {
          const Icon = SECTION_ICONS[section.id];
          const active = activeSection === section.id;
          return (
            <Link
              key={section.id}
              href={`/settings?section=${section.id}`}
              onClick={onNavigate}
              className={cn(
                "flex h-9.5 items-center justify-between gap-2.5 rounded-lg px-2.5 text-[13.5px] transition-colors",
                active
                  ? "bg-sidebar-accent font-medium text-foreground"
                  : "font-normal text-foreground/80 hover:bg-sidebar-accent/70 hover:text-foreground"
              )}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon
                  className={cn(
                    "size-4 shrink-0",
                    active ? "text-foreground" : "text-muted-foreground"
                  )}
                  strokeWidth={1.85}
                />
                <span className="truncate">{section.label}</span>
              </span>

              {section.id === "archived" && archivedCount > 0 && (
                <span className="rounded-full bg-secondary px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                  {archivedCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="shrink-0 space-y-2 border-t border-sidebar-border/80 bg-sidebar px-3 py-2.5">
        {user && (
          <div className="flex items-center gap-2.5 px-2">
            <UserAvatar
              name={user.name}
              avatarUrl={user.avatar_url}
              className="size-7 shrink-0"
              fallbackClassName="text-[11px]"
            />
            <div className="min-w-0">
              <div className="truncate text-xs font-medium text-foreground">
                {user.name}
              </div>
              <div className="truncate text-[11px] text-muted-foreground">
                {user.email}
              </div>
            </div>
          </div>
        )}

        <Button
          type="button"
          variant="ghost"
          disabled={isLoggingOut}
          onClick={() => void handleLogout()}
          className="h-9 w-full justify-start gap-2.5 rounded-lg px-2.5 text-[13px] font-medium text-red-600 transition-colors hover:bg-red-500/10 hover:text-red-500 dark:text-red-400 dark:hover:text-red-300"
        >
          <LogOut className="size-4" strokeWidth={1.9} />
          <span>{isLoggingOut ? "Logging out..." : "Log out"}</span>
        </Button>
      </div>
    </div>
  );
}
