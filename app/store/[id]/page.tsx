import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getSiteData } from "@/lib/storage";
import { ProductDetailClient } from "@/components/public/ProductDetailClient";

async function ProductDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const [data, resolvedParams] = await Promise.all([getSiteData(), params]);
  const targetId = decodeURIComponent(resolvedParams.id || "");
  const product = (data.store || []).find(
    (p) => p.id === targetId && p.enabled !== false
  );
  if (!product) {
    notFound();
  }
  return <ProductDetailClient data={data} product={product} />;
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0a0a0c] flex items-center justify-center text-xs uppercase tracking-widest text-zinc-500">
          Loading Product...
        </div>
      }
    >
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
