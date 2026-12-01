export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background p-4 text-foreground sm:p-8">
      <main className="relative z-10 flex w-full items-center justify-center">
        {children}
      </main>
    </div>
  );
}
