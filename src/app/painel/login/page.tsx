import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/auth/session";
import { StaffLoginForm } from "@/components/StaffLoginForm";

export const metadata: Metadata = {
  title: "Login da Equipe • Lendário Burger",
};

async function LoginGate() {
  const session = await getStaffSession();
  if (session) {
    redirect("/painel");
  }
  return <StaffLoginForm />;
}

export default function StaffLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-brand-obsidian flex items-center justify-center p-4">
          <div className="w-full max-w-md h-96 rounded-2xl bg-brand-charcoal animate-pulse" />
        </div>
      }
    >
      <LoginGate />
    </Suspense>
  );
}
