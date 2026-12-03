"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  PackageCheck,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { SiteData, StoreProduct } from "@/lib/types";
import { assetUrl, BASE_PATH } from "@/lib/base-path";
import { collectVisibleMediaList } from "@/lib/media";
import { DEFAULT_STORE_WA_TEMPLATE } from "@/lib/default-data";
import { renderWhatsappTemplate } from "@/lib/template-utils";
import {
  formatRupiah,
  getStoreBadgeClass,
  isNonApparelProduct,
  resolveStoreCategory,
} from "@/lib/store-utils";
import { LightboxMediaItem, MediaLightbox, SmartMedia } from "./MediaDisplay";
import { OrderStatusModal } from "./OrderStatusModal";
import { SmoothScrollProvider } from "./SmoothScroll";

export function ProductDetailClient({
  data,
  product,
}: {
  data: SiteData;
  product: StoreProduct;
}) {
  const mediaList = collectVisibleMediaList(
    product.hiddenImages,
    product.image,
    product.images
  );
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxItem, setLightboxItem] = useState<LightboxMediaItem | null>(
    null
  );
  const [orderStatusOpen, setOrderStatusOpen] = useState(false);

  const smartHideNonApparel =
    data.branding.storeSmartHideNonApparel !== false;
  const storeColoredBadges = data.branding.storeColoredBadges !== false;
  const nonApparel = isNonApparelProduct(product);
  const showSizeField = product.hideSizeField
    ? false
    : smartHideNonApparel
      ? !nonApparel
      : (product.sizes?.length ?? 0) > 0;
  const showNotesField = product.hideNotesField
    ? false
    : smartHideNonApparel
      ? !nonApparel
      : true;

  const [size, setSize] = useState(product.sizes?.[0] || "L");
  const [qtyText, setQtyText] = useState("1");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const parsedQty = Math.max(1, parseInt(qtyText || "1", 10) || 1);
  const totalPrice = product.price * parsedQty;
  const effectiveSize = showSizeField ? size : "-";
  const effectiveNotes = showNotesField ? notes || "-" : "-";

  const templates = data.templates;
  const whatsappNumber =
    data.branding.storeWhatsappNumber || data.branding.whatsappNumber;
  const navbarLogo = data.branding.navbarLogo || data.branding.logoWhite;
  const siteTheme = data.branding.siteTheme || "dark-crimson";

  const otherProducts = (data.store || [])
    .filter((p) => p.enabled !== false && p.id !== product.id)
    .slice(0, 4);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    let orderCode = "";
    try {
      const res = await fetch(`${BASE_PATH}/api/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          productName: product.name,
          size: effectiveSize,
          qty: parsedQty,
          unitPrice: product.price,
          customerName: name,
          customerPhone: phone,
          address,
          notes: effectiveNotes,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { order?: { orderCode: string } };
        orderCode = json.order?.orderCode || "";
      }
    } catch {
      // continue to WhatsApp even if offline
    } finally {
      setSubmitting(false);
    }

    const cleanNumber = whatsappNumber.replace(/[^0-9]/g, "");
    const rawTemplate =
      templates.storeWhatsappTemplate || DEFAULT_STORE_WA_TEMPLATE;

    const baseMessage = renderWhatsappTemplate(rawTemplate, {
      product: product.name,
      category: resolveStoreCategory(product),
      price: formatRupiah(product.price),
      size: effectiveSize,
      qty: parsedQty,
      total: formatRupiah(totalPrice),
      name,
      phone,
      address,
      notes: effectiveNotes,
    });
    const message = orderCode
      ? `${baseMessage}\n\nKode Pesanan: *${orderCode}*`
      : baseMessage;

    window.open(
      `https://wa.me/${cleanNumber}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const currentMedia = mediaList[activeIdx] || product.image;

  return (
    <SmoothScrollProvider>
      <div
        data-site-theme={siteTheme}
        className="min-h-screen bg-[#0a0a0c] text-zinc-100"
      >
        {/* Top Sticky Store Header */}
        <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0a0a0c]/92 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
            <Link
              href="/store"
              className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold uppercase tracking-wider text-zinc-200 hover:text-white transition"
            >
              <ArrowLeft className="w-4 h-4 text-[#E11D2E]" />
              Kembali ke Store
            </Link>

            <Link href="/" className="hidden sm:flex items-center gap-2.5">
              {navbarLogo && (
                <img
                  src={assetUrl(navbarLogo)}
                  alt={data.branding.teamName}
                  className="h-8 w-auto object-contain"
                />
              )}
              <span className="font-display text-lg font-bold uppercase tracking-wide text-white">
                GODLIKE <span className="text-[#E11D2E]">STORE</span>
              </span>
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
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-14">
          {/* Breadcrumb */}
          <nav className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            <Link href="/" className="hover:text-white transition">
              Home
            </Link>
            <span>›</span>
            <Link href="/store" className="hover:text-white transition">
              Store
            </Link>
            <span>›</span>
            <span className="text-zinc-200 font-medium">{product.name}</span>
          </nav>

          {/* Team Liquid Product Detail 2-Column Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left: Vertical Thumbnail Rail + Uncropped Main Stage */}
            <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-3 sm:gap-4">
              {mediaList.length > 1 && (
                <div className="flex sm:flex-col gap-2 overflow-x-auto sm:overflow-y-auto sm:max-h-[560px] no-scrollbar shrink-0">
                  {mediaList.map((mUrl, idx) => (
                    <button
                      key={`${mUrl}-${idx}`}
                      type="button"
                      onClick={() => setActiveIdx(idx)}
                      className={`w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 bg-zinc-900 shrink-0 transition cursor-pointer ${
                        idx === activeIdx
                          ? "border-[#E11D2E]"
                          : "border-white/10 opacity-65 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={assetUrl(mUrl)}
                        alt={`${product.name} ${idx + 1}`}
                        className="w-full h-full object-contain p-1"
                      />
                    </button>
                  ))}
                </div>
              )}

              <div className="relative flex-1 rounded-2xl border border-white/10 bg-zinc-950 overflow-hidden aspect-square sm:aspect-[4/4.2] flex items-center justify-center">
                <div
                  onClick={() =>
                    setLightboxItem({
                      url: currentMedia,
                      items: mediaList,
                      initialIndex: activeIdx,
                      title: product.name,
                      caption: product.description,
                    })
                  }
                  title="Klik untuk zoom penuh"
                  className="w-full h-full cursor-zoom-in"
                >
                  <SmartMedia
                    src={currentMedia}
                    alt={product.name}
                    fit="contain-ambient"
                    className="w-full h-full"
                    controls
                    mutedLoop={false}
                  />
                </div>

                {mediaList.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIdx(
                          (i) => (i - 1 + mediaList.length) % mediaList.length
                        )
                      }
                      className="absolute left-3 top-1/2 -translate-y-1/2 z-10 rounded-full bg-black/70 hover:bg-[#E11D2E] border border-white/15 p-2 text-white transition cursor-pointer"
                      aria-label="Foto sebelumnya"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIdx((i) => (i + 1) % mediaList.length)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-10 rounded-full bg-black/70 hover:bg-[#E11D2E] border border-white/15 p-2 text-white transition cursor-pointer"
                      aria-label="Foto berikutnya"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Right: Product Info + Direct Order Form */}
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-2 border-b border-white/10 pb-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    {resolveStoreCategory(product)}
                  </span>
                  {product.badge && (
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${getStoreBadgeClass(
                        product.badge,
                        storeColoredBadges
                      )}`}
                    >
                      {product.badge}
                    </span>
                  )}
                </div>

                <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-white leading-tight">
                  {product.name}
                </h1>

                <div className="font-display text-2xl sm:text-3xl font-bold text-[#E11D2E]">
                  {formatRupiah(product.price)}
                </div>

                {product.description && (
                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed pt-1">
                    {product.description}
                  </p>
                )}
              </div>

              {/* Order Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div
                  className={
                    showSizeField
                      ? "grid grid-cols-1 sm:grid-cols-2 gap-4"
                      : "grid grid-cols-1 gap-4"
                  }
                >
                  {showSizeField && (
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                        {templates.storeSizeLabel || "Ukuran Baju"}
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {product.sizes.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setSize(s)}
                            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition border cursor-pointer ${
                              size === s
                                ? "bg-[#E11D2E] border-[#E11D2E] text-white"
                                : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600"
                            }`}
                          >
                            {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                      {templates.storeQtyLabel || "Jumlah (Qty)"}
                    </label>
                    <div className="flex items-center rounded-lg border border-zinc-800 bg-zinc-900/90 overflow-hidden">
                      <button
                        type="button"
                        onClick={() =>
                          setQtyText(String(Math.max(1, parsedQty - 1)))
                        }
                        className="px-3.5 py-2 text-sm font-bold text-zinc-300 hover:bg-zinc-800 hover:text-white cursor-pointer"
                      >
                        −
                      </button>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        required
                        value={qtyText}
                        onChange={(e) =>
                          setQtyText(e.target.value.replace(/[^0-9]/g, ""))
                        }
                        onBlur={() => {
                          if (!qtyText || parseInt(qtyText, 10) < 1)
                            setQtyText("1");
                        }}
                        className="w-full bg-transparent px-2 py-2 text-center text-sm font-semibold text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setQtyText(String(parsedQty + 1))}
                        className="px-3.5 py-2 text-sm font-bold text-zinc-300 hover:bg-zinc-800 hover:text-white cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                      {templates.storeNameLabel || "Nama Lengkap *"}
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={
                        templates.storeNamePlaceholder || "Contoh: Budi Santoso"
                      }
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#E11D2E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                      {templates.storePhoneLabel || "No. WhatsApp *"}
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={
                        templates.storePhonePlaceholder || "0812xxxxxxxx"
                      }
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#E11D2E] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                    {templates.storeAddressLabel || "Alamat Pengiriman *"}
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={
                      templates.storeAddressPlaceholder ||
                      "Alamat lengkap, kecamatan, kota, kode pos"
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-3.5 py-2 text-sm text-white placeholder-zinc-500 focus:border-[#E11D2E] focus:outline-none"
                  />
                </div>

                {showNotesField && (
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                      {templates.storeNotesLabel || "Catatan (Opsional)"}
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={
                        templates.storeNotesPlaceholder ||
                        "Custom IGN di punggung / catatan kurir"
                      }
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-[#E11D2E] focus:outline-none"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between rounded-xl bg-zinc-900/80 border border-zinc-800 px-4 py-3">
                  <span className="text-xs uppercase tracking-wider text-zinc-400">
                    {templates.storeTotalLabel || "Total Estimasi"}
                  </span>
                  <span className="font-display text-xl font-bold text-white">
                    {formatRupiah(totalPrice)}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={!product.inStock || submitting}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#E11D2E] hover:bg-red-600 disabled:bg-zinc-800 disabled:text-zinc-500 py-3.5 text-sm font-semibold uppercase tracking-wider text-white transition cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  {submitting
                    ? "Memproses Pesanan..."
                    : product.inStock
                      ? templates.storeSubmitButtonText ||
                        "Kirim Pesanan ke WhatsApp"
                      : "Stok Habis"}
                </button>
              </form>

              {/* Trust Badges (Team Liquid Product Page inspired) */}
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/10 text-center">
                <div className="rounded-lg bg-white/[0.02] border border-white/8 p-2.5 flex flex-col items-center gap-1">
                  <ShieldCheck className="w-4 h-4 text-[#E11D2E]" />
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-300">
                    Official Merch
                  </span>
                </div>
                <div className="rounded-lg bg-white/[0.02] border border-white/8 p-2.5 flex flex-col items-center gap-1">
                  <Truck className="w-4 h-4 text-[#E11D2E]" />
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-300">
                    Kirim Seluruh ID
                  </span>
                </div>
                <div className="rounded-lg bg-white/[0.02] border border-white/8 p-2.5 flex flex-col items-center gap-1">
                  <PackageCheck className="w-4 h-4 text-[#E11D2E]" />
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-300">
                    Track Order
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Related Products */}
          {otherProducts.length > 0 && (
            <section className="space-y-5 pt-6 border-t border-white/10">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white">
                  Produk Lainnya
                </h2>
                <Link
                  href="/store"
                  className="text-xs sm:text-sm font-semibold text-amber-300 hover:text-amber-200 transition"
                >
                  Lihat Semua →
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-5">
                {otherProducts.map((p) => (
                  <Link
                    key={p.id}
                    href={`/store/${encodeURIComponent(p.id)}`}
                    className="godlike-card group overflow-hidden flex flex-col"
                  >
                    <div className="relative aspect-square bg-zinc-900 overflow-hidden">
                      <SmartMedia
                        src={p.image}
                        alt={p.name}
                        fit="contain-ambient"
                        className="w-full h-full"
                        imgClassName="group-hover:scale-105 transition duration-500"
                      />
                    </div>
                    <div className="p-3 border-t border-white/8">
                      <h3 className="font-display text-sm sm:text-base font-bold uppercase text-white group-hover:text-[#E11D2E] transition leading-snug break-words">
                        {p.name}
                      </h3>
                      <span className="block font-display text-sm sm:text-base font-bold text-zinc-300 mt-1">
                        {formatRupiah(p.price)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </main>

        <OrderStatusModal
          open={orderStatusOpen}
          mode="order"
          onClose={() => setOrderStatusOpen(false)}
        />
        <MediaLightbox
          item={lightboxItem}
          onClose={() => setLightboxItem(null)}
        />
      </div>
    </SmoothScrollProvider>
  );
}
