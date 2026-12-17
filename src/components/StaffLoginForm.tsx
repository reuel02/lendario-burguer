"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, Loader2, Lock } from "lucide-react";

export function StaffLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/staff/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = (await res.json().catch(() => null)) as
        | { authenticated?: boolean; error?: string }
        | null;

      if (!res.ok || !data?.authenticated) {
        setError(data?.error || "E-mail ou senha inválidos.");
        return;
      }

      router.push("/painel");
      router.refresh();
    } catch {
      setError("Erro de conexão ao autenticar. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-obsidian flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-surface-card rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.45)] overflow-hidden">
        <div className="bg-brand-charcoal px-6 py-6 text-center border-b border-brand-crimson">
          <Image
            src="/images/logo-lendario.png"
            alt="Lendário Burger"
            width={64}
            height={64}
            className="w-16 h-16 rounded-full object-cover border border-brand-gold/70 bg-black mx-auto"
          />
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-brand-gold mt-3.5">
            Acesso da Equipe
          </h1>
          <p className="text-xs text-stone-300 mt-1">
            Painel Kanban em tempo real • Lendário Burger
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label
              htmlFor="staff-email"
              className="block text-sm font-semibold text-ink-primary mb-1.5"
            >
              E-mail
            </label>
            <input
              id="staff-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="equipe@lendarioburger.local"
              className="w-full h-12 rounded-xl border border-border-default bg-surface-subtle px-3.5 text-base text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brand-crimson focus:bg-surface-card transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="staff-password"
              className="block text-sm font-semibold text-ink-primary mb-1.5"
            >
              Senha
            </label>
            <input
              id="staff-password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full h-12 rounded-xl border border-border-default bg-surface-subtle px-3.5 text-base text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brand-crimson focus:bg-surface-card transition-colors"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl bg-brand-crimson-soft border border-brand-crimson/40 px-3.5 py-2.5 text-xs font-semibold text-brand-crimson flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            data-testid="staff-login-submit"
            className="w-full h-12 px-4 rounded-xl bg-brand-crimson hover:bg-brand-crimson-dark disabled:opacity-60 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Entrando...</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" aria-hidden="true" />
                <span>Entrar no painel</span>
              </>
            )}
          </button>

          <div className="pt-2 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-brand-crimson"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Voltar ao cardápio digital
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
