import type { Metadata } from "next";
import { Keyboard, Server, Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { BackendStatusBadge } from "@/components/layout/BackendStatusBadge";
import { AccountCard } from "@/components/settings/AccountCard";
import { AppearanceCard } from "@/components/settings/AppearanceCard";
import { OpenRouterModelsCard } from "@/components/settings/OpenRouterModelsCard";
import { API_BASE_URL, APP_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Settings",
};

export default function SettingsPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 p-4 sm:p-8">
      <div className="space-y-1">
        <h1 className="font-serif text-2xl tracking-tight text-foreground sm:text-3xl">
          Workspace Settings
        </h1>
        <p className="text-xs text-muted-foreground">
          Appearance mode, account identity, and verified OpenRouter free-tier model pool.
        </p>
      </div>

      <AppearanceCard />

      <AccountCard />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="rounded-2xl border-border studio-surface">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <Tag className="size-3.5 text-[var(--editorial-accent)]" />
                Branding & Identity
              </CardTitle>
              <Badge
                variant="outline"
                className="rounded-full border-border bg-secondary text-[10px] text-muted-foreground"
              >
                Studio
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 p-4 pt-1 text-xs text-muted-foreground">
            <div className="flex items-center justify-between border-b border-border/60 pb-2">
              <span>Current Working Name</span>
              <span className="font-mono text-foreground">{APP_NAME}</span>
            </div>
            <p className="leading-relaxed">
              Configured via <code className="font-mono text-foreground">NEXT_PUBLIC_APP_NAME</code>{" "}
              across landing, headers, and titles.
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-border studio-surface">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <Server className="size-3.5 text-[var(--editorial-accent)]" />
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
      </div>

      <OpenRouterModelsCard />

      <Card className="rounded-2xl border-border studio-surface">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <Keyboard className="size-3.5 text-[var(--editorial-accent)]" />
            Keyboard Shortcuts
          </CardTitle>
          <CardDescription className="text-xs">
            Built for fast keyboard-first brainstorming and navigation.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 p-4 pt-2 sm:grid-cols-3">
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
  );
}
