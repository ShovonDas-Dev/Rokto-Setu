"use client";

import { useState } from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { LuChevronDown, LuHeart } from "react-icons/lu";
import {
  homeBloodCompatibility,
  homeBloodGroupCopy,
  homeBloodGroups,
} from "@/data/home";

type BloodGroup = (typeof homeBloodGroups)[number];

function CompatibilityBadge({
  group,
  index,
  reduceMotion,
}: {
  group: string;
  index: number;
  reduceMotion: boolean | null;
}) {
  return (
    <motion.li
      animate={{ opacity: 1, y: 0 }}
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/20 bg-white/10 px-[9px] py-1.5 text-[11px] font-extrabold text-white"
      initial={{
        opacity: reduceMotion ? 1 : 0,
        y: reduceMotion ? 0 : 6,
      }}
      transition={{
        duration: reduceMotion ? 0 : 0.3,
        delay: reduceMotion ? 0 : index * 0.04,
        ease: "easeOut",
      }}
    >
      <span aria-hidden="true" className="text-[7px] text-accent">
        ●
      </span>
      {group}
    </motion.li>
  );
}

export function BloodGroupGuide() {
  const reduceMotion = useReducedMotion();
  const [selected, setSelected] = useState<BloodGroup>("O+");
  const compatibility = homeBloodCompatibility[selected];

  const containerVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        delayChildren: reduceMotion ? 0 : 0.05,
        staggerChildren: reduceMotion ? 0 : 0.09,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: {
      opacity: reduceMotion ? 1 : 0,
      y: reduceMotion ? 0 : 18,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: reduceMotion ? 0 : 0.55, ease: "easeOut" },
    },
  };

  const cardVariants: Variants = {
    hidden: {
      opacity: reduceMotion ? 1 : 0,
      y: reduceMotion ? 0 : 26,
      scale: reduceMotion ? 1 : 0.97,
    },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { duration: reduceMotion ? 0 : 0.6, ease: "easeOut" },
    },
  };

  return (
    <section className="bg-[#1f2430] px-6 py-[70px] text-white dark:bg-[#171b24] max-[560px]:px-4 max-[560px]:py-[55px]">
      <div className="mx-auto grid w-full max-w-[1080px] grid-cols-[1fr_0.84fr] items-center gap-[90px] max-[1050px]:gap-[45px] max-[780px]:grid-cols-1 max-[780px]:gap-[25px]">
        <motion.div
          initial="hidden"
          variants={containerVariants}
          viewport={{ amount: 0.35, once: true }}
          whileInView="visible"
        >
          <motion.p
            className="m-0 mb-[10px] text-[11px] font-extrabold uppercase leading-[1.4] tracking-[0.14em] text-[color-mix(in_srgb,white_75%,var(--color-accent))]"
            variants={itemVariants}
          >
            {homeBloodGroupCopy.eyebrow}
          </motion.p>
          <motion.h2
            className="m-0 max-w-[475px] text-[clamp(2rem,4vw,3rem)]"
            variants={itemVariants}
          >
            {homeBloodGroupCopy.title}
          </motion.h2>
          <motion.p
            className="m-0 mt-[15px] mb-5 max-w-[430px] text-[13px] leading-[1.75] text-white/70"
            variants={itemVariants}
          >
            {homeBloodGroupCopy.lede}
          </motion.p>

          <motion.div className="relative w-fit" variants={itemVariants}>
            <label className="sr-only" htmlFor="blood-group-picker">
              {homeBloodGroupCopy.selectLabel}
            </label>
            <select
              className="min-w-[125px] appearance-none rounded-xl border border-white/25 bg-white/9 py-[10px] pl-[14px] pr-10 text-sm text-white outline-none [&>option]:bg-surface [&>option]:text-text-primary"
              id="blood-group-picker"
              onChange={(event) =>
                setSelected(event.target.value as BloodGroup)
              }
              value={selected}
            >
              {homeBloodGroups.map((group) => (
                <option key={group} value={group}>
                  {group}
                </option>
              ))}
            </select>
            <LuChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-white/70"
            />
          </motion.div>

          <motion.p
            className="m-0 mt-4 max-w-[390px] text-[10px] leading-[1.75] text-white/70"
            variants={itemVariants}
          >
            {homeBloodGroupCopy.disclaimer}
          </motion.p>
        </motion.div>

        <motion.div
          className="w-full rounded-[24px] border border-white/15 bg-white/7 p-[27px] max-[780px]:max-w-[540px] max-[560px]:p-5"
          initial="hidden"
          variants={cardVariants}
          viewport={{ amount: 0.3, once: true }}
          whileInView="visible"
        >
          <div className="flex items-center justify-between border-b border-white/15 pb-5">
            <div aria-live="polite">
              <span className="mb-1.5 block text-[9px] font-extrabold uppercase tracking-[0.14em] text-white/65">
                {homeBloodGroupCopy.selectedLabel}
              </span>
              <motion.strong
                animate={{ opacity: 1, y: 0 }}
                className="block text-[38px] font-bold tracking-[-0.02em]"
                initial={{
                  opacity: reduceMotion ? 1 : 0,
                  y: reduceMotion ? 0 : -8,
                }}
                key={selected}
                transition={{ duration: reduceMotion ? 0 : 0.3, ease: "easeOut" }}
              >
                {selected}
              </motion.strong>
            </div>
            <span className="grid size-12 place-items-center rounded-2xl bg-primary text-white">
              <LuHeart
                aria-hidden="true"
                className="size-[22px] fill-current"
              />
            </span>
          </div>

          <div className="pt-[18px]">
            <h3 className="m-0 mb-3 text-[11px] tracking-normal">
              {homeBloodGroupCopy.receiveLabel}
            </h3>
            <ul className="flex flex-wrap gap-[7px]" key={`receive-${selected}`}>
              {compatibility.receive.map((group, index) => (
                <CompatibilityBadge
                  group={group}
                  index={index}
                  key={group}
                  reduceMotion={reduceMotion}
                />
              ))}
            </ul>
          </div>

          <div className="pt-[18px]">
            <h3 className="m-0 mb-3 text-[11px] tracking-normal">
              {homeBloodGroupCopy.donateLabel}
            </h3>
            <ul className="flex flex-wrap gap-[7px]" key={`donate-${selected}`}>
              {compatibility.donate.map((group, index) => (
                <CompatibilityBadge
                  group={group}
                  index={index}
                  key={group}
                  reduceMotion={reduceMotion}
                />
              ))}
            </ul>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
