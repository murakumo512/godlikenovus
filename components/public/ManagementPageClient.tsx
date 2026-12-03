"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { SiteData } from "@/lib/types";
import { assetUrl } from "@/lib/base-path";
import {
  LightboxMediaItem,
  MediaLightbox,
  SmartMedia,
} from "./MediaDisplay";
import { SmoothScrollProvider } from "./SmoothScroll";

function normalizeHref(raw?: string) {
  const val = (raw || "").trim();
  if (!val) return "";
  if (/^https?:\/\//i.test(val)) return val;
  return `https://${val}`;
}

export function ManagementPageClient({ data }: { data: SiteData }) {
  const [lightboxItem, setLightboxItem] = useState<LightboxMediaItem | null>(
    null
  );

  const navbarLogo = data.branding.navbarLogo || data.branding.logoWhite;
  const siteTheme = data.branding.siteTheme || "dark-crimson";

  const activeDivisions = (data.management || []).filter(
    (d) => d.enabled !== false
  );

  return (
    <SmoothScrollProvider>
      <div
        data-site-theme={siteTheme}
        className="godlike-crimson-canvas min-h-screen text-zinc-100 overflow-x-clip"
      >
        <div
          className="godlike-sponsor-waves pointer-events-none absolute inset-0 opacity-80"
          aria-hidden="true"
        />
        {/* Minimal Editorial Navbar */}
        <header className="sticky top-0 z-40 border-b border-rose-200/[0.10] bg-[#140309]/85 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-8">
              <Link href="/" className="flex items-center gap-2.5 shrink-0">
                {navbarLogo && (
                  <img
                    src={assetUrl(navbarLogo)}
                    alt={data.branding.teamName}
                    className="h-8 w-auto object-contain"
                  />
                )}
                <span className="font-display text-base sm:text-lg font-bold tracking-tight text-white">
                  {data.branding.teamName}
                </span>
              </Link>

              <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
                <Link
                  href="/"
                  className="text-zinc-400 hover:text-white transition"
                >
                  Home
                </Link>
                <Link
                  href="/tournaments"
                  className="text-zinc-400 hover:text-white transition"
                >
                  Tournaments
                </Link>
                <Link
                  href="/store"
                  className="text-zinc-400 hover:text-white transition"
                >
                  Store
                </Link>
                <Link href="/management" className="text-white">
                  Management
                </Link>
              </nav>
            </div>

            <Link
              href="/#management"
              className="rounded-lg bg-white/[0.06] hover:bg-white/[0.12] px-3.5 py-2 text-xs sm:text-sm font-medium text-zinc-100 transition"
            >
              Kembali ke Home
            </Link>
          </div>
        </header>

        <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-20 space-y-14">
          {/* Breadcrumb + Clean Editorial Header */}
          <div className="space-y-6 border-b border-white/[0.07] pb-8">
            <nav className="flex items-center gap-2 text-xs text-zinc-400">
              <Link href="/" className="hover:text-white transition">
                Home
              </Link>
              <span className="text-zinc-600">›</span>
              <span className="text-zinc-100 font-medium">Management</span>
            </nav>

            <div className="max-w-2xl space-y-2">
              <h1 className="font-display text-3xl sm:text-5xl font-bold text-white">
                Our Management
              </h1>
              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
                {data.homeSections.managementSubtitle ||
                  "Tim manajemen di balik operasional, divisi kompetitif, media, komunitas, dan kemitraan Godlike Novus."}
              </p>
            </div>
          </div>

          {/* Dynamic Divisions */}
          {activeDivisions.length === 0 ? (
            <div className="py-16 text-center text-sm text-zinc-400">
              Belum ada divisi management yang diaktifkan.
            </div>
          ) : (
            <div className="space-y-16">
              {activeDivisions.map((division) => {
                const members = (division.members || []).filter(
                  (m) => m.enabled !== false
                );
                return (
                  <section key={division.id} className="space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-white/[0.07] pb-3.5">
                      <div>
                        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                          {division.name}
                        </h2>
                        {division.description && (
                          <p className="text-sm text-zinc-400 mt-1 max-w-2xl">
                            {division.description}
                          </p>
                        )}
                      </div>
                      <span className="text-xs text-zinc-500 shrink-0">
                        {members.length} anggota
                      </span>
                    </div>

                    {members.length === 0 ? (
                      <p className="text-sm text-zinc-500">
                        Anggota divisi {division.name} segera diperbarui.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6">
                        {members.map((member) => {
                          const href = normalizeHref(member.socialUrl);
                          return (
                            <article
                              key={member.id}
                              className="group flex flex-col"
                            >
                              <div
                                onClick={() =>
                                  setLightboxItem({
                                    url: member.photo || navbarLogo,
                                    items: [member.photo || navbarLogo],
                                    initialIndex: 0,
                                    title: member.name,
                                    caption: `${member.role} — ${division.name}`,
                                  })
                                }
                                className="tl-media-tile aspect-[4/4.4] w-full cursor-zoom-in"
                              >
                                <SmartMedia
                                  src={member.photo || navbarLogo}
                                  alt={member.name}
                                  fit="contain-ambient"
                                  className="w-full h-full"
                                  imgClassName="group-hover:scale-[1.03] transition duration-500"
                                />
                              </div>

                              <div className="pt-3.5 space-y-1">
                                <span className="block text-xs font-medium text-zinc-400">
                                  {member.role}
                                </span>
                                <h3 className="font-display text-base sm:text-lg font-bold text-white leading-snug break-words">
                                  {member.name}
                                </h3>
                                {member.bio && (
                                  <p className="text-xs text-zinc-500 leading-relaxed break-words pt-0.5">
                                    {member.bio}
                                  </p>
                                )}
                                {href && (
                                  <a
                                    href={href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="pt-1.5 inline-flex items-center gap-1 text-xs font-medium text-zinc-300 hover:text-white transition"
                                  >
                                    Social
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </main>

        <MediaLightbox
          item={lightboxItem}
          onClose={() => setLightboxItem(null)}
        />
      </div>
    </SmoothScrollProvider>
  );
}
