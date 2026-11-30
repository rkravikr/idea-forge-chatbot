import type { Metadata } from "next";
import { Keyboard, Palette, Server, Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BackendStatusBadge } from "@/components/layout/BackendStatusBadge";
import { AccountCard } from "@/components/settings/AccountCard";
import { OpenRouterModelsCard } from "@/components/settings/OpenRouterModelsCard";
import { API_BASE_URL, APP_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Settings",
};

export default function SettingsPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 p-4 sm:p-8">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Workspace Settings
        </h1>
        <p className="text-xs text-muted-foreground">
          Environment configuration, temporary branding state, and OpenRouter free-tier model pool.
        </p>
      </div>

      <AccountCard />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="rounded-[4px] border-border studio-surface">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <Tag className="size-3.5 text-[#a78bfa]" />
                Branding & Identity
              </CardTitle>
              <Badge
                variant="outline"
                className="rounded-[2px] border-border bg-[#18181b] text-[10px] text-zinc-400"
              >
                Temporary
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 p-4 pt-1 text-xs text-muted-foreground">
            <div className="flex items-center justify-between border-b border-border/60 pb-2">
              <span>Current Working Name</span>
              <span className="font-mono text-foreground">{APP_NAME}</span>
            </div>
            <p className="leading-relaxed">
              Centralized via <code className="font-mono text-zinc-300">NEXT_PUBLIC_APP_NAME</code>{" "}
              so final branding propagates across headers and page titles in one edit.
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-[4px] border-border studio-surface">
          <CardHeader className="p-4 pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <Server className="size-3.5 text-[#a78bfa]" />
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
              Verified against <code className="font-mono text-zinc-300">GET /api/health</code>{" "}
              with credentials enabled using httpOnly JWT cookie sessions.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-[4px] border-border studio-surface">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <Palette className="size-3.5 text-[#a78bfa]" />
            Design System Tokens
          </CardTitle>
          <CardDescription className="text-xs">
            Dark-only sleek aesthetic (charcoal surfaces, violet #8b5cf6 accents, sharp 4px corners).
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2 p-4 pt-2">
          {[
            { label: "Background", hex: "#09090b" },
            { label: "Sidebar", hex: "#111114" },
            { label: "Card", hex: "#1c1c1f" },
            { label: "Border", hex: "#2a2a2e" },
            { label: "Accent", hex: "#8b5cf6" },
          ].map((token) => (
            <div
              key={token.label}
              className="flex items-center gap-2 rounded-[4px] border border-border bg-[#18181b] px-2.5 py-1.5 text-xs"
            >
              <span
                className="size-3 rounded-[2px] border border-white/15"
                style={{ backgroundColor: token.hex }}
              />
              <span className="text-zinc-300">{token.label}</span>
              <code className="font-mono text-[11px] text-zinc-500">{token.hex}</code>
            </div>
          ))}
        </CardContent>
      </Card>

      <OpenRouterModelsCard />

      <Card className="rounded-[4px] border-border studio-surface">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="flex items-center gap-2 text-sm font-medium">
            <Keyboard className="size-3.5 text-[#a78bfa]" />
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
              className="flex items-center justify-between gap-2 rounded-[4px] border border-border bg-[#141417] px-3 py-2 text-xs"
            >
              <span className="text-zinc-300">{item.action}</span>
              <kbd className="shrink-0 rounded-[2px] border border-border bg-[#09090b] px-1.5 py-0.5 font-mono text-[10px] text-[#c4b5fd]">
                {item.keys}
              </kbd>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
