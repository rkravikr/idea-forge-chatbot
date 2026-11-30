import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { APP_NAME } from "@/lib/constants";

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background text-foreground studio-header-wash">
      <div className="futuristic-grid pointer-events-none absolute inset-0 opacity-70" />

      <header className="relative z-10 flex h-16 shrink-0 items-center justify-between px-4 sm:px-8">
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <span className="flex size-7 items-center justify-center rounded-lg border border-border bg-card shadow-xs">
            <ArrowLeft className="size-3.5 transition-transform group-hover:-translate-x-0.5" />
          </span>
          <span className="font-serif text-xl font-medium tracking-tight text-foreground">
            {APP_NAME}
          </span>
        </Link>

        <ThemeToggle variant="pill" />
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:py-12">
        {children}
      </main>
    </div>
  );
}
