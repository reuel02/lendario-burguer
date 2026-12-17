import type { Metadata, Viewport } from "next";
import { Oswald, Plus_Jakarta_Sans } from "next/font/google";
import { CartProvider } from "@/components/CartContext";
import "./globals.css";

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-oswald",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "Lendário Burger • Cardápio Digital e Pedidos",
  description:
    "Hambúrguer artesanal, hot dogs, porções, pastéis, açaí, bebidas e combos. Faça seu pedido pelo celular para consumo no local ou delivery.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#120d0c",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${oswald.variable} ${jakarta.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-surface-canvas text-ink-primary">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
