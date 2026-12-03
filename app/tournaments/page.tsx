import { Suspense } from "react";
import { connection } from "next/server";
import { getSiteData } from "@/lib/storage";
import { TournamentsPageClient } from "@/components/public/TournamentsPageClient";

async function TournamentsContent({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  await connection();
  const [data, params] = await Promise.all([getSiteData(), searchParams]);
  return (
    <TournamentsPageClient
      data={data}
      initialTournamentId={params?.id || ""}
    />
  );
}

export default function TournamentsPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0a0a0c] flex items-center justify-center text-xs uppercase tracking-widest text-zinc-500">
          Loading Tournaments...
        </div>
      }
    >
      <TournamentsContent searchParams={searchParams} />
    </Suspense>
  );
}
