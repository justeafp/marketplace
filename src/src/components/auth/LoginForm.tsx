"use client";

import * as React from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { LogIn, AlertCircle } from "lucide-react";
import { notify } from "@/lib/notify";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/";

  // ?error=MissingCSRF adalah galat teknis sesaat dari proses keluar (signOut
  // lama) — diabaikan tanpa menampilkan pesan error.
  const urlError = searchParams.get("error");
  const [email, setEmail] = React.useState("pembeli@rensth.local");
  const [password, setPassword] = React.useState("password123");
  const [error, setError] = React.useState<string | null>(
    urlError && urlError !== "MissingCSRF" ? urlError : null
  );
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (res?.error) {
        const pesan = "Email atau kata sandi tidak cocok, atau terkena batas percobaan.";
        setError(pesan);
        notify.galat(pesan);
      } else {
        notify.sukses("Berhasil masuk.");
        router.push(callbackUrl);
        router.refresh();
      }
    } catch {
      const pesan = "Gagal menyimpan. Periksa koneksi lalu coba lagi.";
      setError(pesan);
      notify.galat(pesan);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="max-w-md mx-auto p-6 space-y-6">
      <div className="text-center space-y-1">
        <h1 className="text-h1 text-fg">Masuk ke rensth</h1>
        <p className="text-caption text-muted">
          Lanjutkan pesanan produk pangan segar petani lokal
        </p>
      </div>

      {error && (
        <div className="p-3 bg-danger-soft border border-danger/20 text-caption text-danger rounded-[10px] flex items-center gap-2 anim-masuk">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="block text-caption font-semibold text-fg mb-1"
          >
            Alamat Email
          </label>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-11 px-3 bg-bg border border-line rounded-[10px] text-body text-fg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-caption font-semibold text-fg mb-1"
          >
            Kata Sandi
          </label>
          <input
            id="login-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full h-11 px-3 bg-bg border border-line rounded-[10px] text-body text-fg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <Button
          type="submit"
          variant="primary"
          disabled={loading}
          className="btn-interaktif w-full h-11 text-body font-semibold flex items-center justify-center gap-2"
        >
          <LogIn className="w-4 h-4" />
          {loading ? "Memproses..." : "Masuk"}
        </Button>
      </form>

      <div className="pt-4 border-t border-line text-center">
        <p className="text-caption text-muted">
          Belum punya akun?{" "}
          <Link href="/daftar" className="font-semibold text-primary hover:underline">
            Daftar Sekarang
          </Link>
        </p>
      </div>
    </Card>
  );
}
