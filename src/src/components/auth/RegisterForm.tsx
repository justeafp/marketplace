"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { UserPlus, AlertCircle } from "lucide-react";
import { registerAction } from "@/app/actions/auth";
import { notify } from "@/lib/notify";

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await registerAction({ name, email, password });
      if (!res.success) {
        const pesan = res.message || "Gagal mendaftar.";
        setError(pesan);
        notify.galat(pesan);
      } else {
        notify.sukses("Pendaftaran berhasil. Silakan masuk.");
        router.push("/masuk?registered=true");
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
        <h1 className="text-h1 text-fg">Daftar Akun rensth</h1>
        <p className="text-caption text-muted">
          Belanja bahan segar langsung dari kelompok tani terdekat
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
            htmlFor="reg-name"
            className="block text-caption font-semibold text-fg mb-1"
          >
            Nama Lengkap
          </label>
          <input
            id="reg-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-11 px-3 bg-bg border border-line rounded-[10px] text-body text-fg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div>
          <label
            htmlFor="reg-email"
            className="block text-caption font-semibold text-fg mb-1"
          >
            Alamat Email
          </label>
          <input
            id="reg-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-11 px-3 bg-bg border border-line rounded-[10px] text-body text-fg focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div>
          <label
            htmlFor="reg-password"
            className="block text-caption font-semibold text-fg mb-1"
          >
            Kata Sandi (Minimal 6 karakter)
          </label>
          <input
            id="reg-password"
            type="password"
            required
            minLength={6}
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
          <UserPlus className="w-4 h-4" />
          {loading ? "Mendaftarkan..." : "Daftar"}
        </Button>
      </form>

      <div className="pt-4 border-t border-line text-center">
        <p className="text-caption text-muted">
          Sudah punya akun?{" "}
          <Link href="/masuk" className="font-semibold text-primary hover:underline">
            Masuk Sekarang
          </Link>
        </p>
      </div>
    </Card>
  );
}
