"use client";

import Link from "next/link";
import { FiActivity, FiHeart, FiShield } from "react-icons/fi";
import heroImage from "@/image/donor-hero.png";

export function AuthVisualPanel() {
  return (
    <section className="relative flex min-h-[230px] flex-col justify-between overflow-hidden bg-footer px-[21px] py-[19px] text-white sm:min-h-0 sm:px-[clamp(28px,5vw,68px)] sm:py-[34px] dark:bg-[#171b24]">
      <div
        aria-label="A donor and volunteer sharing a moment at a blood donation clinic"
        className="auth-hero-image absolute inset-0"
        role="img"
        style={
          {
            "--auth-hero": `url(${heroImage.src})`,
          } as React.CSSProperties
        }
      />

      <Link
        aria-label="RoktoSetu home"
        className="relative z-[2] inline-flex w-fit items-center gap-2.5 font-display text-lg font-extrabold leading-tight tracking-[-0.045em] text-white"
        href="/"
      >
        <span className="grid size-[38px] flex-none place-items-center rounded-[14px] bg-primary text-primary-foreground shadow-[0_8px_18px_rgb(179_18_45_/_19%)]">
          <FiActivity aria-hidden="true" className="size-[19px]" />
        </span>
        <span>
          Rokto
          <span className="text-white/85">Setu</span>
        </span>
      </Link>

      <div className="relative z-[2] max-w-[460px] py-[25px] sm:py-[50px]">
        <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.08em] text-[color-mix(in_srgb,white_76%,var(--color-accent))]">
          <FiHeart aria-hidden="true" className="size-3.5" />
          A little can mean everything
        </span>
        <h1 className="mb-1.5 mt-[11px] max-w-[400px] text-[26px] sm:mt-[18px] sm:mb-[13px] sm:max-w-none sm:text-[clamp(34px,4vw,52px)]">
          Be the bridge between a donor and a life.
        </h1>
        <p className="m-0 max-w-[380px] text-[10px] leading-normal text-white/70 sm:text-[13px] sm:leading-[1.7]">
          Every connection is a chance to make care feel closer, kinder and more
          human.
        </p>
        <div className="mt-7 hidden items-center gap-[11px] sm:flex">
          <span className="grid size-[34px] flex-none place-items-center rounded-xl bg-white/10 p-2 text-[var(--color-accent)]">
            <FiShield aria-hidden="true" />
          </span>
          <span>
            <strong className="block text-[11px] font-bold">
              Built around people
            </strong>
            <small className="mt-0.5 block text-[9px] text-white/65">
              Connecting communities across Bangladesh
            </small>
          </span>
        </div>
      </div>
      <div aria-hidden="true" />
    </section>
  );
}
