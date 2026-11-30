"use client";

import { Suspense } from "react";
import { AuthCardForm } from "@/components/auth/AuthCardForm";

export function LoginForm() {
  return (
    <Suspense fallback={<div className="h-96 w-full max-w-md rounded-2xl border border-border bg-card" />}>
      <AuthCardForm mode="login" />
    </Suspense>
  );
}
