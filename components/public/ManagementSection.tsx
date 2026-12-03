"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HomeSectionsConfig, ManagementDivision } from "@/lib/types";
import { ScrollSection } from "./SmoothScroll";
import { SmartMedia } from "./MediaDisplay";

export function ManagementSection({
  divisions: rawDivisions,
  homeSections,
  fallbackLogo,
}: {
  divisions: ManagementDivision[];
  homeSections: HomeSectionsConfig;
  fallbackLogo: string;
}) {
  const activeDivisions = rawDivisions.filter((d) => d.enabled !== false);
  const allMembers = activeDivisions.flatMap((d) =>
    (d.members || [])
      .filter((m) => m.enabled !== false)
      .map((m) => ({ ...m, divisionName: d.name }))
  );

  const stackCards =
    allMembers.length > 0
      ? allMembers.slice(0, 4).map((m) => ({
          id: m.id,
          photo: m.photo || fallbackLogo,
          name: m.name,
          role: m.role || m.divisionName,
        }))
      : activeDivisions.slice(0, 4).map((d) => ({
          id: d.id,
          photo: fallbackLogo,
          name: d.name,
          role: "Godlike Management",
        }));

  return (
    <ScrollSection id="management" showDivider={true}>
      <div className="py-12 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="rounded-2xl bg-[#101218] border border-white/[0.07] p-7 sm:p-12 md:p-14 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="space-y-2">
                <span className="text-xs font-medium text-zinc-400 block">
                  {homeSections.managementBadge || "Organization"}
                </span>
                <h2 className="font-display text-3xl sm:text-5xl font-bold text-white leading-[1.04]">
                  Our Management
                </h2>
              </div>

              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-xl">
                {homeSections.managementSubtitle ||
                  "Tim manajemen di balik operasional, divisi kompetitif, media, komunitas, dan kemitraan Godlike Novus."}
              </p>

              {activeDivisions.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {activeDivisions.map((div) => (
                    <span
                      key={div.id}
                      className="px-3 py-1 text-xs font-medium bg-white/[0.05] text-zinc-300 rounded-md"
                    >
                      {div.name}
                    </span>
                  ))}
                </div>
              )}

              <div className="pt-2">
                <Link
                  href="/management"
                  className="inline-flex items-center gap-2 rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 px-6 py-3.5 text-sm font-semibold transition"
                >
                  {homeSections.managementButtonText || "Lihat Management"}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 flex items-center justify-center py-4 sm:py-6">
              <Link
                href="/management"
                className="group relative block w-[220px] sm:w-[260px] h-[280px] sm:h-[330px]"
                title="Buka halaman Our Management"
              >
                {stackCards
                  .slice()
                  .reverse()
                  .map((card, revIdx) => {
                    const depth = stackCards.length - 1 - revIdx;
                    const offsetX = depth * 20;
                    const offsetY = depth * -10;
                    const scale = 1 - depth * 0.06;
                    const rotate = depth === 0 ? 0 : depth % 2 === 1 ? 3.5 : -3.5;
                    const opacity = 1 - depth * 0.18;

                    return (
                      <div
                        key={card.id}
                        style={{
                          transform: `translate3d(${offsetX}px, ${offsetY}px, 0) scale(${scale}) rotate(${rotate}deg)`,
                          zIndex: 10 - depth,
                          opacity,
                        }}
                        className="absolute inset-0 rounded-xl overflow-hidden border border-white/[0.12] bg-[#12151e] shadow-2xl transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      >
                        <div className="relative w-full h-full flex flex-col">
                          <div className="relative flex-1 bg-[#12151e] overflow-hidden flex items-center justify-center">
                            <SmartMedia
                              src={card.photo}
                              alt={card.name}
                              fit="contain-ambient"
                              className="w-full h-full"
                            />
                            <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                          </div>
                          <div className="absolute inset-x-0 bottom-0 z-[3] p-4">
                            <span className="block text-[11px] font-medium text-zinc-300">
                              {card.role}
                            </span>
                            <span className="block font-display text-lg font-bold text-white leading-tight mt-0.5">
                              {card.name}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </ScrollSection>
  );
}
