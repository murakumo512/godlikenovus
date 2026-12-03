"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Search } from "lucide-react";
import { SiteData, StoreProduct } from "@/lib/types";
import { assetUrl } from "@/lib/base-path";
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

  // Frameless Team Liquid Product Tile
  const renderCard = (product: StoreProduct) => (
    <Link
      key={product.id}
      href={`/store/${encodeURIComponent(product.id)}`}
      className="group flex flex-col"
    >
      <div className="tl-media-tile aspect-square w-full">
        <SmartMedia
          src={product.image}
          alt={product.name}
          fit="contain-ambient"
          className="w-full h-full"
          imgClassName="group-hover:scale-[1.03] transition duration-500 ease-out"
          showVideoBadge
        />
        {product.badge && (
          <span
            className={`absolute top-3 left-3 z-10 rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase ${getStoreBadgeClass(
              product.badge,
              storeColoredBadges
            )}`}
          >
            {product.badge}
          </span>
        )}
      </div>

      <div className="pt-3.5 space-y-1">
        <h3 className="font-display text-sm sm:text-base font-bold uppercase text-white group-hover:text-zinc-300 transition leading-snug break-words">
          {product.name}
        </h3>
        <span className="block text-xs text-zinc-400">
          {resolveStoreCategory(product)}
        </span>
        <span className="block text-sm font-semibold text-[#f5c451] pt-0.5">
          {formatRupiah(product.price)}
        </span>
      </div>
    </Link>
  );

  return (
    <SmoothScrollProvider>
      <div
        data-site-theme={siteTheme}
        className="min-h-screen bg-[#08090d] text-zinc-100"
      >
        {/* Subtle Top Announcement Bar (store.teamliquid.com style) */}
        <div className="bg-[#0e1017] border-b border-white/[0.06] text-center py-2 px-4 text-xs font-medium text-zinc-300">
          Official Merchandise · {data.branding.teamName}
        </div>

        {/* Minimal Storefront Navbar */}
        <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#08090d]/90 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-8 min-w-0">
              <Link href="/store" className="flex items-center gap-2.5 shrink-0">
                {navbarLogo && (
                  <img
                    src={assetUrl(navbarLogo)}
                    alt={data.branding.teamName}
                    className="h-8 w-auto object-contain"
                  />
                )}
                <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap">
                  Godlike Store
                </span>
              </Link>

              <nav className="hidden md:flex items-center gap-6 text-sm font-medium overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedCat(ALL_KEY)}
                  className={`transition cursor-pointer whitespace-nowrap ${
                    selectedCat === ALL_KEY
                      ? "text-white"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  All
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCat(cat)}
                    className={`transition cursor-pointer whitespace-nowrap ${
                      selectedCat === cat
                        ? "text-white"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
                <Link
                  href="/"
                  className="inline-flex items-center gap-1 text-zinc-400 hover:text-white transition whitespace-nowrap"
                >
                  {data.branding.teamName}
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </nav>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <Link
                href="/"
                className="md:hidden text-xs font-medium text-zinc-400 hover:text-white"
              >
                Home ↗
              </Link>
              <button
                type="button"
                onClick={() => setOrderStatusOpen(true)}
                className="rounded-lg bg-white/[0.06] hover:bg-white/[0.12] px-3.5 py-2 text-xs sm:text-sm font-medium text-zinc-100 transition cursor-pointer whitespace-nowrap"
              >
                Cek Order
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
          {/* Featured Collection Hero (store.teamliquid.com style) */}
          {featuredProduct && selectedCat === ALL_KEY && !searchQuery && (
            <section className="godlike-sponsor-bg relative overflow-hidden rounded-2xl p-7 sm:p-12 md:p-14">
              <div
                className="godlike-sponsor-waves pointer-events-none absolute inset-0"
                aria-hidden="true"
              />
              <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                <div className="md:col-span-7 space-y-4">
                  <span className="inline-block text-xs font-semibold text-rose-200">
                    {featuredProduct.badge || "Featured Collection"}
                  </span>
                  <h1 className="font-display text-3xl sm:text-5xl font-bold text-white leading-[1.05]">
                    {featuredProduct.name}
                  </h1>
                  {featuredProduct.description && (
                    <p className="text-sm text-rose-100/85 max-w-lg leading-relaxed line-clamp-2">
                      {featuredProduct.description}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-5 pt-2">
                    <Link
                      href={`/store/${encodeURIComponent(featuredProduct.id)}`}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#f5c451] hover:bg-amber-300 px-6 py-3 text-sm font-semibold text-zinc-950 transition"
                    >
                      Shop Now
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <span className="font-display text-xl sm:text-2xl font-bold text-white">
                      {formatRupiah(featuredProduct.price)}
                    </span>
                  </div>
                </div>

                <div className="md:col-span-5 flex items-center justify-center">
                  <Link
                    href={`/store/${encodeURIComponent(featuredProduct.id)}`}
                    className="w-full max-w-[300px] aspect-square flex items-center justify-center p-2 hover:scale-[1.03] transition duration-500"
                  >
                    <img
                      src={assetUrl(featuredProduct.image)}
                      alt={featuredProduct.name}
                      className="max-w-full max-h-full w-auto h-auto object-contain drop-shadow-[0_18px_36px_rgba(0,0,0,0.55)]"
                    />
                  </Link>
                </div>
              </div>
            </section>
          )}

          {/* Category Pills + Search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setSelectedCat(ALL_KEY)}
                className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                  selectedCat === ALL_KEY
                    ? "bg-white text-zinc-950"
                    : "text-zinc-400 hover:text-white hover:bg-white/[0.04]"
                }`}
              >
                All
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCat(cat)}
                  className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                    selectedCat === cat
                      ? "bg-white text-zinc-950"
                      : "text-zinc-400 hover:text-white hover:bg-white/[0.04]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                className="w-full rounded-lg border border-white/[0.08] bg-[#11131a] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-white/35 focus:outline-none transition"
              />
            </div>
          </div>

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="py-16 text-center text-sm text-zinc-400 border-t border-white/[0.06]">
              Produk tidak ditemukan.
            </div>
          ) : storeGroupByCategory &&
            selectedCat === ALL_KEY &&
            !searchQuery.trim() ? (
            <div className="space-y-14">
              {categories.map((cat) => {
                const list = categoryMap.get(cat) || [];
                return (
                  <section key={cat} className="space-y-6">
                    <div className="flex items-baseline justify-between">
                      <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                        {cat}
                      </h2>
                      <span className="text-xs text-zinc-500">
                        {list.length} items
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10">
                      {list.map(renderCard)}
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10">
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
