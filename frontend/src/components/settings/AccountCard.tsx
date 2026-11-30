"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";

export function AccountCard() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    setIsSigningOut(true);
    try {
      await logout();
      router.replace("/login");
    } finally {
      setIsSigningOut(false);
    }
  }

  if (!user) return null;

  return (
    <Card className="rounded-2xl border-border studio-surface">
      <CardHeader className="p-4 pb-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <UserCheck className="size-3.5 text-[var(--editorial-accent)]" />
              Account Profile
            </CardTitle>
            <CardDescription className="text-xs">
              Authenticated via httpOnly JWT cookie session.
            </CardDescription>
          </div>
          <Badge
            variant="outline"
            className="rounded-full border-emerald-500/40 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-300"
          >
            Authenticated
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 p-4 pt-2 text-xs">
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-secondary/50 p-3">
            <div className="text-[11px] text-muted-foreground">Name</div>
            <div className="mt-0.5 font-medium text-foreground">{user.name}</div>
          </div>
          <div className="rounded-xl border border-border bg-secondary/50 p-3">
            <div className="text-[11px] text-muted-foreground">Email</div>
            <div className="mt-0.5 font-mono text-foreground">{user.email}</div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="truncate font-mono text-[11px] text-muted-foreground">
            User ID: {user.id}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSigningOut}
            onClick={() => void handleSignOut()}
            className="h-7 rounded-full border-border bg-card text-xs text-red-600 hover:bg-red-500/10 hover:text-red-700 dark:text-red-300 dark:hover:text-red-200"
          >
            <LogOut className="mr-1.5 size-3" />
            {isSigningOut ? "Signing out..." : "Sign out"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
