"use client";

import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { homeStats, homeStatsNote } from "@/data/home";

type StatIcon = (typeof homeStats)[number]["icon"];

function StatIconGlyph({ icon }: { icon: StatIcon }) {
  if (icon === "heart") {
    return (
      <svg
        aria-hidden="true"
        className="size-[18px] max-sm:size-[14px]"
        fill="currentColor"
        viewBox="0 0 24 24"
      >
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l8.84 8.84 8.84-8.84a5.5 5.5 0 0 0 0-7.78Z" />
      </svg>
    );
  }

  if (icon === "users") {
    return (
      <svg
        aria-hidden="true"
        className="size-[18px] max-sm:size-[14px]"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
        viewBox="0 0 24 24"
      >
        <path d="M16 20v-1.6A3.4 3.4 0 0 0 12.6 15H6.4A3.4 3.4 0 0 0 3 18.4V20" />
        <circle cx="9.5" cy="8" r="3.2" />
        <path d="M21 20v-1.6a3.4 3.4 0 0 0-2.6-3.3M16.4 5.2a3.2 3.2 0 0 1 0 5.7" />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      className="size-[18px] max-sm:size-[14px]"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
    >
      <path d="M20 10c0 4.4-8 11-8 11S4 14.4 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.6" />
    </svg>
  );
}

function Counter({ value, suffix }: { value: number; suffix: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { amount: 0.4, once: true });
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;

    const animation = animate(0, value, {
      duration: reduceMotion ? 0 : 1.1,
      ease: "easeOut",
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });

    return () => animation.stop();
  }, [inView, reduceMotion, value]);

  return (
    <span ref={ref}>
      {display.toLocaleString("en-US")}
      {suffix}
    </span>
  );
}

export function StatsStrip() {
  const reduceMotion = useReducedMotion();

  return (
    <motion.section
      aria-label="RoktoSetu impact"
      className="border-y border-border bg-surface px-6 py-5 max-sm:px-[14px] max-sm:py-[15px]"
      id="stats"
      initial={{ opacity: reduceMotion ? 1 : 0, y: reduceMotion ? 0 : 12 }}
      transition={{ duration: reduceMotion ? 0 : 0.4, ease: "easeOut" }}
      viewport={{ amount: 0.3, once: true }}
      whileInView={{ opacity: 1, y: 0 }}
    >
      <div className="mx-auto grid w-full max-w-[1120px] grid-cols-4 items-center gap-7 max-[780px]:gap-[15px] max-sm:gap-2">
        {homeStats.map((stat) => (
          <div
            className="grid grid-cols-[34px_auto] grid-rows-[auto_auto] items-center gap-x-[10px] max-sm:grid-cols-[29px_auto] max-sm:gap-x-[6px]"
            key={stat.id}
          >
            <span
              className="col-span-1 row-span-2 grid size-[34px] place-items-center rounded-[12px] text-primary-text max-sm:size-7"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--color-primary) 9%, var(--color-surface))",
              }}
            >
              <StatIconGlyph icon={stat.icon} />
            </span>
            <strong className="font-display text-[20px] font-bold tracking-[-0.04em] text-text-primary max-sm:text-[15px]">
              <Counter suffix={stat.suffix} value={stat.value} />
            </strong>
            <small className="text-[10px] text-text-muted max-sm:text-[8px]">
              {stat.label}
            </small>
          </div>
        ))}
        <p className="m-0 max-w-[180px] justify-self-end text-[11px] leading-[1.55] text-text-muted max-[780px]:hidden">
          {homeStatsNote}
        </p>
      </div>
    </motion.section>
  );
}
