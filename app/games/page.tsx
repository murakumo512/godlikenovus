import { Suspense } from "react";
import { connection } from "next/server";
import { getSiteData } from "@/lib/storage";
import { GamesDirectoryClient } from "@/components/public/GamesDirectoryClient";

async function GamesContent() {
  await connection();
  const data = await getSiteData();
  return <GamesDirectoryClient data={data} />;
}

export default function GamesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#08090d] flex items-center justify-center text-xs uppercase tracking-widest text-zinc-500">
          Loading Teams...
        </div>
      }
    >
      <GamesContent />
    </Suspense>
  );
}
