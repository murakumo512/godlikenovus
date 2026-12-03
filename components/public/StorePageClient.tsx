"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Images,
  PackageCheck,
  Search,
  ShoppingBag,
} from "lucide-react";
import { SiteData, StoreProduct } from "@/lib/types";
import { assetUrl } from "@/lib/base-path";
import { collectVisibleMediaList } from "@/lib/media";
import {
  formatRupiah,
  getStoreBadgeClass,
  resolveStoreCategory,
} from "@/lib/store-utils";
import { SmartMedia } from "./MediaDisplay";
import { OrderStatusModal } from "./OrderStatusModal";
import { SmoothScrollProvider } from "./SmoothScroll";

const ALL_KEY = "__ALL__";

export function StorePageClient({
  data,
  initialCategory = ALL_KEY,
}: {
  data: SiteData;
  initialCategory?: string;
}) {
  const visibleStore = (data.store || []).filter((p) => p.enabled !== false);
  const storeColoredBadges = data.branding.storeColoredBadges !== false;
  const storeGroupByCategory = data.branding.storeGroupByCategory !== false;
  const siteTheme = data.branding.siteTheme || "dark-crimson";
  const navbarLogo = data.branding.navbarLogo || data.branding.logoWhite;

  const [selectedCat, setSelectedCat] = useState(initialCategory || ALL_KEY);
  const [searchQuery, setSearchQuery] = useState("");
  const [orderStatusOpen, setOrderStatusOpen] = useState(false);

  const categoryMap = new Map<string, StoreProduct[]>();
  visibleStore.forEach((p) => {
    const cat = resolveStoreCategory(p);
    const arr = categoryMap.get(cat) || [];
    arr.push(p);
    categoryMap.set(cat, arr);
  });
  const categories = Array.from(categoryMap.keys());

  const featuredProduct =
    visibleStore.find((p) => /best\s*seller|limited/i.test(p.badge || "")) ||
    visibleStore[0] ||
    null;

  const filteredProducts = visibleStore.filter((p) => {
    if (
      selectedCat !== ALL_KEY &&
      categoryMap.has(selectedCat) &&
      resolveStoreCategory(p) !== selectedCat
    ) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        resolveStoreCategory(p).toLowerCase().includes(q) ||
        (p.badge || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const renderCard = (product: StoreProduct) => {
    const productMedia = collectVisibleMediaList(
      product.hiddenImages,
      product.image,
      product.images
    );
    return (
      <Link
        key={product.id}
        href={`/store/${encodeURIComponent(product.id)}`}
        className="godlike-card group overflow-hidden flex flex-col"
      >
        <div className="relative aspect-square bg-zinc-900/90 overflow-hidden">
          <SmartMedia
            src={product.image}
            alt={product.name}
            fit="contain-ambient"
            className="w-full h-full"
            imgClassName="group-hover:scale-105 transition duration-500"
            showVideoBadge
          />
          {product.badge && (
            <span
              className={`absolute top-2.5 left-2.5 z-10 rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${getStoreBadgeClass(
                product.badge,
                storeColoredBadges
              )}`}
            >
              {product.badge}
            </span>
          )}
          {productMedia.length > 1 && (
            <span className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-black/75 border border-white/20 px-2 py-0.5 text-[10px] font-semibold text-white">
              <Images className="w-3 h-3" />
              {productMedia.length}
            </span>
          )}
        </div>

        <div className="p-3.5 sm:p-4 border-t border-white/8 flex-1 flex flex-col justify-between gap-2.5">
          <div>
            <span className="block text-[11px] text-zinc-500">
              {resolveStoreCategory(product)}
            </span>
            <h3 className="font-display text-base sm:text-xl font-bold uppercase text-white group-hover:text-[#E11D2E] transition leading-snug break-words mt-0.5">
              {product.name}
            </h3>
          </div>

          <div className="pt-2.5 border-t border-white/8 flex items-center justify-between gap-2">
            <span className="font-display text-lg sm:text-xl font-bold text-white">
              {formatRupiah(product.price)}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-rose-400 group-hover:text-white transition">
              {product.inStock ? "Lihat Detail →" : "Habis"}
            </span>
          </div>
        </div>
      </Link>
    );
  };

  return (
    <SmoothScrollProvider>
      <div
        data-site-theme={siteTheme}
        className="min-h-screen bg-[#0a0a0c] text-zinc-100"
      >
        {/* Top Announcement Strip (Team Liquid Store inspired) */}
        <div className="godlike-sponsor-bg text-center py-2 px-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-rose-50">
          OFFICIAL MERCHANDISE · {data.branding.teamName} {data.branding.estYear}
        </div>

        {/* Clean Storefront Navbar */}
        <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0a0a0c]/92 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-6 min-w-0">
              <Link href="/store" className="flex items-center gap-2.5 shrink-0">
                {navbarLogo && (
                  <img
                    src={assetUrl(navbarLogo)}
                    alt={data.branding.teamName}
                    className="h-8 w-auto object-contain"
                  />
                )}
                <span className="font-display text-lg sm:text-xl font-bold uppercase tracking-wide text-white whitespace-nowrap">
                  GODLIKE <span className="text-[#E11D2E]">STORE</span>
                </span>
              </Link>

              <nav className="hidden md:flex items-center gap-5 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedCat(ALL_KEY)}
                  className={`text-xs font-semibold uppercase tracking-wider transition cursor-pointer whitespace-nowrap ${
                    selectedCat === ALL_KEY
                      ? "text-[#E11D2E]"
                      : "text-zinc-300 hover:text-white"
                  }`}
                >
                  All
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCat(cat)}
                    className={`text-xs font-semibold uppercase tracking-wider transition cursor-pointer whitespace-nowrap ${
                      selectedCat === cat
                        ? "text-[#E11D2E]"
                        : "text-zinc-300 hover:text-white"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
                <Link
                  href="/"
                  className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-zinc-400 hover:text-white transition whitespace-nowrap"
                >
                  {data.branding.teamName}
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </nav>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href="/"
                className="md:hidden text-xs font-semibold uppercase tracking-wider text-zinc-300 hover:text-white"
              >
                Home ↗
              </Link>
              <button
                type="button"
                onClick={() => setOrderStatusOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 hover:border-[#E11D2E]/70 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-100 hover:text-white transition cursor-pointer whitespace-nowrap"
              >
                <PackageCheck className="w-3.5 h-3.5 text-[#E11D2E]" />
                Cek Order
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-10">
          {/* Featured Drop Hero Banner (store.teamliquid.com inspired) */}
          {featuredProduct && selectedCat === ALL_KEY && !searchQuery && (
            <section className="godlike-sponsor-bg relative overflow-hidden rounded-2xl p-6 sm:p-10 md:p-12 shadow-2xl">
              <div
                className="godlike-sponsor-waves pointer-events-none absolute inset-0"
                aria-hidden="true"
              />
              <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center">
                <div className="md:col-span-7 space-y-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-black/35 border border-white/20 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-rose-100">
                    <ShoppingBag className="w-3 h-3" />
                    {featuredProduct.badge || "Featured Drop"}
                  </span>
                  <h1 className="font-display text-4xl sm:text-6xl font-bold uppercase text-white leading-[0.94]">
                    {featuredProduct.name}
                  </h1>
                  {featuredProduct.description && (
                    <p className="text-xs sm:text-sm text-rose-100/85 max-w-lg leading-relaxed line-clamp-2">
                      {featuredProduct.description}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <Link
                      href={`/store/${encodeURIComponent(featuredProduct.id)}`}
                      className="inline-flex items-center gap-2 rounded-lg bg-amber-400 hover:bg-amber-300 px-6 py-3 text-xs sm:text-sm font-bold uppercase tracking-wider text-zinc-950 transition shadow-lg"
                    >
                      Shop Now
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <span className="font-display text-2xl sm:text-3xl font-bold text-white">
                      {formatRupiah(featuredProduct.price)}
                    </span>
                  </div>
                </div>

                <div className="md:col-span-5 flex items-center justify-center">
                  <Link
                    href={`/store/${encodeURIComponent(featuredProduct.id)}`}
                    className="w-full max-w-[300px] aspect-square rounded-xl bg-black/25 border border-white/15 p-4 flex items-center justify-center overflow-hidden hover:scale-[1.02] transition duration-300"
                  >
                    <img
                      src={assetUrl(featuredProduct.image)}
                      alt={featuredProduct.name}
                      className="max-w-full max-h-full w-auto h-auto object-contain drop-shadow-[0_14px_28px_rgba(0,0,0,0.65)]"
                    />
                  </Link>
                </div>
              </div>
            </section>
          )}

          {/* Filter Pills + Search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setSelectedCat(ALL_KEY)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold uppercase tracking-wider transition cursor-pointer whitespace-nowrap ${
                  selectedCat === ALL_KEY
                    ? "bg-white text-zinc-950"
                    : "bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]"
                }`}
              >
                All ({visibleStore.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCat(cat)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold uppercase tracking-wider transition cursor-pointer whitespace-nowrap ${
                    selectedCat === cat
                      ? "bg-white text-zinc-950"
                      : "bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]"
                  }`}
                >
                  {cat} ({categoryMap.get(cat)?.length || 0})
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari merch..."
                className="w-full rounded-lg border border-white/12 bg-zinc-900/80 pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:border-[#E11D2E] focus:outline-none"
              />
            </div>
          </div>

          {/* Product Catalog */}
          {filteredProducts.length === 0 ? (
            <div className="godlike-card p-10 text-center text-sm text-zinc-400">
              Produk tidak ditemukan.
            </div>
          ) : storeGroupByCategory &&
            selectedCat === ALL_KEY &&
            !searchQuery.trim() ? (
            <div className="space-y-12">
              {categories.map((cat) => {
                const list = categoryMap.get(cat) || [];
                return (
                  <section key={cat} className="space-y-5">
                    <div className="flex items-center justify-between border-b border-white/8 pb-2.5">
                      <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white flex items-center gap-2.5">
                        <span className="w-1.5 h-6 rounded-full bg-[#E11D2E]" />
                        {cat}
                      </h2>
                      <span className="text-xs font-medium text-zinc-400">
                        {list.length} Produk
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
                      {list.map(renderCard)}
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
              {filteredProducts.map(renderCard)}
            </div>
          )}
        </main>

        <OrderStatusModal
          open={orderStatusOpen}
          mode="order"
          onClose={() => setOrderStatusOpen(false)}
        />
      </div>
    </SmoothScrollProvider>
  );
}
