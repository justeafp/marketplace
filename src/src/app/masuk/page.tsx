import { Suspense } from "react";
import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      <Suspense fallback={<div className="text-center p-8 text-caption text-text-muted">Memuat...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
