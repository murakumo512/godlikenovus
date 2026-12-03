import { Suspense } from "react";
import { connection } from "next/server";
import { getSiteData } from "@/lib/storage";
import { StorePageClient } from "@/components/public/StorePageClient";

async function StoreContent({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string }>;
}) {
  await connection();
  const [data, params] = await Promise.all([getSiteData(), searchParams]);
  return (
    <StorePageClient data={data} initialCategory={params?.cat || "__ALL__"} />
  );
}

export default function StorePage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0a0a0c] flex items-center justify-center text-xs uppercase tracking-widest text-zinc-500">
          Loading Godlike Store...
        </div>
      }
    >
      <StoreContent searchParams={searchParams} />
    </Suspense>
  );
}
