import type { Metadata } from "next";
import Image from "next/image";
import { CheckoutClient } from "@/components/CheckoutClient";

export const metadata: Metadata = {
  title: "Finalizar Pedido • Lendário Burger",
};

export default function CheckoutPage() {
  return (
    <div className="min-h-screen bg-surface-canvas">
      <header className="bg-brand-obsidian text-white border-b-2 border-brand-crimson">
        <div className="max-w-2xl mx-auto px-4 py-3.5 flex items-center gap-3">
          <Image
            src="/images/logo-lendario.png"
            alt="Lendário Burger"
            width={40}
            height={40}
            className="w-10 h-10 rounded-full object-cover border border-brand-gold/60 bg-black"
          />
          <div>
            <p className="font-display text-lg font-bold uppercase tracking-wide text-brand-gold leading-none">
              Lendário Burger
            </p>
            <p className="text-xs text-white/75 mt-0.5">
              Finalização do pedido
            </p>
          </div>
        </div>
      </header>
      <CheckoutClient />
    </div>
  );
}
