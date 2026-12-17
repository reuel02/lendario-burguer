import type { Metadata } from "next";
import Image from "next/image";
import { CheckoutClient } from "@/components/CheckoutClient";

export const metadata: Metadata = {
  title: "Finalizar Pedido • Lendário Burger",
};

export default function CheckoutPage() {
  return (
    <div className="min-h-screen bg-surface-ground">
      <header className="bg-brand-obsidian text-white border-b border-brand-crimson">
        <div className="max-w-xl mx-auto px-4 py-3.5 flex items-center gap-3">
          <Image
            src="/images/logo-lendario.png"
            alt="Lendário Burger"
            width={40}
            height={40}
            className="w-10 h-10 rounded-full object-cover border border-brand-gold/60 bg-black shrink-0"
          />
          <div>
            <p className="font-display text-lg font-bold tracking-[-0.015em] text-brand-gold leading-none">
              Lendário Burger
            </p>
            <p className="text-xs text-stone-300 mt-1">
              Finalização do pedido
            </p>
          </div>
        </div>
      </header>
      <CheckoutClient />
    </div>
  );
}
