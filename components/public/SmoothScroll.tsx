"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import Lenis from "lenis";
import { motion } from "framer-motion";

const LenisLockContext = createContext<{
  acquireLock: () => () => void;
}>({
  acquireLock: () => () => {},
});

export function useLockBodyAndLenis(active: boolean) {
  const { acquireLock } = useContext(LenisLockContext);
  useEffect(() => {
    if (!active) return;
    const release = acquireLock();
    return () => release();
  }, [active, acquireLock]);
}

export function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const lenisRef = useRef<Lenis | null>(null);
  const lockCountRef = useRef(0);
  const touchBlockerRef = useRef<((e: TouchEvent) => void) | null>(null);

  useEffect(() => {
    // Prevent browser from restoring old scroll position when reopening/refreshing the site
    if (typeof window !== "undefined" && "scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

    const lenis = new Lenis({
      lerp: 0.068,
      smoothWheel: true,
      wheelMultiplier: 0.88,
      touchMultiplier: 1.1,
      prevent: (node: HTMLElement) =>
        Boolean(node?.closest?.("[data-lenis-prevent], [role='dialog']")),
    });
    lenisRef.current = lenis;

    // Reset scroll cleanly to top (0, 0) on page open/reload unless targeting an explicit #hash anchor
    const hasHash =
      typeof window !== "undefined" &&
      window.location.hash &&
      window.location.hash.length > 1;
    let resetTimer: ReturnType<typeof setTimeout> | null = null;
    if (!hasHash && typeof window !== "undefined") {
      window.scrollTo(0, 0);
      lenis.scrollTo(0, { immediate: true, force: true });
      resetTimer = setTimeout(() => {
        if (!window.location.hash) {
          window.scrollTo(0, 0);
          lenis.scrollTo(0, { immediate: true, force: true });
        }
      }, 60);
    }

    if (lockCountRef.current > 0) {
      lenis.stop();
    }

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    const handleAnchorClick = (e: MouseEvent) => {
      if (lockCountRef.current > 0) return;
      const target = (e.target as HTMLElement | null)?.closest("a");
      if (!target) return;
      const href = target.getAttribute("href");
      if (!href || !href.startsWith("#") || href.length < 2) return;
      const el = document.querySelector<HTMLElement>(href);
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el, {
        offset: -56,
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      });
    };

    document.addEventListener("click", handleAnchorClick);

    return () => {
      if (resetTimer) clearTimeout(resetTimer);
      cancelAnimationFrame(rafId);
      document.removeEventListener("click", handleAnchorClick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const acquireLock = useRef(() => {
    lockCountRef.current += 1;
    if (lockCountRef.current === 1) {
      lenisRef.current?.stop();
      document.documentElement.style.overflow = "hidden";
      document.body.style.overflow = "hidden";
      const blockBackdropTouch = (e: TouchEvent) => {
        const target = e.target as HTMLElement | null;
        // Allow scrolling inside modal scrollable regions marked with data-lenis-prevent
        if (target?.closest("[data-lenis-prevent]")) return;
        e.preventDefault();
      };
      touchBlockerRef.current = blockBackdropTouch;
      document.addEventListener("touchmove", blockBackdropTouch, {
        passive: false,
      });
    }
    return () => {
      lockCountRef.current = Math.max(0, lockCountRef.current - 1);
      if (lockCountRef.current === 0) {
        if (touchBlockerRef.current) {
          document.removeEventListener("touchmove", touchBlockerRef.current);
          touchBlockerRef.current = null;
        }
        document.documentElement.style.overflow = "";
        document.body.style.overflow = "";
        lenisRef.current?.start();
      }
    };
  }).current;

  return (
    <LenisLockContext.Provider value={{ acquireLock }}>
      {children}
    </LenisLockContext.Provider>
  );
}

interface ScrollSectionProps {
  id?: string;
  className?: string;
  children: React.ReactNode;
  showDivider?: boolean;
  skipEnter?: boolean;
}

export function ScrollSection({
  id,
  className = "",
  children,
  skipEnter = false,
}: ScrollSectionProps) {
  return (
    <section id={id} className={`relative ${className}`}>
      <motion.div
        initial={skipEnter ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: "some", margin: "120px 0px" }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      >
        {children}
      </motion.div>
    </section>
  );
}

export interface HudRailSectionItem {
  id: string;
  code: string;
  name: string;
}

const DEFAULT_SECTIONS: HudRailSectionItem[] = [
  { id: "top", code: "01", name: "Home" },
  { id: "roster", code: "02", name: "Roster" },
  { id: "about", code: "03", name: "About" },
  { id: "gallery", code: "04", name: "Gallery" },
  { id: "ambassadors", code: "05", name: "Ambassador" },
  { id: "store", code: "06", name: "Store" },
  { id: "sponsors", code: "07", name: "Sponsors" },
  { id: "contact", code: "08", name: "Contact" },
];

export function ScrollHudRail({
  sections = DEFAULT_SECTIONS,
}: {
  sections?: HudRailSectionItem[];
}) {
  const [activeId, setActiveId] = useState("top");

  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    sections.forEach((sec) => {
      const el = document.getElementById(sec.id);
      if (!el) return;
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setActiveId(sec.id);
            }
          });
        },
        { rootMargin: "-35% 0px -50% 0px" }
      );
      obs.observe(el);
      observers.push(obs);
    });
    return () => observers.forEach((o) => o.disconnect());
  }, [sections]);

  return (
    <div className="hidden xl:flex fixed right-5 top-1/2 -translate-y-1/2 z-30 flex-col items-end gap-2.5">
      {sections.map((sec) => {
        const active = activeId === sec.id;
        return (
          <a
            key={sec.id}
            href={`#${sec.id}`}
            className="group flex items-center gap-2.5 py-0.5"
            title={sec.name}
          >
            <span
              className={`text-[11px] font-medium tracking-wide transition-all ${
                active
                  ? "text-white opacity-100"
                  : "text-zinc-500 opacity-0 group-hover:opacity-100"
              }`}
            >
              {sec.name}
            </span>
            <span
              className={`block h-[2px] transition-all duration-300 ${
                active
                  ? "w-5 bg-gradient-to-r from-[#E11D2E] to-white"
                  : "w-2 bg-zinc-700 group-hover:w-3.5 group-hover:bg-zinc-400"
              }`}
            />
          </a>
        );
      })}
    </div>
  );
}
