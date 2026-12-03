import { Suspense } from "react";
import { connection } from "next/server";
import { getSiteData } from "@/lib/storage";
import { listScrimRequests } from "@/lib/orders-scrim";
import {
  PublicScrimItem,
  StatusCenterClient,
  StatusTab,
} from "@/components/public/StatusCenterClient";

async function StatusContent({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await connection();
  const [data, allScrims, params] = await Promise.all([
    getSiteData(),
    listScrimRequests(),
    searchParams,
  ]);

  const rawTab = (params?.tab || "scrim").toLowerCase();
  const initialTab: StatusTab =
    rawTab === "order"
      ? "order"
      : rawTab === "tournament"
      ? "tournament"
      : "scrim";

  const initialScrimHistory: PublicScrimItem[] = allScrims.map((s) => ({
    id: s.id,
    scrimCode: s.scrimCode,
    teamName: s.teamName,
    gameName: s.gameName,
    preferredDate: s.preferredDate,
    preferredTime: s.preferredTime,
    format: s.format,
    status: s.status,
    adminNote: s.adminNote || "",
    createdAt: s.createdAt,
  }));

  return (
    <StatusCenterClient
      data={data}
      initialTab={initialTab}
      initialScrimHistory={initialScrimHistory}
    />
  );
}

export default function StatusPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#16040a] flex items-center justify-center text-xs uppercase tracking-widest text-rose-200/60">
          Loading Status Center...
        </div>
      }
    >
      <StatusContent searchParams={searchParams} />
    </Suspense>
  );
}
