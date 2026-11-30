export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen items-center justify-center studio-header-wash px-4 py-10">
      {children}
    </div>
  );
}
