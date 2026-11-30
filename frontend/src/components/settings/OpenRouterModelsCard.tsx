"use client";

import { Cpu, RefreshCw, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useModels } from "@/hooks/useModels";

export function OpenRouterModelsCard() {
  const { models, status, isLoading, refreshModels } = useModels();

  return (
    <Card className="rounded-[4px] border-border studio-surface">
      <CardHeader className="p-4 pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <Cpu className="size-3.5 text-[#a78bfa]" />
              Verified OpenRouter Free Pool
            </CardTitle>
            <CardDescription className="text-xs">
              {status
                ? status.detail
                : "Strict $0/$0 free-only enforcement enabled."}
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="h-6 gap-1 rounded-[2px] border-emerald-500/40 bg-emerald-500/10 px-2 text-[10px] text-emerald-300"
            >
              <ShieldCheck className="size-3" />
              Free-Only Active
            </Badge>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoading}
              onClick={() => void refreshModels()}
              className="h-6 rounded-[4px] border-border bg-[#18181b] px-2 text-[11px]"
            >
              <RefreshCw
                className={`mr-1 size-3 ${isLoading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-2 p-4 pt-2">
        {models.map((model) => (
          <div
            key={model.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-border bg-[#141417] px-3 py-2 text-xs"
          >
            <div className="space-y-0.5">
              <div className="font-medium text-foreground">{model.name}</div>
              <div className="text-[11px] text-muted-foreground">
                {model.summary}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <code className="font-mono text-[11px] text-zinc-400">
                {model.id}
              </code>
              <Badge
                variant="outline"
                className="h-5 rounded-[2px] border-emerald-500/35 bg-emerald-500/10 px-1.5 text-[10px] text-emerald-300"
              >
                $0
              </Badge>
              <Badge
                variant="outline"
                className="h-5 rounded-[2px] border-[#8b5cf6]/40 bg-[#8b5cf6]/10 px-1.5 text-[10px] text-[#a78bfa]"
              >
                {model.tier}
              </Badge>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
