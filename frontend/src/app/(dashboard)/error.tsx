"use client";

import Link from "next/link";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function DashboardErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <Card className="w-full max-w-md rounded-2xl border-border studio-surface">
        <CardContent className="flex flex-col items-center space-y-4 p-7 text-center">
          <div className="flex size-10 items-center justify-center rounded-xl border border-red-500/40 bg-red-500/10">
            <AlertCircle className="size-5 text-red-500 dark:text-red-400" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-foreground">
              Unable to render workspace view
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {error.message || "An unexpected client error occurred."}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={reset}
              className="h-8 gap-1.5 rounded-full bg-primary text-xs text-primary-foreground hover:opacity-90"
            >
              <RotateCcw className="size-3.5" />
              <span>Retry</span>
            </Button>
            <Link
              href="/chat"
              className="inline-flex h-8 items-center rounded-full border border-border bg-secondary px-3 text-xs text-foreground hover:bg-accent"
            >
              Start Fresh Chat
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
