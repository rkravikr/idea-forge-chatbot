"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn, getInitials } from "@/lib/utils";

interface UserAvatarProps {
  name?: string | null;
  avatarUrl?: string | null;
  size?: "sm" | "default" | "lg";
  className?: string;
  fallbackClassName?: string;
}

/**
 * Shared user avatar rendering an uploaded profile picture with crisp initials fallback.
 */
export function UserAvatar({
  name,
  avatarUrl,
  size = "default",
  className,
  fallbackClassName,
}: UserAvatarProps) {
  const displayName = name?.trim() || "Account";
  const initials = name ? getInitials(name) : "?";

  return (
    <Avatar size={size} className={cn("rounded-full", className)}>
      {avatarUrl ? (
        <AvatarImage src={avatarUrl} alt={`${displayName} profile picture`} />
      ) : null}
      <AvatarFallback
        className={cn(
          "rounded-full bg-secondary font-semibold text-foreground",
          fallbackClassName
        )}
      >
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}
