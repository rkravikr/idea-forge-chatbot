"use client";

import { useState } from "react";
import { useRouter } from "@/lib/router";
import {
  Archive,
  ChevronRight,
  Download,
  Home,
  Keyboard,
  LifeBuoy,
  LogOut,
  Server,
  Settings,
  SlidersHorizontal,
  Sparkles,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { useAuth } from "@/hooks/useAuth";
import { useLatestDesktopRelease } from "@/lib/releases";

interface UserMenuProps {
  onNavigate?: () => void;
  compact?: boolean;
}

/**
 * Unified sidebar account trigger and popover containing Personalization,
 * Profile, Free AI Models, Archived chats, Settings, Help, and Log out.
 */
export function UserMenu({ onNavigate, compact = false }: UserMenuProps) {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { isDesktopApp, release } = useLatestDesktopRelease();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    setIsSigningOut(true);
    try {
      await logout();
      onNavigate?.();
      router.replace("/login");
    } finally {
      setIsSigningOut(false);
    }
  }

  function navigateTo(href: string) {
    router.push(href);
    onNavigate?.();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {compact ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Open profile and settings menu"
            title={user?.name ?? "Profile & Settings"}
            className="h-9 w-9 rounded-full border-0 bg-transparent p-0 shadow-none transition-colors hover:bg-sidebar-accent dark:bg-transparent dark:hover:bg-sidebar-accent"
          >
            <UserAvatar
              name={user?.name}
              avatarUrl={user?.avatar_url}
              className="size-8"
              fallbackClassName="text-xs"
            />
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            aria-label="Open profile and settings menu"
            className="h-auto w-full justify-start gap-2.5 rounded-xl border-0 bg-transparent px-2 py-2 text-left shadow-none transition-colors hover:bg-sidebar-accent dark:bg-transparent dark:hover:bg-sidebar-accent"
          >
            <UserAvatar
              name={user?.name}
              avatarUrl={user?.avatar_url}
              className="size-8 shrink-0"
              fallbackClassName="text-xs"
            />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13.5px] font-medium leading-tight text-foreground">
                {user?.name ?? "Account"}
              </div>
              <div className="truncate text-[11px] leading-tight text-muted-foreground">
                Free
              </div>
            </div>
          </Button>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        side="top"
        align="start"
        sideOffset={8}
        className="w-[248px] rounded-2xl border-border bg-popover p-1.5 text-popover-foreground shadow-xl"
      >
        <DropdownMenuItem
          onSelect={() => navigateTo("/settings?section=profile")}
          className="cursor-pointer justify-between gap-2.5 rounded-xl px-2.5 py-2 focus:bg-secondary/70"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <UserAvatar
              name={user?.name}
              avatarUrl={user?.avatar_url}
              className="size-7 shrink-0"
              fallbackClassName="text-[11px]"
            />
            <div className="min-w-0">
              <div className="truncate text-[13px] font-semibold leading-tight text-foreground">
                {user?.name ?? "Signed in"}
              </div>
              <div className="truncate text-[11px] leading-tight text-muted-foreground">
                {user?.email ?? "Free"}
              </div>
            </div>
          </div>
          <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
        </DropdownMenuItem>

        <DropdownMenuSeparator className="my-1.5" />

        <DropdownMenuItem
          onSelect={() => navigateTo("/settings?section=models")}
          className="cursor-pointer gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium"
        >
          <Sparkles className="size-4 text-muted-foreground" />
          <span>Free AI Models</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          onSelect={() => navigateTo("/settings?section=personalization")}
          className="cursor-pointer gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium"
        >
          <SlidersHorizontal className="size-4 text-muted-foreground" />
          <span>Personalization</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          onSelect={() => navigateTo("/settings?section=profile")}
          className="cursor-pointer gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium"
        >
          <User className="size-4 text-muted-foreground" />
          <span>Profile</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          onSelect={() => navigateTo("/settings?section=archived")}
          className="cursor-pointer gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium"
        >
          <Archive className="size-4 text-muted-foreground" />
          <span>Archived chats</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          onSelect={() => navigateTo("/settings?section=personalization")}
          className="cursor-pointer gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium"
        >
          <Settings className="size-4 text-muted-foreground" />
          <span>Settings</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator className="my-1.5" />

        <DropdownMenuSub>
          <DropdownMenuSubTrigger className="cursor-pointer gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium">
            <LifeBuoy className="size-4 text-muted-foreground" />
            <span>Help</span>
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent
            sideOffset={8}
            className="w-48 rounded-xl border-border bg-popover p-1.5 text-popover-foreground shadow-lg"
          >
            <DropdownMenuItem
              onSelect={() => navigateTo("/settings?section=system")}
              className="cursor-pointer gap-2 rounded-lg px-2.5 py-2 text-xs font-medium"
            >
              <Keyboard className="size-3.5 text-muted-foreground" />
              <span>Keyboard shortcuts</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => navigateTo("/settings?section=system")}
              className="cursor-pointer gap-2 rounded-lg px-2.5 py-2 text-xs font-medium"
            >
              <Server className="size-3.5 text-muted-foreground" />
              <span>Backend status</span>
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => navigateTo("/")}
              className="cursor-pointer gap-2 rounded-lg px-2.5 py-2 text-xs font-medium"
            >
              <Home className="size-3.5 text-muted-foreground" />
              <span>About Spur</span>
            </DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>

        {!isDesktopApp && (
          <DropdownMenuItem
            asChild
            className="cursor-pointer gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium"
          >
            <a
              href={release.exe.url}
              download={release.exe.filename}
              rel="noreferrer"
              onClick={() => onNavigate?.()}
            >
              <Download className="size-4 text-muted-foreground" />
              <span>Download Desktop ({release.version})</span>
            </a>
          </DropdownMenuItem>
        )}

        <DropdownMenuItem
          disabled={isSigningOut}
          onSelect={(event) => {
            event.preventDefault();
            void handleSignOut();
          }}
          className="cursor-pointer gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-red-600 focus:bg-red-500/10 focus:text-red-700 dark:text-red-400 dark:focus:text-red-300"
        >
          <LogOut className="size-4" />
          <span>{isSigningOut ? "Logging out..." : "Log out"}</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
