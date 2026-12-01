"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronsUpDown, LogOut } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/useAuth";
import { getInitials } from "@/lib/utils";

export function UserMenu() {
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

  const initials = user ? getInitials(user.name) : "?";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          aria-label="Open profile menu"
          className="h-12 min-w-0 flex-1 justify-between gap-2.5 rounded-xl border border-border/80 bg-card/85 px-2.5 text-left transition-colors hover:border-[var(--editorial-accent-border)] hover:bg-secondary/80"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <Avatar className="size-9 shrink-0 rounded-xl">
              <AvatarFallback className="rounded-xl bg-[var(--editorial-accent-soft)] text-xs font-semibold text-[var(--editorial-accent)]">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold leading-tight text-foreground">
                {user?.name ?? "Account"}
              </div>
              <div className="truncate text-xs leading-tight text-muted-foreground">
                {user?.email ?? ""}
              </div>
            </div>
          </div>
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align="start"
        sideOffset={8}
        className="w-60 rounded-xl border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
      >
        <DropdownMenuLabel className="px-2.5 py-2 font-normal">
          <div className="flex flex-col gap-0.5">
            <span className="truncate text-sm font-semibold text-foreground">
              {user?.name ?? "Signed in"}
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {user?.email ?? ""}
            </span>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="my-1" />
        <DropdownMenuItem
          disabled={isSigningOut}
          onSelect={(event) => {
            event.preventDefault();
            void handleSignOut();
          }}
          className="cursor-pointer rounded-lg px-2.5 py-2 text-[13px] font-medium text-red-600 focus:bg-red-500/10 focus:text-red-700 dark:text-red-400 dark:focus:text-red-300"
        >
          <LogOut className="mr-2.5 size-4" />
          {isSigningOut ? "Signing out..." : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
