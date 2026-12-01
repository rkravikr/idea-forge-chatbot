import { BrowserRouter, Outlet, Route, Routes, useParams } from "react-router-dom";
import { Compass, MessageSquare } from "lucide-react";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { LoginForm } from "@/components/auth/LoginForm";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { ChatWorkspace } from "@/components/chat/ChatWorkspace";
import { ChatWorkspaceFromQuery } from "@/components/chat/ChatWorkspaceFromQuery";
import { IdeaBoard } from "@/components/ideas/IdeaBoard";
import { LandingPage } from "@/components/landing/LandingPage";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { MindMapView } from "@/components/mindmap/MindMapView";
import { SettingsWorkspace } from "@/components/settings/SettingsWorkspace";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { Card, CardContent } from "@/components/ui/card";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Link } from "@/lib/router";

function AuthLayout() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background p-4 text-foreground sm:p-8">
      <main className="relative z-10 flex w-full items-center justify-center">
        <Outlet />
      </main>
    </div>
  );
}

function DashboardLayout() {
  return (
    <DashboardShell>
      <Outlet />
    </DashboardShell>
  );
}

function ChatSessionRoute() {
  const { sessionId } = useParams<{ sessionId: string }>();
  if (!sessionId) return null;
  return <ChatWorkspace key={sessionId} sessionId={sessionId} />;
}

function IdeasSessionRoute() {
  const { sessionId } = useParams<{ sessionId: string }>();
  if (!sessionId) return null;
  return <IdeaBoard sessionId={sessionId} />;
}

function MindMapSessionRoute() {
  const { sessionId } = useParams<{ sessionId: string }>();
  if (!sessionId) return null;
  return <MindMapView sessionId={sessionId} />;
}

function NotFoundPage() {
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
            <h1 className="font-display text-xl font-semibold text-foreground">
              Page Not Found
            </h1>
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

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <TooltipProvider delayDuration={200}>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />

              <Route element={<AuthLayout />}>
                <Route path="/login" element={<LoginForm />} />
                <Route path="/register" element={<RegisterForm />} />
              </Route>

              <Route element={<DashboardLayout />}>
                <Route path="/chat" element={<ChatWorkspaceFromQuery />} />
                <Route path="/chat/:sessionId" element={<ChatSessionRoute />} />
                <Route path="/ideas/:sessionId" element={<IdeasSessionRoute />} />
                <Route path="/mindmap/:sessionId" element={<MindMapSessionRoute />} />
                <Route path="/settings" element={<SettingsWorkspace />} />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
