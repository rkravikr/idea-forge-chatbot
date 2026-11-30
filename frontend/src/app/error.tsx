"use client";

import Link from "next/link";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4 studio-header-wash">
      <Card className="w-full max-w-md rounded-[4px] border-border studio-surface">
        <CardContent className="flex flex-col items-center space-y-4 p-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-[4px] border border-red-500/40 bg-red-500/10">
            <AlertCircle className="size-5 text-red-400" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-semibold text-foreground">
              Something went wrong
            </h1>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {error.message || "An unexpected interface error occurred."}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={reset}
              className="h-8 gap-1.5 rounded-[4px] bg-[#8b5cf6] text-xs text-white hover:bg-[#7c3aed]"
            >
              <RotateCcw className="size-3.5" />
              <span>Try Again</span>
            </Button>
            <Link
              href="/chat"
              className="inline-flex h-8 items-center rounded-[4px] border border-border bg-[#18181b] px-3 text-xs text-zinc-300 hover:text-white"
            >
              Back to Chat
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
