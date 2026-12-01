import type { Metadata } from "next";
import { Keyboard, Server } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { BackendStatusBadge } from "@/components/layout/BackendStatusBadge";
import { WorkspaceTopEdge } from "@/components/layout/WorkspaceTopEdge";
import { AccountCard } from "@/components/settings/AccountCard";
import { AppearanceCard } from "@/components/settings/AppearanceCard";
import { ChatPreferencesCard } from "@/components/settings/ChatPreferencesCard";
import { OpenRouterModelsCard } from "@/components/settings/OpenRouterModelsCard";
import { API_BASE_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Settings",
};

export default function SettingsPage() {
  return (
    <div className="flex min-h-full flex-col">
      <WorkspaceTopEdge />
      <div className="mx-auto w-full max-w-5xl space-y-6 px-4 pb-10 sm:px-8">
        <div className="space-y-1">
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Workspace Settings
        </h1>
        <p className="text-sm text-muted-foreground">
          Appearance, AI engine defaults, chat behavior, and account configuration.
        </p>
      </div>

      <AppearanceCard />

      <ChatPreferencesCard />

      <AccountCard />

      <OpenRouterModelsCard />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="rounded-2xl border-border studio-surface">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Server className="size-4 text-[var(--editorial-accent)]" />
                Backend Connectivity
              </CardTitle>
              <BackendStatusBadge />
            </div>
          </CardHeader>
          <CardContent className="space-y-2 p-4 pt-1 text-xs text-muted-foreground">
            <div className="flex items-center justify-between border-b border-border/60 pb-2">
              <span>FastAPI Base URL</span>
              <code className="font-mono text-foreground">{API_BASE_URL}</code>
            </div>
            <p className="leading-relaxed">
              Verified against <code className="font-mono text-foreground">GET /api/health</code>{" "}
              using httpOnly JWT cookie sessions.
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border studio-surface">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Keyboard className="size-4 text-[var(--editorial-accent)]" />
              Keyboard Shortcuts
            </CardTitle>
            <CardDescription className="text-xs">
              Keyboard-first workspace navigation.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 p-4 pt-1">
            {[
              { keys: "Ctrl / Cmd + K", action: "Open Quick Jump palette" },
              { keys: "Enter", action: "Send brainstorm prompt" },
              { keys: "Shift + Enter", action: "Insert multiline break" },
            ].map((item) => (
              <div
                key={item.keys}
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-secondary/45 px-3 py-2 text-xs"
              >
                <span className="text-foreground/85">{item.action}</span>
                <kbd className="shrink-0 rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] text-[var(--editorial-accent)]">
                  {item.keys}
                </kbd>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
      </div>
    </div>
  );
}
