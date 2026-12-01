import Link from "next/link";
import { Compass, MessageSquare } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4 studio-header-wash">
      <Card className="w-full max-w-md rounded-2xl border-border studio-surface">
        <CardContent className="flex flex-col items-center space-y-4 p-8 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl border border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)]">
            <Compass className="size-5 text-[var(--editorial-accent)]" />
          </div>
          <div className="space-y-1.5">
            <span className="font-mono text-xs text-[var(--editorial-accent)]">
              404
            </span>
            <h1 className="font-display text-xl font-semibold text-foreground">Page Not Found</h1>
            <p className="text-xs leading-relaxed text-muted-foreground">
              That workspace route or brainstorming session doesn&apos;t exist or
              has been removed.
            </p>
          </div>
          <Link
            href="/chat"
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 text-xs font-medium text-primary-foreground hover:opacity-90"
          >
            <MessageSquare className="size-3.5" />
            Return to Workspace
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
