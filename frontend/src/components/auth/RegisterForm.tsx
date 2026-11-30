"use client";

import { Suspense } from "react";
import { AuthCardForm } from "@/components/auth/AuthCardForm";

export function RegisterForm() {
  return (
    <Suspense
      fallback={
        <div className="h-[580px] w-full max-w-5xl rounded-3xl border border-border bg-card" />
      }
    >
      <AuthCardForm mode="register" />
    </Suspense>
  );
}
