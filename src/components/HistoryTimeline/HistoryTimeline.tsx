"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import styles from "./HistoryTimeline.module.css";

export interface HistoryTimelineChapter {
  anchorId: string;
  code: string;
  title: string;
  timelineMark: string;
}

interface HistoryTimelineProps {
  chapters: HistoryTimelineChapter[];
}

interface TrackMetrics {
  isDesktop: boolean;
  trackStart: number;
  trackLength: number;
  progressLength: number;
  axisCenter: number;
  markerPos: number;
}

const DESKTOP_MEDIA = "(min-width: 960px)";
const REDUCED_MOTION_MEDIA = "(prefers-reduced-motion: reduce)";

export function HistoryTimeline({ chapters }: HistoryTimelineProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [metrics, setMetrics] = useState<TrackMetrics | null>(null);

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const dotRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    if (chapters.length === 0) return;

    let rafId = 0;

    const updateActiveFromScroll = () => {
      rafId = 0;
      const threshold = window.innerHeight * 0.4;
      let nextIndex = 0;

      for (let i = 0; i < chapters.length; i += 1) {
        const section = document.getElementById(chapters[i].anchorId);
        if (!section) continue;
        if (section.getBoundingClientRect().top <= threshold) {
          nextIndex = i;
        }
      }

      setActiveIndex((prev) => (prev === nextIndex ? prev : nextIndex));
    };

    const scheduleUpdate = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateActiveFromScroll);
    };

    updateActiveFromScroll();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [chapters]);

  useLayoutEffect(() => {
    if (chapters.length === 0) return;

    const measure = () => {
      const isDesktop = window.matchMedia(DESKTOP_MEDIA).matches;
      const firstDot = dotRefs.current[0];
      const lastDot = dotRefs.current[chapters.length - 1];
      const activeDot = dotRefs.current[activeIndex] ?? firstDot;

      if (!firstDot || !lastDot || !activeDot) return;

      if (isDesktop) {
        const axisCenter = activeDot.offsetLeft + activeDot.offsetWidth / 2;
        const firstY = firstDot.offsetTop + firstDot.offsetHeight / 2;
        const lastY = lastDot.offsetTop + lastDot.offsetHeight / 2;
        const activeY = activeDot.offsetTop + activeDot.offsetHeight / 2;

        setMetrics({
          isDesktop: true,
          trackStart: firstY,
          trackLength: Math.max(0, lastY - firstY),
          progressLength: Math.max(0, activeY - firstY),
          axisCenter,
          markerPos: activeY,
        });
      } else {
        const axisCenter = activeDot.offsetTop + activeDot.offsetHeight / 2;
        const firstX = firstDot.offsetLeft + firstDot.offsetWidth / 2;
        const lastX = lastDot.offsetLeft + lastDot.offsetWidth / 2;
        const activeX = activeDot.offsetLeft + activeDot.offsetWidth / 2;

        setMetrics({
          isDesktop: false,
          trackStart: firstX,
          trackLength: Math.max(0, lastX - firstX),
          progressLength: Math.max(0, activeX - firstX),
          axisCenter,
          markerPos: activeX,
        });
      }
    };

    measure();

    const onResize = () => measure();
    window.addEventListener("resize", onResize, { passive: true });

    let cancelled = false;
    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) measure();
      });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("resize", onResize);
    };
  }, [activeIndex, chapters.length]);

  useEffect(() => {
    const isDesktop = window.matchMedia(DESKTOP_MEDIA).matches;
    if (isDesktop) return;

    const scroller = scrollerRef.current;
    const activeLink = linkRefs.current[activeIndex];
    if (!scroller || !activeLink) return;

    const prefersReducedMotion =
      window.matchMedia(REDUCED_MOTION_MEDIA).matches;
    const targetLeft =
      activeLink.offsetLeft -
      (scroller.clientWidth - activeLink.offsetWidth) / 2;

    scroller.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, [activeIndex]);

  const trackLineStyle = metrics
    ? metrics.isDesktop
      ? {
          top: `${metrics.trackStart}px`,
          height: `${metrics.trackLength}px`,
          left: `${metrics.axisCenter - 1}px`,
        }
      : {
          left: `${metrics.trackStart}px`,
          width: `${metrics.trackLength}px`,
          top: `${metrics.axisCenter - 1}px`,
        }
    : undefined;

  const progressStyle = metrics
    ? metrics.isDesktop
      ? {
          top: `${metrics.trackStart}px`,
          height: `${metrics.progressLength}px`,
          left: `${metrics.axisCenter - 1}px`,
        }
      : {
          left: `${metrics.trackStart}px`,
          width: `${metrics.progressLength}px`,
          top: `${metrics.axisCenter - 1}px`,
        }
    : undefined;

  const markerStyle = metrics
    ? metrics.isDesktop
      ? {
          left: `${metrics.axisCenter - 9}px`,
          top: "0px",
          transform: `translate3d(0, ${metrics.markerPos - 9}px, 0)`,
          opacity: 1,
        }
      : {
          top: `${metrics.axisCenter - 9}px`,
          left: "0px",
          transform: `translate3d(${metrics.markerPos - 9}px, 0, 0)`,
          opacity: 1,
        }
    : { opacity: 0 };

  return (
    <nav aria-label="Linha do tempo da história" className={styles.timelineNav}>
      <div className={styles.navHeader}>
        <p className={styles.eyebrow}>Linha do tempo</p>
        <span className={styles.stepCounter} aria-hidden="true">
          {chapters[activeIndex]?.code ?? "01"}/{String(chapters.length).padStart(2, "0")}
        </span>
      </div>

      <div className={styles.scrollContainer} ref={scrollerRef}>
        <div className={styles.trackStage}>
          <div
            className={styles.trackLine}
            style={trackLineStyle}
            aria-hidden="true"
          />
          <div
            className={styles.trackProgress}
            style={progressStyle}
            aria-hidden="true"
          />
          <span
            className={styles.jumpMarker}
            style={markerStyle}
            aria-hidden="true"
          />

          <ol className={styles.list}>
            {chapters.map((chapter, index) => {
              const state =
                index === activeIndex
                  ? "active"
                  : index < activeIndex
                    ? "past"
                    : "future";

              return (
                <li key={chapter.anchorId} className={styles.item}>
                  <a
                    ref={(el) => {
                      linkRefs.current[index] = el;
                    }}
                    href={`#${chapter.anchorId}`}
                    className={styles.link}
                    data-state={state}
                    aria-current={state === "active" ? "step" : undefined}
                    onClick={() => setActiveIndex(index)}
                  >
                    <span
                      ref={(el) => {
                        dotRefs.current[index] = el;
                      }}
                      className={styles.dot}
                      data-state={state}
                      aria-hidden="true"
                    />
                    <span className={styles.content}>
                      <span className={styles.metaRow}>
                        <span className={styles.mark}>{chapter.timelineMark}</span>
                        <span className={styles.code}>Cap. {chapter.code}</span>
                      </span>
                      <span className={styles.title}>{chapter.title}</span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </nav>
  );
}
