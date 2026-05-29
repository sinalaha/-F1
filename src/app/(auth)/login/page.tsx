"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      setError("Неверный email или пароль");
      setLoading(false);
    } else {
      router.push("/audits");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background gradient-mesh relative">
      <div className="w-full max-w-sm space-y-8 px-4">
        <div className="text-center">
          <div className="flex items-center justify-center gap-1.5 mb-8">
            <span className="text-primary font-bold text-4xl tracking-tight">AI</span>
            <span className="font-bold text-4xl text-foreground tracking-tight">Delivery</span>
          </div>
          <div className="flex items-center justify-center gap-3 mb-2">
            <div className="h-px flex-1 bg-[hsl(var(--color-border)/0.4)]" />
            <span className="text-[11px] text-muted-foreground uppercase tracking-[0.2em]">Аудит бизнеса</span>
            <div className="h-px flex-1 bg-[hsl(var(--color-border)/0.4)]" />
          </div>
          <p className="mt-6 text-sm text-muted-foreground">Войдите для доступа к аудитам</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email" className="text-xs text-muted-foreground">Email</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@audit.local"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password" className="text-xs text-muted-foreground">Пароль</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          {error && (
            <div className="rounded-lg border border-[hsl(var(--color-status-red)/0.2)] bg-[hsl(var(--color-status-red)/0.06)] px-3 py-2">
              <p className="text-sm text-status-red">{error}</p>
            </div>
          )}

          <Button type="submit" className="w-full h-11" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Вход...
              </>
            ) : (
              "Войти"
            )}
          </Button>
        </form>

        <p className="text-center text-[11px] text-muted-foreground/60">
          По умолчанию: admin@audit.local / admin123
        </p>
      </div>
    </div>
  );
}
