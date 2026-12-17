import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/auth/session";
import { getRepository } from "@/lib/repositories";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { KanbanBoard } from "@/components/KanbanBoard";

export const metadata: Metadata = {
  title: "Painel Kanban • Lendário Burger",
};

async function StaffKanbanContent() {
  const session = await getStaffSession();
  if (!session) {
    redirect("/painel/login");
  }

  const repo = getRepository();
  const initialOrders = await repo.listOrders();
  const realtimeMode = isSupabaseConfigured() ? "supabase" : "sse";

  return (
    <KanbanBoard
      initialOrders={initialOrders}
      realtimeMode={realtimeMode}
      staff={session}
    />
  );
}

function KanbanSkeleton() {
  return (
    <div className="min-h-screen bg-surface-canvas">
      <div className="h-[68px] bg-brand-obsidian border-b-2 border-brand-crimson" />
      <div className="max-w-7xl mx-auto px-4 py-5 grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((col) => (
          <div
            key={col}
            className="h-96 rounded-2xl bg-surface-muted border border-border-subtle animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}

export default function StaffPanelPage() {
  return (
    <Suspense fallback={<KanbanSkeleton />}>
      <StaffKanbanContent />
    </Suspense>
  );
}
