---
name: Lendário Burger
description: Smoked obsidian, flame crimson, and ember gold over crisp architectural light surfaces. Mobile-first storefront and high-clarity Operate Kanban.
colors:
  brand-obsidian: "#0d0c0c"
  brand-charcoal: "#181615"
  brand-crimson: "#d10e0a"
  brand-crimson-dark: "#a80b08"
  brand-crimson-soft: "#fef2f2"
  brand-gold: "#f5b811"
  brand-gold-bright: "#fac914"
  brand-amber-text: "#854d0e"
  surface-ground: "#f6f6f7"
  surface-card: "#ffffff"
  surface-subtle: "#f2f3f5"
  surface-lane: "#eceef1"
  border-subtle: "#eaecef"
  border-default: "#e2e5e9"
  border-strong: "#cbd1d8"
  ink-primary: "#111113"
  ink-secondary: "#4a4d55"
  ink-muted: "#5d626e"
typography:
  scale:
    "12": "0.75rem"
    "13": "0.8125rem"
    "14": "0.875rem"
    "15": "0.9375rem"
    "16": "1rem"
    "18": "1.125rem"
    "20": "1.25rem"
    "22": "1.375rem"
    "24": "1.5rem"
    "26": "1.625rem"
    "28": "1.75rem"
    "32": "2rem"
  display:
    fontFamily: '"Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif'
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  body:
    fontFamily: '"DM Sans", ui-sans-serif, system-ui, sans-serif'
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.55
rounded:
  sm: "8px"
  md: "10px"
  card: "12px"
  panel: "16px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
---

# Lendário Burger Design System

Refatorado seguindo o guia `pbakaus/impeccable`:

- **Tipografia:** `Bricolage Grotesque` para títulos, nomes de seções e números de pedido (`#0001`), pareada com `DM Sans` para interface, descrições, controles e preços tabulares (`tabular-nums`).
- **Paleta:** Derivada do logo oficial (`#0D0C0C` carvão escuro, `#D10E0A` vermelho chama, `#F5B811` dourado brasa) aplicada sobre superfícies arquitetônicas neutras (`#F6F6F7` / `#FFFFFF` / `#ECEEF1`), evitando fundos bege genéricos, textos cinza apagados sobre cor e sombras coloridas decorativas.
- **Elevação e bordas:** Cartões em repouso usam borda `1px` sem sombra difusa empilhada; apenas modais, drawers e barras flutuantes recebem sombra neutra de elevação. Zero faixas laterais ou superiores grossas em caixas arredondadas (`border-l-4` / `border-t-4`) e zero cartões aninhados.
- **Piso de legibilidade:** Texto funcional mínimo de `12px` (`text-xs`), campos de formulário em `16px` (`text-base`) para evitar zoom automático no iOS, `44px–48px` de altura mínima em alvos de toque e transições exponenciais (`cubic-bezier(0.16, 1, 0.3, 1)`) com suporte completo a `prefers-reduced-motion`.
