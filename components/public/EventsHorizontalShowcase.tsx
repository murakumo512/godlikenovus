"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  MotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from "framer-motion";
import { ArrowRight, Images, Play } from "lucide-react";
import { GalleryEvent } from "@/lib/types";
import { collectVisibleMediaList, isAnyVideoUrl } from "@/lib/media";
import { SmartMedia } from "./MediaDisplay";

function ShowcaseFrame({
  event,
  index,
  total,
  scrollYProgress,
}: {
  event: GalleryEvent;
  index: number;
  total: number;
  scrollYProgress: MotionValue<number>;
}) {
  // Explicit dwell + horizontal wipe cadence matching the reference e-commerce showcase:
  // Each segment has a brief dwell then wipes smoothly from right-to-left (inset 0 0 0 100% -> 0%)
  const segments = Math.max(1, total - 1);
  const segSpan = 1 / segments;
  const wipeStart = Math.max(0, (index - 1) * segSpan + segSpan * 0.14);
  const wipeEnd = Math.min(1, (index - 1) * segSpan + segSpan * 0.86);

  const clipPath = useTransform(
    scrollYProgress,
    index === 0 ? [0, 1] : [wipeStart, wipeEnd],
    index === 0
      ? ["inset(0 0 0 0%)", "inset(0 0 0 0%)"]
      : ["inset(0 0 0 100%)", "inset(0 0 0 0%)"]
  );

  const imgX = useTransform(
    scrollYProgress,
    index === 0 ? [0, 1] : [wipeStart, wipeEnd],
    index === 0 ? ["0%", "0%"] : ["4%", "0%"]
  );

  return (
    <motion.figure
      style={{ clipPath, zIndex: index + 1 }}
      className="absolute inset-0 w-full h-full overflow-hidden will-change-[clip-path]"
    >
      <motion.div style={{ x: imgX }} className="w-full h-full">
        <SmartMedia
          src={event.image}
          alt={event.title}
          fit="contain-ambient"
          className="w-full h-full"
          mutedLoop
        />
      </motion.div>
    </motion.figure>
  );
}

