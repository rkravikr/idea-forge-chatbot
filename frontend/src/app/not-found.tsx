import Link from "next/link";
import { Compass, MessageSquare } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4 studio-header-wash">
      <Card className="w-full max-w-md rounded-[4px] border-border studio-surface">
        <CardContent className="flex flex-col items-center space-y-4 p-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-[4px] border border-[#8b5cf6]/40 bg-[#8b5cf6]/15">
            <Compass className="size-5 text-[#a78bfa]" />
          </div>
          <div className="space-y-1.5">
            <span className="font-mono text-xs text-[#a78bfa]">404</span>
            <h1 className="text-lg font-semibold text-foreground">
              Page Not Found
            </h1>
            <p className="text-xs leading-relaxed text-muted-foreground">
              That workspace route or brainstorming session doesn&apos;t exist or has been removed.
            </p>
          </div>
          <Link
            href="/chat"
            className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#8b5cf6] px-4 py-2 text-xs font-medium text-white hover:bg-[#7c3aed]"
          >
            <MessageSquare className="size-3.5" />
            Return to Workspace
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
