"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getHealth } from "@/lib/api";
import { API_BASE_URL } from "@/lib/constants";
import type { HealthStatus } from "@/types";

type ConnectionState = "checking" | "connected" | "offline";

export function BackendStatusBadge() {
  const [state, setState] = useState<ConnectionState>("checking");
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    let active = true;

    getHealth()
      .then((data) => {
        if (!active) return;
        setHealth(data);
        setState(data.status === "ok" ? "connected" : "offline");
      })
      .catch(() => {
        if (!active) return;
        setHealth(null);
        setState("offline");
      });

    return () => {
      active = false;
    };
  }, []);

  const dotClass =
    state === "connected"
      ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.55)]"
      : state === "checking"
        ? "bg-[var(--editorial-accent)] animate-pulse"
        : "bg-amber-500";

  const label =
    state === "connected"
      ? "API Ready"
      : state === "checking"
        ? "Checking API"
        : "API Offline";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge
          variant="outline"
          className="h-7 gap-1.5 rounded-full border-border bg-card px-2.5 text-[11px] font-medium text-muted-foreground"
        >
          <span className={`size-1.5 rounded-full ${dotClass}`} />
          <span className="hidden sm:inline">{label}</span>
        </Badge>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="text-xs">
        {state === "connected" && health ? (
          <span>
            Connected to {API_BASE_URL} (DB: {health.database})
          </span>
        ) : state === "checking" ? (
          <span>Checking FastAPI backend at {API_BASE_URL}...</span>
        ) : (
          <span>
            Backend unreachable at {API_BASE_URL}. Start FastAPI on port 3001 to verify live connectivity.
          </span>
        )}
      </TooltipContent>
    </Tooltip>
  );
}
