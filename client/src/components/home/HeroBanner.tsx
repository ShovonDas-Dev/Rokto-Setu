"use client";

import Image from "next/image";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type Variants,
} from "framer-motion";
import { useRef, type MouseEvent } from "react";
import { homeCopy } from "@/data/home";

const ECG_PATH =
  "M2 25h103l18-1 13-16 21 34 22-32 20 15h44l15-1 12-14 17 28 18-13h108";

function HeartIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="currentColor"
      viewBox="0 0 24 24"
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l8.84 8.84 8.84-8.84a5.5 5.5 0 0 0 0-7.78Z" />
    </svg>
  );
}

function MapPinIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.9"
      viewBox="0 0 24 24"
    >
      <path d="M20 10c0 4.4-8 11-8 11S4 14.4 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.6" />
    </svg>
  );
}

function EcgLine() {
  const reduceMotion = useReducedMotion();

  return (
    <svg
      aria-hidden="true"
      className="mt-[18px] block h-[42px] w-full max-w-[410px] text-accent"
      viewBox="0 0 420 48"
    >
      <defs>
        <mask id="ecg-line-reveal">
          <motion.rect
            animate={{ scaleX: 1 }}
            fill="white"
            height="48"
            initial={{ scaleX: reduceMotion ? 1 : 0 }}
            style={{ transformOrigin: "0px 0px" }}
            transition={{ duration: reduceMotion ? 0 : 1.35, delay: reduceMotion ? 0 : 0.35 }}
            width="420"
            x="0"
            y="0"
          />
        </mask>
      </defs>
      <motion.path
        animate={{ opacity: reduceMotion ? 0.18 : [0, 0.32, 0.18] }}
        d={ECG_PATH}
        mask="url(#ecg-line-reveal)"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="6"
        transition={{
          delay: reduceMotion ? 0 : 1.3,
          duration: 1.4,
          ease: "easeInOut",
          repeat: reduceMotion ? 0 : Infinity,
        }}
      />
      <path
        d={ECG_PATH}
        fill="none"
        mask="url(#ecg-line-reveal)"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.2"
      />
    </svg>
  );
}

