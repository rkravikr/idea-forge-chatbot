import { useId } from "react";
import { cn } from "@/lib/utils";

export type SpurMarkVariant = "badge" | "accent" | "inline";
export type SpurMarkSize = "xs" | "sm" | "md" | "lg";

const SIZE_CLASS_MAP: Record<SpurMarkSize, string> = {
  xs: "size-5",
  sm: "size-7",
  md: "size-8",
  lg: "size-11",
};

interface SpurMarkProps {
  variant?: SpurMarkVariant;
  size?: SpurMarkSize;
  className?: string;
}

/**
 * Bespoke geometric emblem for Spur: an open orbital frame containing a
 * sculpted 4-point spark with a copper/terracotta catalyst orb breaking out
 * at 45 degrees. Matches favicon.ico, icon.svg, and apple-icon.png 1:1.
 */
export function SpurMark({
  variant = "badge",
  size = "sm",
  className,
}: SpurMarkProps) {
  const glowId = useId().replace(/:/g, "");
  const sizeClass = SIZE_CLASS_MAP[size];

  if (variant === "badge") {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className={cn(sizeClass, "shrink-0", className)}
      >
        <defs>
          <radialGradient id={glowId} cx="72%" cy="28%" r="68%">
            <stop offset="0%" stopColor="#d98a63" stopOpacity="0.28" />
            <stop offset="55%" stopColor="#d98a63" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#151312" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="1" y="1" width="30" height="30" rx="7.5" fill="#151312" />
        <rect x="1" y="1" width="30" height="30" rx="7.5" fill={`url(#${glowId})`} />
        <rect
          x="1.3"
          y="1.3"
          width="29.4"
          height="29.4"
          rx="7.2"
          stroke="#48362c"
          strokeWidth="0.9"
        />
        <path
          d="M 23.70 15.53 A 8.35 8.35 0 1 1 16.27 8.10"
          stroke="#f4f1ea"
          strokeWidth="2.35"
          strokeLinecap="round"
        />
        <path
          d="M 15.4 11.75 Q 16.75 15.05 20.05 16.4 Q 16.75 17.75 15.4 21.05 Q 14.05 17.75 10.75 16.4 Q 14.05 15.05 15.4 11.75 Z"
          fill="#f4f1ea"
        />
        <circle cx="22.90" cy="8.90" r="2.45" fill="#d98a63" />
      </svg>
    );
  }

  const glyph = (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={variant === "inline" ? cn(sizeClass, "shrink-0", className) : "size-4/5"}
    >
      <path
        d="M 23.70 15.53 A 8.35 8.35 0 1 1 16.27 8.10"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M 15.4 11.75 Q 16.75 15.05 20.05 16.4 Q 16.75 17.75 15.4 21.05 Q 14.05 17.75 10.75 16.4 Q 14.05 15.05 15.4 11.75 Z"
        fill="currentColor"
      />
      <circle cx="22.90" cy="8.90" r="2.65" fill="var(--editorial-accent)" />
    </svg>
  );

  if (variant === "inline") {
    return glyph;
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        sizeClass,
        "inline-flex shrink-0 items-center justify-center rounded-lg border border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] text-foreground",
        className
      )}
    >
      {glyph}
    </span>
  );
}
