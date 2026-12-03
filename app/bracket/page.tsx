import { Suspense } from "react";
import { connection } from "next/server";
import { getSiteData } from "@/lib/storage";
import { BracketPageClient } from "@/components/public/BracketPageClient";

async function BracketContent({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  await connection();
  const [data, params] = await Promise.all([getSiteData(), searchParams]);
  return (
    <BracketPageClient
      data={data}
      initialTournamentId={params?.id || ""}
    />
  );
}

export default function BracketPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0a0a0c] flex items-center justify-center text-xs uppercase tracking-widest text-zinc-500">
          Loading Bracket...
        </div>
      }
    >
      <BracketContent searchParams={searchParams} />
    </Suspense>
  );
}