export function HeroBanner() {
  const reduceMotion = useReducedMotion();
  const visualRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: visualRef,
    offset: ["start end", "end start"],
  });
  const scrollOffset = useTransform(scrollYProgress, [0, 1], [28, -28]);
  const rotateX = useSpring(0, { damping: 18, stiffness: 120 });
  const rotateY = useSpring(0, { damping: 18, stiffness: 120 });

  const containerVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        delayChildren: reduceMotion ? 0 : 0.05,
        staggerChildren: reduceMotion ? 0 : 0.08,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: {
      opacity: reduceMotion ? 1 : 0,
      y: reduceMotion ? 0 : 14,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: reduceMotion ? 0 : 0.5, ease: "easeOut" },
    },
  };

  function handleMouseMove(event: MouseEvent<HTMLDivElement>) {
    if (reduceMotion || !window.matchMedia("(pointer: fine)").matches) return;

    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;

    rotateY.set(x * 8);
    rotateX.set(-y * 8);
  }

  function resetTilt() {
    rotateX.set(0);
    rotateY.set(0);
  }

  return (
    <section
      className="relative isolate overflow-hidden bg-canvas px-4 pb-[42px] pt-[68px] max-[780px]:px-5 max-[780px]:pb-[34px] max-[780px]:pt-[46px] max-sm:px-4"
      id="hero"
    >
      <motion.div
        aria-hidden="true"
        animate={
          reduceMotion
            ? undefined
            : { x: [0, 34, 0], y: [0, -28, 0] }
        }
        className="pointer-events-none absolute -left-[12%] top-[4%] -z-10 size-[440px] rounded-full bg-[radial-gradient(circle,var(--hero-red-glow),transparent_66%)] blur-[70px]"
        transition={{ duration: 12, ease: "easeInOut", repeat: Infinity }}
      />
      <motion.div
        aria-hidden="true"
        animate={
          reduceMotion
            ? undefined
            : { x: [0, -40, 0], y: [0, 26, 0] }
        }
        className="pointer-events-none absolute -bottom-[18%] -right-[10%] -z-10 size-[480px] rounded-full bg-[radial-gradient(circle,var(--hero-teal-glow),transparent_66%)] blur-[80px]"
        transition={{ duration: 14, ease: "easeInOut", repeat: Infinity }}
      />

      <motion.div
        animate="visible"
        className="mx-auto grid w-full max-w-[1190px] grid-cols-1 items-center gap-[30px] max-[1050px]:gap-[42px] lg:grid-cols-[minmax(0,1fr)_minmax(410px,0.94fr)] lg:gap-[clamp(48px,7vw,98px)]"
        initial="hidden"
        variants={containerVariants}
      >
        <motion.div className="relative z-10 min-w-0" variants={itemVariants}>
          <motion.div
            animate={
              reduceMotion ? undefined : { scale: [1, 1.28, 1], opacity: [1, 0.65, 1] }
            }
            className="inline-flex items-center gap-[9px] rounded-full border border-border bg-surface px-3 py-2 text-[11px] font-bold text-text-muted"
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            variants={itemVariants}
          >
            <motion.span
              animate={reduceMotion ? undefined : { scale: [1, 1.3, 1] }}
              className="size-[7px] rounded-full bg-accent shadow-[0_0_0_4px_var(--hero-teal-glow)]"
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            />
            {homeCopy.kicker}
          </motion.div>

          <motion.h1
            className="mt-[23px] max-w-[690px] text-[clamp(2.4375rem,11vw,4.25rem)] font-extrabold leading-[1.04] tracking-[-0.02em] text-text-primary lg:text-[clamp(2.75rem,5.3vw,4.5rem)]"
            variants={itemVariants}
          >
            {homeCopy.headline.map((line, lineIndex) => (
              <span className="block" key={`line-${lineIndex}`}>
                <span className="flex flex-wrap items-baseline gap-x-[0.22em]">
                  {line.map((word, wordIndex) => {
                    const delay = reduceMotion
                      ? 0
                      : 0.08 + (lineIndex * 3 + wordIndex) * 0.09;
                    const inner = (
                      <motion.span
                        animate={{ opacity: 1, y: "0%" }}
                        className={
                          word.accent
                            ? "relative inline-block text-primary-text"
                            : "inline-block"
                        }
                        initial={{
                          opacity: reduceMotion ? 1 : 0,
                          y: reduceMotion ? "0%" : "110%",
                        }}
                        transition={{ delay, duration: reduceMotion ? 0 : 0.58, ease: "easeOut" }}
                      >
                        {word.text}
                        {word.accent && (
                          <motion.span
                            animate={{ scaleX: 1 }}
                            className="absolute -bottom-[0.06em] left-0 h-[3px] w-full origin-left rounded-full bg-primary"
                            initial={{ scaleX: reduceMotion ? 1 : 0 }}
                            transition={{
                              delay: delay + 0.42,
                              duration: reduceMotion ? 0 : 0.45,
                              ease: "easeOut",
                            }}
                          />
                        )}
                      </motion.span>
                    );

                    return (
                      <span
                        className="-mb-[0.08em] inline-block overflow-hidden pb-[0.08em]"
                        key={`${word.text}-${wordIndex}`}
                      >
                        {inner}
                      </span>
                    );
                  })}
                </span>
              </span>
            ))}
          </motion.h1>

          <motion.div variants={itemVariants}>
            <EcgLine />
          </motion.div>

          <motion.p
            className="m-0 max-w-[490px] text-[14px] leading-[1.75] text-text-muted sm:text-[16px]"
            variants={itemVariants}
          >
            {homeCopy.lede}
          </motion.p>

          <motion.div
            className="mt-[28px] flex flex-wrap gap-3 max-sm:gap-2"
            variants={itemVariants}
          >
            <motion.div
              className="inline-flex"
              transition={{ duration: reduceMotion ? 0 : 0.16 }}
              whileHover={reduceMotion ? undefined : { y: -2 }}
              whileTap={reduceMotion ? undefined : { scale: 0.97 }}
            >
              <Link
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[16px] bg-primary px-[18px] text-[14px] font-bold text-primary-foreground transition-colors hover:bg-primary-hover max-sm:min-h-[42px] max-sm:px-3 max-sm:text-[11px]"
                href={homeCopy.primaryAction.href}
              >
                {homeCopy.primaryAction.label}
                <svg
                  aria-hidden="true"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.9"
                  viewBox="0 0 24 24"
                >
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
            </motion.div>

            <motion.div
              className="inline-flex"
              transition={{ duration: reduceMotion ? 0 : 0.16 }}
              whileHover={reduceMotion ? undefined : { y: -2 }}
              whileTap={reduceMotion ? undefined : { scale: 0.97 }}
            >
              <Link
                className="inline-flex min-h-[46px] items-center justify-center rounded-[16px] border border-border bg-surface px-[18px] text-[14px] font-bold text-text-primary transition-colors hover:bg-secondary max-sm:min-h-[42px] max-sm:px-3 max-sm:text-[11px]"
                href={homeCopy.secondaryAction.href}
              >
                {homeCopy.secondaryAction.label}
              </Link>
            </motion.div>
          </motion.div>

          <motion.div
            className="mt-[28px] flex items-center gap-3"
            variants={itemVariants}
          >
            <div aria-hidden="true" className="flex items-center pl-[2px]">
              {homeCopy.trust.initials.map((initial, index) => (
                <span
                  className="-ml-[3px] grid size-7 place-items-center rounded-full border-2 border-[var(--hero-avatar-ring)] bg-secondary text-[9px] font-extrabold text-primary-text first:ml-0"
                  key={initial}
                  style={
                    index === 1
                      ? {
                          backgroundColor:
                            "color-mix(in srgb, var(--color-accent) 18%, var(--color-surface))",
                          color: "var(--color-accent-foreground)",
                        }
                      : index === 2
                        ? {
                            backgroundColor:
                              "color-mix(in srgb, var(--color-primary) 12%, var(--color-surface))",
                          }
                        : undefined
                  }
                >
                  {initial}
                </span>
              ))}
            </div>
            <p className="m-0 text-[11px] leading-[1.55] text-text-muted">
              <strong className="font-bold text-text-primary">
                {homeCopy.trust.title}
              </strong>
              <br />
              {homeCopy.trust.subtitle}
            </p>
          </motion.div>
        </motion.div>

        <motion.div
          className="relative min-w-0"
          initial={{ opacity: reduceMotion ? 1 : 0, y: reduceMotion ? 0 : 24 }}
          style={{ perspective: 1200 }}
          variants={itemVariants}
          viewport={{ amount: 0.2, once: true }}
          whileInView={{ opacity: 1, y: 0 }}
        >
          <motion.div
            className="relative pr-5 pb-6 max-[780px]:mx-auto max-[780px]:w-full max-[780px]:max-w-[550px] max-[780px]:pr-[15px] max-[780px]:pb-0"
            onMouseLeave={resetTilt}
            onMouseMove={handleMouseMove}
            ref={visualRef}
            style={{
              rotateX,
              rotateY,
              y: reduceMotion ? 0 : scrollOffset,
            }}
          >
            <div className="relative aspect-[1.08] overflow-hidden rounded-[32px_32px_100px_32px] bg-secondary shadow-[var(--hero-image-shadow)] max-[780px]:aspect-[1.18] max-sm:rounded-[24px_24px_60px_24px]">
              <Image
                alt={homeCopy.imageAlt}
                className="object-cover"
                fetchPriority="high"
                fill
                preload
                sizes="(max-width: 780px) 90vw, 45vw"
                src="/images/hero-donation.jpg"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 top-1/2 bg-gradient-to-b from-transparent to-[#1f2430b8]" />

              <div className="absolute bottom-[22px] left-[22px] flex items-center gap-[11px] text-white max-sm:bottom-[14px] max-sm:left-[14px]">
                <span className="grid size-[38px] place-items-center rounded-[14px] bg-primary">
                  <HeartIcon className="size-[17px]" />
                </span>
                <span>
                  <strong className="block text-[13px] font-bold">
                    {homeCopy.imageCaption.title}
                  </strong>
                  <small className="mt-[3px] block text-[11px] text-white/78">
                    {homeCopy.imageCaption.subtitle}
                  </small>
                </span>
              </div>
            </div>

            <motion.div
              animate={
                reduceMotion
                  ? undefined
                  : { y: [12, -5, 12], rotate: [-7, 0, -7] }
              }
              aria-hidden="true"
              className="absolute right-0 top-[11%] grid h-[58px] w-[52px] place-items-center rounded-[56%_44%_58%_42%/62%_48%_52%_38%] bg-primary text-white shadow-[0_16px_32px_var(--hero-red-glow)]"
              transition={{
                duration: 4,
                ease: "easeInOut",
                repeat: Infinity,
              }}
            >
              <HeartIcon className="size-[21px]" />
            </motion.div>

            <motion.div
              animate={reduceMotion ? undefined : { y: [0, -7, 0] }}
              className="absolute -right-2 bottom-0 flex items-center gap-[9px] rounded-[15px] border border-border bg-surface px-4 py-3 shadow-menu max-sm:-right-1 max-sm:px-[11px] max-sm:py-[9px]"
              transition={{
                duration: 4.5,
                ease: "easeInOut",
                repeat: Infinity,
              }}
            >
              <span className="grid size-8 place-items-center rounded-[11px] bg-accent text-accent-foreground">
                <MapPinIcon className="size-4" />
              </span>
              <span>
                <strong className="block text-[11px] font-bold text-text-primary">
                  {homeCopy.location.title}
                </strong>
                <small className="mt-[2px] block text-[10px] text-text-muted">
                  {homeCopy.location.subtitle}
                </small>
              </span>
            </motion.div>
          </motion.div>
        </motion.div>
      </motion.div>

      <motion.a
        className="mx-auto mt-[38px] flex w-fit items-center gap-[9px] text-[10px] font-bold text-text-muted max-[780px]:mt-[28px]"
        href="#stats"
        transition={{ duration: reduceMotion ? 0 : 0.16 }}
        whileHover={reduceMotion ? undefined : { y: -2 }}
      >
        {homeCopy.scrollCue}
        <motion.svg
          animate={reduceMotion ? undefined : { y: [0, 4, 0] }}
          aria-hidden="true"
          className="size-[15px] text-primary-text"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.9"
          transition={{ duration: 1.8, ease: "easeInOut", repeat: Infinity }}
          viewBox="0 0 24 24"
        >
          <path d="M12 5v14M6 13l6 6 6-6" />
        </motion.svg>
      </motion.a>
    </section>
  );
}