export function EventsHorizontalShowcase({
  events,
  onSelectEvent,
}: {
  events: GalleryEvent[];
  onSelectEvent: (evt: GalleryEvent) => void;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [captionBlur, setCaptionBlur] = useState(false);
  const blurTimerRef = useRef<number | null>(null);
  const activeIdxRef = useRef(0);

  const total = events.length;
  const safeIdx = Math.min(activeIdx, Math.max(0, total - 1));
  const currentEvent = events[safeIdx];

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });

  const progressWidth = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  // Reset active index cleanly if category filter changes
  useEffect(() => {
    activeIdxRef.current = 0;
    setActiveIdx(0);
    setCaptionBlur(false);
  }, [total]);

  useEffect(() => {
    return () => {
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
      }
    };
  }, []);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (total <= 1) return;
    const segments = total - 1;
    const segSpan = 1 / segments;
    let nextIdx = 0;
    for (let i = 1; i < total; i++) {
      // Advance caption once incoming event is ~82% revealed (matching reference cadence)
      const threshold = (i - 1) * segSpan + segSpan * 0.78;
      if (latest >= threshold) {
        nextIdx = i;
      }
    }
    if (nextIdx !== activeIdxRef.current) {
      activeIdxRef.current = nextIdx;
      setCaptionBlur(true);
      if (blurTimerRef.current !== null) {
        window.clearTimeout(blurTimerRef.current);
      }
      blurTimerRef.current = window.setTimeout(() => {
        blurTimerRef.current = null;
        setActiveIdx(nextIdx);
        setCaptionBlur(false);
      }, 95);
    }
  });

  const jumpToStage = (idx: number) => {
    if (!trackRef.current || total <= 1) return;
    const rect = trackRef.current.getBoundingClientRect();
    const trackTop = window.scrollY + rect.top;
    const scrollable = Math.max(1, trackRef.current.offsetHeight - window.innerHeight);
    const segments = total - 1;
    const targetProgress = idx === 0 ? 0 : Math.min(1, (idx / segments));
    window.scrollTo({
      top: trackTop + scrollable * targetProgress,
      behavior: "smooth",
    });
  };

  if (!currentEvent) return null;

  const evtMedia = collectVisibleMediaList(
    currentEvent.hiddenImages,
    currentEvent.image,
    currentEvent.images,
    currentEvent.videoUrl
  );
  const totalPhotos = evtMedia.length;
  const hasVideo = evtMedia.some((u) => isAnyVideoUrl(u));

  // Tall vertical scroll track so scrolling down drives horizontal right-to-left event wipes
  const trackHeight =
    total > 1 ? `calc(100dvh + ${(total - 1) * 82}vh)` : "80dvh";

  return (
    <div
      ref={trackRef}
      style={{ height: trackHeight }}
      className="relative w-full"
    >
      <div className="sticky top-0 h-[100dvh] w-full overflow-hidden bg-[#0a0407]">
        {/* Stacked Horizontal-Wipe Frames */}
        <div className="relative w-full h-full">
          {events.map((evt, idx) => (
            <ShowcaseFrame
              key={evt.id}
              event={evt}
              index={idx}
              total={total}
              scrollYProgress={scrollYProgress}
            />
          ))}
        </div>

        {/* Soft Editorial Scrim for Razor-Sharp Typography without Card Boxes */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-[#080407]/90 via-[#080407]/30 to-[#080407]/45"
        />

        {/* Top-Left Subtle Event Counter & Scroll Hint */}
        <div className="absolute top-20 sm:top-24 left-4 sm:left-8 lg:left-12 right-4 sm:right-8 lg:right-12 z-30 flex items-center justify-between gap-3 pointer-events-none">
          <div className="inline-flex items-center gap-2.5 rounded-full bg-black/50 backdrop-blur-md border border-white/15 px-3.5 py-1.5 text-[11px] font-semibold tracking-wider uppercase text-zinc-200">
            <span className="font-mono text-[#f5c451]">
              {String(safeIdx + 1).padStart(2, "0")} /{" "}
              {String(total).padStart(2, "0")}
            </span>
            <span className="w-1 h-1 rounded-full bg-white/40" />
            <span>Godlike Events</span>
          </div>

          {total > 1 && (
            <div className="hidden sm:inline-flex items-center gap-2 rounded-full bg-black/45 backdrop-blur-md border border-white/12 px-3.5 py-1.5 text-[11px] font-medium text-zinc-300">
              <span>Scroll untuk geser event</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#f5c451]" />
            </div>
          )}
        </div>

        {/* Bottom Editorial HUD (Caption Left + Stage Pills Right) */}
        <div className="absolute bottom-7 sm:bottom-12 left-4 sm:left-8 lg:left-12 right-4 sm:right-8 lg:right-12 z-30 flex flex-col md:flex-row md:items-end justify-between gap-6">
          {/* Blur-Transition Caption */}
          <div
            className={`max-w-2xl space-y-2.5 transition-all duration-150 ${
              captionBlur ? "opacity-0 blur-sm translate-y-1.5" : "opacity-100 blur-0 translate-y-0"
            }`}
          >
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em]">
              <span className="text-[#f5c451]">{currentEvent.category}</span>
              {currentEvent.date && (
                <>
                  <span className="text-white/35">·</span>
                  <span className="text-zinc-300">{currentEvent.date}</span>
                </>
              )}
              {totalPhotos > 1 && (
                <>
                  <span className="text-white/35">·</span>
                  <span className="inline-flex items-center gap-1 text-zinc-300">
                    <Images className="w-3.5 h-3.5" />
                    {totalPhotos} Media
                  </span>
                </>
              )}
              {hasVideo && (
                <span className="inline-flex items-center gap-1 text-rose-300">
                  <Play className="w-3 h-3 fill-rose-300" />
                  Video
                </span>
              )}
            </div>

            <h3 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold uppercase tracking-tight text-white leading-[0.95] drop-shadow-md">
              {currentEvent.title}
            </h3>

            {currentEvent.description && (
              <p className="text-xs sm:text-base text-zinc-200/85 line-clamp-2 leading-relaxed max-w-xl">
                {currentEvent.description}
              </p>
            )}

            <div className="pt-1.5">
              <button
                type="button"
                onClick={() => onSelectEvent(currentEvent)}
                className="inline-flex items-center gap-2 rounded-full bg-white text-zinc-950 hover:bg-zinc-200 px-5 py-2.5 text-xs sm:text-sm font-semibold transition cursor-pointer shadow-lg"
              >
                <span>Lihat Dokumentasi</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Glass Pill Stage Selector + Progress Bar */}
          {total > 1 && (
            <div className="flex flex-col items-start md:items-end gap-2.5 shrink-0">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 p-1.5">
                {events.map((evt, i) => {
                  const isActive = i === safeIdx;
                  return (
                    <button
                      key={evt.id}
                      type="button"
                      onClick={() => jumpToStage(i)}
                      aria-label={`Lihat event ${i + 1}: ${evt.title}`}
                      className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                        isActive
                          ? "w-8 bg-white"
                          : "w-2.5 bg-white/35 hover:bg-white/65"
                      }`}
                    />
                  );
                })}
              </div>

              <div className="w-36 h-[2px] rounded-full bg-white/20 overflow-hidden">
                <motion.div
                  style={{ width: progressWidth }}
                  className="h-full bg-[#f5c451]"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
