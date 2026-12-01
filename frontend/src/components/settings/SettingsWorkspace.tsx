"use client";

import { Link, useSearchParams } from "@/lib/router";
import { BackendStatusBadge } from "@/components/layout/BackendStatusBadge";
import { WorkspaceTopEdge } from "@/components/layout/WorkspaceTopEdge";
import { AccountCard } from "@/components/settings/AccountCard";
import { AppUpdatesSection } from "@/components/settings/AppUpdatesSection";
import { AppearanceCard } from "@/components/settings/AppearanceCard";
import { ArchivedSessionsCard } from "@/components/settings/ArchivedSessionsCard";
import { ChatPreferencesCard } from "@/components/settings/ChatPreferencesCard";
import { OpenRouterModelsCard } from "@/components/settings/OpenRouterModelsCard";
import { API_BASE_URL } from "@/lib/constants";
import {
  SETTINGS_SECTIONS,
  resolveSettingsSection,
} from "@/lib/settingsNav";
import { cn } from "@/lib/utils";

const SHORTCUTS = [
  { keys: "Ctrl / Cmd + K", action: "Open Quick Jump palette" },
  { keys: "Enter", action: "Send prompt in conversation" },
  { keys: "Shift + Enter", action: "Insert newline inside prompt" },
  { keys: "Escape", action: "Close modal, palette, or search" },
] as const;

function SystemAndShortcutsSection() {
  return (
    <div className="space-y-7">
      <section className="space-y-3">
        <div className="space-y-0.5">
          <h2 className="text-sm font-semibold text-foreground">
            Keyboard Shortcuts
          </h2>
          <p className="text-xs text-muted-foreground">
            Quick navigation bindings active across the workspace.
          </p>
        </div>

        <div className="divide-y divide-border/70 rounded-xl border border-border bg-card/55">
          {SHORTCUTS.map((item) => (
            <div
              key={item.keys}
              className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
            >
              <span className="font-medium text-foreground/90">
                {item.action}
              </span>
              <kbd className="shrink-0 rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-[11px] text-foreground">
                {item.keys}
              </kbd>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h2 className="text-sm font-semibold text-foreground">
              Backend Connectivity
            </h2>
            <p className="text-xs text-muted-foreground">
              Local FastAPI server status verified via{" "}
              <code className="font-mono text-foreground">GET /api/health</code>.
            </p>
          </div>
          <BackendStatusBadge />
        </div>

        <div className="divide-y divide-border/70 rounded-xl border border-border bg-card/55 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5">
            <div>
              <h3 className="text-[13px] font-medium text-foreground">
                API Endpoint
              </h3>
              <p className="text-[11px] text-muted-foreground">
                Configured via VITE_API_URL or desktop runtime
              </p>
            </div>
            <code className="font-mono text-foreground">{API_BASE_URL}</code>
          </div>
        </div>
      </section>

      <AppUpdatesSection />
    </div>
  );
}

/**
 * Uncluttered, sidebar-controlled Settings view rendering only the selected
 * category with clear section and option headings.
 */
export function SettingsWorkspace() {
  const searchParams = useSearchParams();
  const activeId = resolveSettingsSection(searchParams.get("section"));
  const activeMeta =
    SETTINGS_SECTIONS.find((item) => item.id === activeId) ??
    SETTINGS_SECTIONS[0];

  return (
    <div className="flex min-h-full flex-col">
      <WorkspaceTopEdge />

      <div className="mx-auto w-full max-w-3xl flex-1 space-y-7 px-5 pt-2 pb-14 sm:px-10 lg:pt-10">
        {/* Compact mobile section switcher when left rail is inside drawer */}
        <nav
          aria-label="Mobile settings sections"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:hidden"
        >
          {SETTINGS_SECTIONS.map((section) => {
            const active = section.id === activeId;
            return (
              <Link
                key={section.id}
                href={`/settings?section=${section.id}`}
                className={cn(
                  "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  active
                    ? "border-foreground/25 bg-foreground text-background"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                )}
              >
                {section.label}
              </Link>
            );
          })}
        </nav>

        <header className="space-y-1 border-b border-border/75 pb-4">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
            {activeMeta.heading}
          </h1>
          <p className="text-sm text-muted-foreground">
            {activeMeta.description}
          </p>
        </header>

        {activeId === "personalization" && (
          <div className="space-y-8">
            <AppearanceCard />
            <ChatPreferencesCard />
          </div>
        )}

        {activeId === "models" && <OpenRouterModelsCard />}

        {activeId === "profile" && <AccountCard />}

        {activeId === "archived" && <ArchivedSessionsCard />}

        {activeId === "system" && <SystemAndShortcutsSection />}
      </div>
    </div>
  );
}
