"use client";

import {
  Suspense,
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { SpurMark } from "@/components/brand/SpurMark";
import { CommandPalette } from "@/components/layout/CommandPalette";
import { ModelProvider } from "@/components/layout/ModelProvider";
import { SessionProvider } from "@/components/sidebar/SessionProvider";
import { Sidebar, SidebarContent } from "@/components/sidebar/Sidebar";
import { TemplatePicker } from "@/components/templates/TemplatePicker";
import { TemplateProvider } from "@/components/templates/TemplateProvider";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useAuth } from "@/hooks/useAuth";
import { APP_NAME } from "@/lib/constants";

interface WorkspaceChromeContextValue {
  isDesktopSidebarOpen: boolean;
  toggleDesktopSidebar: () => void;
  openMobileSidebar: () => void;
  openCommandPalette: () => void;
}

const WorkspaceChromeContext = createContext<WorkspaceChromeContextValue>({
  isDesktopSidebarOpen: true,
  toggleDesktopSidebar: () => {},
  openMobileSidebar: () => {},
  openCommandPalette: () => {},
});

export function useWorkspaceChrome(): WorkspaceChromeContextValue {
  return useContext(WorkspaceChromeContext);
}

interface DashboardShellProps {
  children: React.ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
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

  const chromeValue = useMemo<WorkspaceChromeContextValue>(
    () => ({
      isDesktopSidebarOpen: desktopSidebarOpen,
      toggleDesktopSidebar: () => setDesktopSidebarOpen((prev) => !prev),
      openMobileSidebar: () => setMobileOpen(true),
      openCommandPalette: () => setCommandOpen(true),
    }),
    [desktopSidebarOpen]
  );

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background text-foreground">
        <SpurMark variant="badge" size="lg" />
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin text-foreground" />
          <span>{isLoading ? `Loading ${APP_NAME}...` : "Redirecting to sign in..."}</span>
        </div>
      </div>
    );
  }

  return (
    <WorkspaceChromeContext.Provider value={chromeValue}>
      <ModelProvider>
        <SessionProvider>
          <TemplateProvider>
            <div className="flex h-dvh overflow-hidden bg-background text-foreground">
              <Suspense fallback={null}>
                <Sidebar />
              </Suspense>

              <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetContent
                  side="left"
                  className="w-[284px] border-r border-sidebar-border bg-sidebar p-0"
                >
                  <SheetHeader className="sr-only">
                    <SheetTitle>{APP_NAME} Navigation</SheetTitle>
                  </SheetHeader>
                  <Suspense fallback={null}>
                    <SidebarContent onNavigate={() => setMobileOpen(false)} />
                  </Suspense>
                </SheetContent>
              </Sheet>

              <motion.main
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-y-auto bg-background"
              >
                {children}
              </motion.main>
            </div>
            <TemplatePicker />
            <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
          </TemplateProvider>
        </SessionProvider>
      </ModelProvider>
    </WorkspaceChromeContext.Provider>
  );
}
