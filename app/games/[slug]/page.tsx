import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getSiteData } from "@/lib/storage";
import { GameDetailClient } from "@/components/public/GameDetailClient";

async function GameDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();
  const [data, resolvedParams] = await Promise.all([getSiteData(), params]);
  const key = decodeURIComponent(resolvedParams.slug || "").toLowerCase();
  const game = (data.games || []).find(
    (g) =>
      g.enabled !== false &&
      ((g.slug || "").toLowerCase() === key || g.id.toLowerCase() === key)
  );
  if (!game) {
    notFound();
  }
  return <GameDetailClient data={data} game={game} />;
}

export default function GameDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#08090d] flex items-center justify-center text-xs uppercase tracking-widest text-zinc-500">
          Loading Division...
        </div>
      }
    >
      <GameDetailContent params={params} />
    </Suspense>
  );
}
