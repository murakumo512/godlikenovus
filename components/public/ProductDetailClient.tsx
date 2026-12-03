"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Loader2,
  MessageCircle,
  PackageCheck,
  ShieldCheck,
  Trash2,
  Truck,
  Upload,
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
  const [descOpen, setDescOpen] = useState(true);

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
  const [customValues, setCustomValues] = useState<Record<string, string>>({});
  const [uploadingFieldId, setUploadingFieldId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const extraStoreFields = [
    ...(data.storeFormFields || []),
    ...(product.customFields || []),
  ].filter((f) => f.enabled !== false);

  const handleUploadCustomFile = async (fieldId: string, file: File) => {
    setUploadingFieldId(fieldId);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`${BASE_PATH}/api/tournaments/upload`, {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as { url?: string };
      if (res.ok && json.url) {
        setCustomValues((prev) => ({ ...prev, [fieldId]: json.url! }));
      }
    } finally {
      setUploadingFieldId(null);
    }
  };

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
    const customAnswers = extraStoreFields.map((f) => ({
      label: f.label,
      value: (customValues[f.id] || "").trim() || "-",
      type: f.type,
    }));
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
          customAnswers: customAnswers.length > 0 ? customAnswers : undefined,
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
    const extraText = customAnswers
      .filter((a) => a.value !== "-")
      .map((a) => `${a.label}: ${a.type === "file" ? "(Terlampir)" : a.value}`)
      .join("\n");
    const withExtras = extraText ? `${baseMessage}\n${extraText}` : baseMessage;
    const message = orderCode
      ? `${withExtras}\n\nKode Pesanan: *${orderCode}*`
      : withExtras;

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
        className="min-h-screen bg-[#08090d] text-zinc-100"
      >
        {/* Minimal Storefront Header */}
        <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#08090d]/90 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-8">
              <Link href="/store" className="flex items-center gap-2.5 shrink-0">
                {navbarLogo && (
                  <img
                    src={assetUrl(navbarLogo)}
                    alt={data.branding.teamName}
                    className="h-8 w-auto object-contain"
                  />
                )}
                <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white">
                  Godlike Store
                </span>
              </Link>

              <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
                <Link
                  href="/store"
                  className="text-zinc-400 hover:text-white transition"
                >
                  All Products
                </Link>
                <Link
                  href="/"
                  className="text-zinc-400 hover:text-white transition"
                >
                  {data.branding.teamName}
                </Link>
              </nav>
            </div>

            <button
              type="button"
              onClick={() => setOrderStatusOpen(true)}
              className="rounded-lg bg-white/[0.06] hover:bg-white/[0.12] px-3.5 py-2 text-xs sm:text-sm font-medium text-zinc-100 transition cursor-pointer whitespace-nowrap"
            >
              Cek Order
            </button>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-20 space-y-16">
          {/* Breadcrumb */}
          <nav className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            <Link href="/" className="hover:text-white transition">
              Home
            </Link>
            <span className="text-zinc-600">›</span>
            <Link href="/store" className="hover:text-white transition">
              Store
            </Link>
            <span className="text-zinc-600">›</span>
            <span className="text-zinc-100 font-medium">{product.name}</span>
          </nav>

          {/* Team Liquid 2-Column Product Detail Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Left: Vertical Thumbnail Rail + Clean Studio Stage */}
            <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-3 sm:gap-4">
              {mediaList.length > 1 && (
                <div className="flex sm:flex-col gap-2.5 overflow-x-auto sm:overflow-y-auto sm:max-h-[560px] no-scrollbar shrink-0">
                  {mediaList.map((mUrl, idx) => (
                    <button
                      key={`${mUrl}-${idx}`}
                      type="button"
                      onClick={() => setActiveIdx(idx)}
                      className={`w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border bg-[#12151e] shrink-0 transition cursor-pointer ${
                        idx === activeIdx
                          ? "border-white"
                          : "border-white/[0.06] opacity-60 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={assetUrl(mUrl)}
                        alt={`${product.name} ${idx + 1}`}
                        className="w-full h-full object-contain p-1.5"
                      />
                    </button>
                  ))}
                </div>
              )}

              <div className="tl-media-tile flex-1 aspect-square sm:aspect-[4/4.3] flex items-center justify-center">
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
                      className="absolute left-3 top-1/2 -translate-y-1/2 z-10 rounded-full bg-black/60 hover:bg-black/85 p-2 text-white transition cursor-pointer"
                      aria-label="Sebelumnya"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveIdx((i) => (i + 1) % mediaList.length)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-10 rounded-full bg-black/60 hover:bg-black/85 p-2 text-white transition cursor-pointer"
                      aria-label="Berikutnya"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Right: Clean Frameless Editorial Product Info & Order Form */}
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-2.5 border-b border-white/[0.07] pb-5">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-medium text-zinc-400">
                    {resolveStoreCategory(product)}
                  </span>
                  {product.badge && (
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${getStoreBadgeClass(
                        product.badge,
                        storeColoredBadges
                      )}`}
                    >
                      {product.badge}
                    </span>
                  )}
                </div>

                <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase text-white leading-tight">
                  {product.name}
                </h1>

                <div className="font-display text-xl sm:text-2xl font-bold text-[#f5c451]">
                  {formatRupiah(product.price)}
                </div>
              </div>

              {/* Order Form */}
              <form onSubmit={handleSubmit} className="space-y-5">
                {showSizeField && (
                  <div>
                    <label className="block text-sm font-medium text-zinc-200 mb-2">
                      {templates.storeSizeLabel || "Size"}
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {product.sizes.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setSize(s)}
                          className={`px-4 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                            size === s
                              ? "bg-white text-zinc-950"
                              : "bg-[#11131a] border border-white/[0.08] text-zinc-300 hover:border-white/25 hover:text-white"
                          }`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-zinc-200 mb-2">
                    {templates.storeQtyLabel || "Jumlah"}
                  </label>
                  <div className="inline-flex items-center rounded-lg border border-white/[0.08] bg-[#11131a] overflow-hidden">
                    <button
                      type="button"
                      onClick={() =>
                        setQtyText(String(Math.max(1, parsedQty - 1)))
                      }
                      className="px-4 py-2.5 text-sm font-semibold text-zinc-300 hover:bg-white/[0.05] hover:text-white cursor-pointer"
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
                      className="w-14 bg-transparent py-2.5 text-center text-sm font-semibold text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setQtyText(String(parsedQty + 1))}
                      className="px-4 py-2.5 text-sm font-semibold text-zinc-300 hover:bg-white/[0.05] hover:text-white cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                      Nama Lengkap
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={
                        templates.storeNamePlaceholder || "Contoh: Budi Santoso"
                      }
                      className="w-full rounded-lg border border-white/[0.08] bg-[#11131a] px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-white/35 focus:outline-none transition"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                      Nomor WhatsApp
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={
                        templates.storePhonePlaceholder || "0812xxxxxxxx"
                      }
                      className="w-full rounded-lg border border-white/[0.08] bg-[#11131a] px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-white/35 focus:outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                    Alamat Pengiriman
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
                    className="w-full rounded-lg border border-white/[0.08] bg-[#11131a] px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-white/35 focus:outline-none transition"
                  />
                </div>

                {showNotesField && (
                  <div>
                    <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                      Catatan (Opsional)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={
                        templates.storeNotesPlaceholder ||
                        "Custom IGN di punggung / catatan kurir"
                      }
                      className="w-full rounded-lg border border-white/[0.08] bg-[#11131a] px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-white/35 focus:outline-none transition"
                    />
                  </div>
                )}

                {/* Dynamic Admin-Configured Store Custom Fields */}
                {extraStoreFields.map((field) => {
                  const val = customValues[field.id] || "";
                  if (field.type === "radio") {
                    return (
                      <div key={field.id}>
                        <label className="block text-sm font-medium text-zinc-200 mb-2">
                          {field.label}
                          {field.required && (
                            <span className="text-zinc-500 ml-1">*</span>
                          )}
                        </label>
                        {field.helper && (
                          <p className="text-xs text-zinc-400 mb-2">
                            {field.helper}
                          </p>
                        )}
                        <div className="flex flex-wrap gap-2">
                          {(field.options || []).map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                setCustomValues((prev) => ({
                                  ...prev,
                                  [field.id]: opt,
                                }))
                              }
                              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                                val === opt
                                  ? "bg-white text-zinc-950"
                                  : "bg-[#11131a] border border-white/[0.08] text-zinc-300 hover:border-white/25"
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  }
                  if (field.type === "checkbox") {
                    const checked = val === "YA";
                    return (
                      <button
                        key={field.id}
                        type="button"
                        onClick={() =>
                          setCustomValues((prev) => ({
                            ...prev,
                            [field.id]: checked ? "" : "YA",
                          }))
                        }
                        className="w-full text-left flex items-start gap-3 py-1 group cursor-pointer"
                      >
                        <span
                          className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ${
                            checked
                              ? "bg-white border-white text-zinc-950"
                              : "border-white/20 bg-[#11131a]"
                          }`}
                        >
                          {checked && (
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          )}
                        </span>
                        <span className="text-sm text-zinc-300">
                          {field.label}
                        </span>
                      </button>
                    );
                  }
                  if (field.type === "file") {
                    const isUploading = uploadingFieldId === field.id;
                    return (
                      <div
                        key={field.id}
                        className="rounded-xl bg-[#11131a] border border-white/[0.07] px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-zinc-100">
                            {field.label}
                          </div>
                          {field.helper && (
                            <div className="text-xs text-zinc-400">
                              {field.helper}
                            </div>
                          )}
                          {field.linkUrl && (
                            <a
                              href={field.linkUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-md bg-white/[0.08] hover:bg-white hover:text-zinc-950 border border-white/[0.12] px-2.5 py-1 text-[11px] font-semibold text-white transition mt-1.5"
                            >
                              <ExternalLink className="w-3 h-3" />
                              {field.linkLabel || "Buka Sosmed"}
                            </a>
                          )}
                        </div>
                        {val ? (
                          <div className="flex items-center gap-2 shrink-0">
                            <img
                              src={assetUrl(val)}
                              alt={field.label}
                              className="w-10 h-10 rounded object-contain bg-black"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setCustomValues((prev) => ({
                                  ...prev,
                                  [field.id]: "",
                                }))
                              }
                              className="p-1.5 text-zinc-400 hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <label className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer shrink-0">
                            {isUploading ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Upload className="w-3.5 h-3.5" />
                            )}
                            Pilih File
                            <input
                              type="file"
                              accept="image/*"
                              disabled={isUploading}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleUploadCustomFile(field.id, f);
                                e.target.value = "";
                              }}
                              className="hidden"
                            />
                          </label>
                        )}
                      </div>
                    );
                  }
                  if (field.type === "textarea") {
                    return (
                      <div key={field.id}>
                        <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                          {field.label}
                        </label>
                        <textarea
                          rows={2}
                          required={Boolean(field.required)}
                          value={val}
                          onChange={(e) =>
                            setCustomValues((prev) => ({
                              ...prev,
                              [field.id]: e.target.value,
                            }))
                          }
                          placeholder={field.placeholder || ""}
                          className="w-full rounded-lg border border-white/[0.08] bg-[#11131a] px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-white/35 focus:outline-none transition"
                        />
                      </div>
                    );
                  }
                  return (
                    <div key={field.id}>
                      <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                        {field.label}
                      </label>
                      <input
                        type={field.type === "tel" ? "tel" : "text"}
                        required={Boolean(field.required)}
                        value={val}
                        onChange={(e) =>
                          setCustomValues((prev) => ({
                            ...prev,
                            [field.id]: e.target.value,
                          }))
                        }
                        placeholder={field.placeholder || ""}
                        className="w-full rounded-lg border border-white/[0.08] bg-[#11131a] px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-white/35 focus:outline-none transition"
                      />
                    </div>
                  );
                })}

                <div className="flex items-center justify-between py-3 border-y border-white/[0.07]">
                  <span className="text-sm text-zinc-400">Total Estimasi</span>
                  <span className="font-display text-xl font-bold text-white">
                    {formatRupiah(totalPrice)}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={!product.inStock || submitting}
                  className="w-full flex items-center justify-center gap-2 rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 disabled:bg-zinc-800 disabled:text-zinc-500 py-3.5 text-sm font-semibold transition cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  {submitting
                    ? "Memproses Pesanan..."
                    : product.inStock
                      ? "Pesan via WhatsApp"
                      : "Stok Habis"}
                </button>
              </form>

              {/* Minimal Team Liquid Trust Row */}
              <div className="grid grid-cols-3 gap-3 py-4 border-y border-white/[0.07] text-center">
                <div className="flex flex-col items-center gap-1.5">
                  <ShieldCheck className="w-5 h-5 text-zinc-400" />
                  <span className="text-[11px] font-medium text-zinc-400">
                    Official Merch
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  <Truck className="w-5 h-5 text-zinc-400" />
                  <span className="text-[11px] font-medium text-zinc-400">
                    Pengiriman Aman
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1.5">
                  <PackageCheck className="w-5 h-5 text-zinc-400" />
                  <span className="text-[11px] font-medium text-zinc-400">
                    Lacak Status
                  </span>
                </div>
              </div>

              {/* Team Liquid Collapsible Description Accordion */}
              {product.description && (
                <div className="border-b border-white/[0.07]">
                  <button
                    type="button"
                    onClick={() => setDescOpen((v) => !v)}
                    className="w-full py-3.5 flex items-center justify-between text-sm font-semibold text-white cursor-pointer"
                  >
                    <span>Description</span>
                    <ChevronDown
                      className={`w-4 h-4 text-zinc-400 transition-transform duration-200 ${
                        descOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {descOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden"
                      >
                        <p className="pb-4 text-sm text-zinc-400 leading-relaxed whitespace-pre-line">
                          {product.description}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </div>

          {/* Related Products */}
          {otherProducts.length > 0 && (
            <section className="space-y-6 pt-8 border-t border-white/[0.07]">
              <div className="flex items-baseline justify-between">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                  You May Also Like
                </h2>
                <Link
                  href="/store"
                  className="text-sm font-semibold text-[#f5c451] hover:text-amber-300 transition"
                >
                  Lihat Semua →
                </Link>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6">
                {otherProducts.map((p) => (
                  <Link
                    key={p.id}
                    href={`/store/${encodeURIComponent(p.id)}`}
                    className="group flex flex-col"
                  >
                    <div className="tl-media-tile aspect-square w-full">
                      <SmartMedia
                        src={p.image}
                        alt={p.name}
                        fit="contain-ambient"
                        className="w-full h-full"
                        imgClassName="group-hover:scale-[1.03] transition duration-500"
                      />
                    </div>
                    <div className="pt-3 space-y-0.5">
                      <h3 className="font-display text-sm sm:text-base font-bold uppercase text-white group-hover:text-zinc-300 transition leading-snug break-words">
                        {p.name}
                      </h3>
                      <span className="block text-sm font-semibold text-[#f5c451]">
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
