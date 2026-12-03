import { StoreProduct } from "./types";

export function formatRupiah(n: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}

export function getStoreBadgeClass(badge: string, colored = true): string {
  if (!colored) {
    return "bg-black/80 text-white";
  }
  const key = badge.trim().toLowerCase();
  if (/best\s*seller|bestseller|hot|populer|favorit/.test(key)) {
    return "bg-amber-400 text-zinc-950 border border-amber-300/80 shadow-sm";
  }
  if (/limited|exclusive|eksklusif|rare|terbatas/.test(key)) {
    return "bg-[#E11D2E] text-white border border-rose-400/60 shadow-sm";
  }
  if (/available|\bavail\b|ready|in\s*stock|tersedia/.test(key)) {
    return "bg-emerald-600 text-white border border-emerald-400/60 shadow-sm";
  }
  if (/pre[\s-]*order|\bpo\b/.test(key)) {
    return "bg-sky-600 text-white border border-sky-400/60 shadow-sm";
  }
  if (/sold\s*out|habis|out\s*of\s*stock/.test(key)) {
    return "bg-zinc-800/95 text-zinc-400 border border-zinc-600/60";
  }
  return "bg-zinc-900/90 text-white border border-white/20";
}

export function resolveStoreCategory(product: StoreProduct): string {
  const raw = (product.category || "").trim();
  const isGeneric =
    !raw ||
    /^(merchandise|merch|official\s*merch|umum|store|produk|product|lainnya)$/i.test(
      raw
    );
  if (!isGeneric) return raw;
  const name = product.name || "";
  if (/jersey/i.test(name)) return "Jersey";
  if (/kaos|t-shirt|tshirt|baju|hoodie|jaket|jacket|polo/i.test(name))
    return "Apparel";
  if (/lanyard/i.test(name)) return "Lanyard";
  if (/topi|cap|hat|beanie/i.test(name)) return "Topi";
  if (/gelang|wristband|bracelet/i.test(name)) return "Gelang";
  if (
    /stiker|sticker|keychain|gantungan|pin|patch|mug|tumbler|mousepad/i.test(
      name
    )
  )
    return "Aksesoris";
  return raw || "Merchandise";
}

export function isNonApparelProduct(product: StoreProduct): boolean {
  const realSizes = (product.sizes || [])
    .map((s) => s.trim())
    .filter((s) => s !== "" && s !== "-" && s.toLowerCase() !== "none");
  if (realSizes.length === 0) return true;
  const hay = `${product.category || ""} ${product.name || ""}`;
  const looksApparel =
    /\b(jersey|kaos|t-shirt|tshirt|baju|hoodie|jaket|jacket|kemeja|polo|celana|apparel)\b/i.test(
      hay
    );
  const looksNonApparel =
    /\b(lanyard|topi|cap|hat|beanie|gelang|wristband|bracelet|stiker|sticker|keychain|gantungan|pin|patch|mug|tumbler|mousepad|tas|totebag)\b/i.test(
      hay
    );
  if (looksNonApparel && !looksApparel) return true;
  return false;
}
