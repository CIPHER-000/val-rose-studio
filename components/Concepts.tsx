"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Download, Expand, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { concepts, type Concept } from "@/lib/concepts";
import Reveal from "./Reveal";

type Viewer = { index: number; page: number } | null;

const CYCLE_MS = 3000;
const SWIPE_PX = 36;

/* -------------------------------------------------------------------- card */

function ConceptCard({
  concept,
  index,
  onOpen,
  paused,
}: {
  concept: Concept;
  index: number;
  onOpen: (i: number) => void;
  paused: boolean;
}) {
  const pages = concept.pages;
  const count = pages.length;
  const reduce = useReducedMotion();
  const frameRef = useRef<HTMLDivElement | null>(null);
  const startX = useRef<number | null>(null);

  const [page, setPage] = useState(0);
  const [inView, setInView] = useState(false);

  // only cycle while the card is actually on screen
  useEffect(() => {
    const el = frameRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin: "80px 0px",
      threshold: 0.15,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // One stable timer per card. Visibility and pause state are read from refs, so the
  // interval is never torn down and recreated mid-cycle (which shifted its phase and
  // briefly ran two timers at once).
  const liveRef = useRef(false);
  liveRef.current = inView && !paused;

  useEffect(() => {
    if (count < 2 || reduce) return;
    const id = window.setInterval(() => {
      if (!document.hidden && liveRef.current) setPage((p) => (p + 1) % count);
    }, CYCLE_MS);
    return () => window.clearInterval(id);
  }, [count, reduce]);

  // warm the next frame so the swap never flashes
  useEffect(() => {
    if (count < 2) return;
    const img = new Image();
    img.src = pages[(page + 1) % count];
  }, [page, pages, count]);

  const go = useCallback(
    (delta: number) => {
      if (count < 2) return;
      setPage((p) => (p + delta + count) % count);
    },
    [count]
  );

  const swipedAt = useRef(0);

  const settle = (startClientX: number, endClientX: number) => {
    const dx = endClientX - startClientX;
    startX.current = null;
    if (Math.abs(dx) > SWIPE_PX) {
      swipedAt.current = Date.now();
      go(dx < 0 ? 1 : -1);
    }
  };

  const onTouchStart = (e: React.TouchEvent) => {
    startX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (startX.current === null) return;
    settle(startX.current, e.changedTouches[0].clientX);
  };

  // a swipe fires click too; ignore clicks that immediately follow a swipe
  const handleOpen = () => {
    if (Date.now() - swipedAt.current < 400) return;
    onOpen(index);
  };

  return (
    <article>
      <div className="group">
        <div
          ref={frameRef}
          role="button"
          tabIndex={0}
          aria-label={`Open the ${concept.brand} concept`}
          onClick={handleOpen}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onOpen(index);
            }
          }}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          onTouchCancel={() => (startX.current = null)}
          className="relative block w-full cursor-pointer touch-pan-y overflow-hidden rounded-[3px] bg-silver-200 ring-1 ring-white/70 shadow-[0_20px_45px_-28px_rgba(36,22,20,0.45)]"
          style={{ aspectRatio: "4 / 5" }}
        >
          <AnimatePresence initial={false}>
            <motion.img
              key={pages[page]}
              src={pages[page]}
              alt={`${concept.brand} concept, page ${page + 1} of ${count}`}
              className="absolute inset-0 h-full w-full object-cover"
              initial={reduce ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduce ? {} : { opacity: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              draggable={false}
              loading="lazy"
              decoding="async"
            />
          </AnimatePresence>

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/45 via-ink/0 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

          <span className="pointer-events-none absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-[10px] uppercase tracking-widest text-ink backdrop-blur-md ring-1 ring-white/70">
            {count} pages
          </span>

          {count > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous page"
                onClick={(e) => {
                  e.stopPropagation();
                  go(-1);
                }}
                className="absolute left-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-ink/45 p-2 text-white opacity-0 backdrop-blur-sm transition-opacity duration-300 hover:bg-ink/70 focus-visible:opacity-100 group-hover:opacity-100"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                aria-label="Next page"
                onClick={(e) => {
                  e.stopPropagation();
                  go(1);
                }}
                className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-ink/45 p-2 text-white opacity-0 backdrop-blur-sm transition-opacity duration-300 hover:bg-ink/70 focus-visible:opacity-100 group-hover:opacity-100"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </>
          )}

          {count > 1 && (
            <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center gap-1.5">
              {pages.map((p, i) => (
                <span
                  key={p}
                  className={`h-[3px] rounded-full transition-all duration-500 ${
                    i === page ? "w-4 bg-paper" : "w-1.5 bg-paper/45"
                  }`}
                />
              ))}
            </div>
          )}

          <span className="pointer-events-none absolute inset-x-3 bottom-8 flex items-center justify-between text-[11px] uppercase tracking-widest text-white opacity-0 transition-opacity duration-500 group-hover:opacity-100">
            View concept
            <Expand className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          </span>
        </div>

        <div className="mt-5 cursor-pointer" onClick={handleOpen}>
          <p className="eyebrow-steel">{concept.category}</p>
          <h3 className="mt-2.5 font-display text-2xl leading-tight text-ink">{concept.brand}</h3>
          <p className="mt-1 text-sm text-steel">{concept.title}</p>
          <p className="mt-3 max-w-sm text-[14px] leading-[1.7] text-ink/65">{concept.blurb}</p>
        </div>
      </div>

      <a
        href={concept.pdf}
        download
        className="mt-4 inline-flex items-center gap-2 text-[12px] uppercase tracking-widest text-steel underline-offset-4 transition-colors hover:text-accent hover:underline"
      >
        <Download className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
        Download PDF
      </a>
    </article>
  );
}

