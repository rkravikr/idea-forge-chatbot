"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2, Sparkles } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { Header } from "@/components/layout/Header";
import { ModelProvider } from "@/components/layout/ModelProvider";
import { SessionProvider } from "@/components/sidebar/SessionProvider";
import { Sidebar, SidebarContent } from "@/components/sidebar/Sidebar";
import { TemplatePicker } from "@/components/templates/TemplatePicker";
import { TemplateProvider } from "@/components/templates/TemplateProvider";
import { useAuth } from "@/hooks/useAuth";
import { APP_NAME } from "@/lib/constants";

interface DashboardShellProps {
  children: React.ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [isLoading, user, router]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background text-foreground studio-header-wash">
        <div className="flex size-10 items-center justify-center rounded-xl border border-[var(--editorial-accent-border)] bg-[var(--editorial-accent-soft)]">
          <Sparkles className="size-4 text-[var(--editorial-accent)]" />
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin text-[var(--editorial-accent)]" />
          <span>{isLoading ? `Loading ${APP_NAME}...` : "Redirecting to sign in..."}</span>
        </div>
      </div>
    );
  }

  return (
    <ModelProvider>
      <SessionProvider>
        <TemplateProvider>
          <div className="flex h-dvh flex-col overflow-hidden bg-background text-foreground">
            <Header
              onOpenMobileSidebar={() => setMobileOpen(true)}
              onOpenCommandPalette={() => setCommandOpen(true)}
            />

            <div className="flex min-h-0 flex-1 overflow-hidden">
              <Sidebar />

              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetContent
                  side="left"
                  className="w-[260px] border-r border-sidebar-border bg-sidebar p-0"
                >
                  <SheetHeader className="sr-only">
                    <SheetTitle>{APP_NAME} Navigation</SheetTitle>
                  </SheetHeader>
                  <SidebarContent onNavigate={() => setMobileOpen(false)} />
                </SheetContent>
              </Sheet>

              <motion.main
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-y-auto studio-header-wash"
              >
                {children}
              </motion.main>
            </div>
          </div>
          <TemplatePicker />
          <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
        </TemplateProvider>
      </SessionProvider>
    </ModelProvider>
  );
}
