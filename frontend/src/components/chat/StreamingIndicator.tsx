"use client";

import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";

interface StreamingIndicatorProps {
  model?: string | null;
  fallbackUsed?: boolean;
}

export function StreamingIndicator({
  model,
  fallbackUsed = false,
}: StreamingIndicatorProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <div className="flex items-center gap-1" aria-label="AI is generating">
        {[0, 1, 2].map((dot) => (
          <motion.span
            key={dot}
            className="size-1.5 rounded-full bg-[var(--editorial-accent)]"
            animate={{ opacity: [0.3, 1, 0.3], scale: [0.85, 1.1, 0.85] }}
            transition={{
              duration: 1,
              repeat: Infinity,
              delay: dot * 0.16,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>
      <span>Streaming</span>
      {model && (
        <Badge
          variant="outline"
          className="h-4 rounded-full border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)] px-2 font-mono text-[10px] text-[var(--editorial-accent)]"
        >
          {model}
        </Badge>
      )}
      {fallbackUsed && (
        <Badge
          variant="outline"
          className="h-4 rounded-full border-amber-500/35 bg-amber-500/10 px-2 text-[10px] text-amber-700 dark:text-amber-300"
        >
          Free Fallback
        </Badge>
      )}
    </div>
  );
}