/* ----------------------------------------------------------------- section */

export default function Concepts() {
  const [viewer, setViewer] = useState<Viewer>(null);
  const [mounted, setMounted] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => setMounted(true), []);

  const open = useCallback((index: number) => setViewer({ index, page: 0 }), []);
  const close = useCallback(() => setViewer(null), []);

  const step = useCallback((delta: number) => {
    setViewer((v) => {
      if (!v) return v;
      const total = concepts[v.index].pages.length;
      if (total < 2) return v;
      return { ...v, page: (v.page + delta + total) % total };
    });
  }, []);

  useEffect(() => {
    if (!viewer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [viewer, close, step]);

  const current = viewer ? concepts[viewer.index] : null;
  const total = current ? current.pages.length : 0;
  const pageNo = viewer ? viewer.page + 1 : 0;

  return (
    <section id="concepts" className="grain glass-silver relative overflow-hidden border-t border-white/70">
      {/* eases the warm paper above into the cool silver instead of a hard seam */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-32 bg-gradient-to-b from-paper via-paper/45 to-transparent"
      />
      {/* and eases back out into the pink section that follows */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-40 bg-gradient-to-t from-panel via-panel/50 to-transparent"
      />
      <div className="relative z-10 mx-auto max-w-editorial px-6 py-20 md:px-10 md:py-28">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-end md:gap-10">
          <div className="md:col-span-6">
            <Reveal>
              <p className="eyebrow-steel">Brand concepts</p>
              <h2 className="display-tight mt-5 font-display text-4xl md:text-5xl">
                Concept work, made for brands.
              </h2>
            </Reveal>
          </div>

          <div className="md:col-span-5 md:col-start-8">
            <Reveal delay={0.06}>
              <p className="max-w-md text-[15px] leading-[1.8] text-ink/75">
                Campaign concepts produced for beauty, skincare and fashion brands. Each one is a
                full creative direction: photography, styling and art direction, laid out page by
                page. Open any of them to read the whole thing.
              </p>
              <a
                href="#contact"
                className="group mt-5 inline-flex items-center gap-2.5 text-sm text-accent underline-offset-4 transition-colors hover:text-ink hover:underline"
              >
                Commission a concept
                <span className="transition-transform duration-500 ease-editorial group-hover:translate-x-1">
                  →
                </span>
              </a>
            </Reveal>
          </div>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8">
          {concepts.map((c, i) => (
            <Reveal key={c.slug} delay={0.04 * (i % 3)}>
              <ConceptCard concept={c} index={i} onOpen={open} paused={!!viewer} />
            </Reveal>
          ))}
        </div>
      </div>

      {/* ------------------------------------------------------------- gallery */}
      {mounted &&
        createPortal(
          <>
            {viewer && current && (
              <motion.div
                key="concept-viewer"
                role="dialog"
                aria-modal="true"
                aria-label={`${current.brand} — ${current.title}`}
                className="fixed inset-0 z-[80] overflow-hidden bg-ink/95 backdrop-blur-md"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                onClick={close}
              >
                {/* the page fills the screen; the chrome floats over it */}
                <div
                  className="absolute inset-0 flex items-center justify-center p-2 md:p-3"
                  onClick={close}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.img
                      key={current.pages[viewer.page]}
                      src={current.pages[viewer.page]}
                      alt={`${current.brand} concept, page ${pageNo} of ${total}`}
                      className="max-h-full max-w-full rounded-sm object-contain shadow-2xl"
                      onClick={(e) => e.stopPropagation()}
                      initial={reduce ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={reduce ? {} : { opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      draggable={false}
                    />
                  </AnimatePresence>
                </div>

                {/* top bar */}
                <div
                  className="absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-6 bg-gradient-to-b from-ink/85 via-ink/45 to-transparent px-5 pb-10 pt-4 md:px-8"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-widest text-rose">
                      {current.category}
                    </p>
                    <p className="mt-1 truncate font-display text-lg text-paper md:text-xl">
                      {current.brand}
                      <span className="ml-2 text-sm text-paper/60">{current.title}</span>
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <a
                      href={current.pdf}
                      download
                      className="hidden items-center gap-2 rounded-full border border-paper/25 bg-ink/30 px-4 py-2 text-[11px] uppercase tracking-widest text-paper/80 backdrop-blur-sm transition-colors hover:border-paper/60 hover:text-paper sm:inline-flex"
                    >
                      <Download className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                      PDF
                    </a>
                    <button
                      type="button"
                      onClick={close}
                      aria-label="Close"
                      className="rounded-full border border-paper/25 bg-ink/30 p-2 text-paper/80 backdrop-blur-sm transition-colors hover:border-paper/60 hover:text-paper"
                    >
                      <X className="h-4 w-4" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>

                {/* arrows */}
                {total > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        step(-1);
                      }}
                      aria-label="Previous page"
                      className="absolute left-2 top-1/2 z-20 -translate-y-1/2 rounded-full border border-paper/25 bg-ink/40 p-2.5 text-paper/80 backdrop-blur-sm transition-colors hover:border-paper/60 hover:text-paper md:left-5"
                    >
                      <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        step(1);
                      }}
                      aria-label="Next page"
                      className="absolute right-2 top-1/2 z-20 -translate-y-1/2 rounded-full border border-paper/25 bg-ink/40 p-2.5 text-paper/80 backdrop-blur-sm transition-colors hover:border-paper/60 hover:text-paper md:right-5"
                    >
                      <ChevronRight className="h-5 w-5" strokeWidth={1.5} />
                    </button>
                  </>
                )}

                {/* footer */}
                <div
                  className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-center gap-4 bg-gradient-to-t from-ink/85 via-ink/45 to-transparent px-5 pt-10 pb-4 md:px-8"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="text-[11px] uppercase tracking-widest text-paper/70">
                    {pageNo} / {total}
                  </span>
                  {total > 1 && (
                    <div className="flex items-center gap-1.5">
                      {current.pages.map((p, idx) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setViewer({ index: viewer.index, page: idx })}
                          aria-label={`Go to page ${idx + 1}`}
                          aria-current={idx === viewer.page}
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            idx === viewer.page ? "w-5 bg-rose" : "w-1.5 bg-paper/35 hover:bg-paper/70"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </>,
          document.body
        )}
    </section>
  );
}
