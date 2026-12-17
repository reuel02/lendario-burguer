import { Suspense } from "react";
import { connection } from "next/server";
import { getRepository } from "@/lib/repositories";
import { MenuExperience } from "@/components/MenuExperience";

async function CatalogContent() {
  await connection();
  const repo = getRepository();
  const catalog = await repo.getActiveCatalog();
  return <MenuExperience catalog={catalog} />;
}

function MenuSkeleton() {
  return (
    <div className="min-h-screen bg-surface-canvas">
      <div className="h-[78px] bg-brand-obsidian border-b-2 border-brand-crimson" />
      <div className="max-w-5xl mx-auto px-4 py-6 space-y-4">
        <div className="h-10 rounded-xl bg-surface-muted animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-28 rounded-2xl bg-surface-card border border-border-subtle animate-pulse"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<MenuSkeleton />}>
      <CatalogContent />
    </Suspense>
  );
}
