"use client";

import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import {
  LuArrowRight,
  LuHeart,
  LuShieldCheck,
  LuUsersRound,
} from "react-icons/lu";
import { homeReasons, homeReasonsCopy } from "@/data/home";

type ReasonIcon = (typeof homeReasons)[number]["icon"];

function ReasonGlyph({ icon }: { icon: ReasonIcon }) {
  if (icon === "heart") {
    return <LuHeart aria-hidden="true" className="size-[19px]" />;
  }

  if (icon === "users") {
    return <LuUsersRound aria-hidden="true" className="size-[19px]" />;
  }

  return <LuShieldCheck aria-hidden="true" className="size-[19px]" />;
}

export function MoreThanDonation() {
  const reduceMotion = useReducedMotion();

  const containerVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        delayChildren: reduceMotion ? 0 : 0.05,
        staggerChildren: reduceMotion ? 0 : 0.1,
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

  const rowVariants: Variants = {
    hidden: {
      opacity: reduceMotion ? 1 : 0,
      y: reduceMotion ? 0 : 20,
    },
    visible: (index: number) => ({
      opacity: 1,
      y: 0,
      transition: {
        duration: reduceMotion ? 0 : 0.55,
        delay: reduceMotion ? 0 : index * 0.12,
        ease: "easeOut",
      },
    }),
  };

  return (
    <section className="bg-canvas">
      <div className="mx-auto grid w-full max-w-[1120px] grid-cols-[0.85fr_1.15fr] items-start gap-[100px] px-6 pt-[32px] pb-[90px] max-[1050px]:gap-[55px] max-[780px]:grid-cols-1 max-[780px]:gap-[32px] max-[780px]:pt-0 max-[780px]:pb-[68px] max-[560px]:px-4 max-[560px]:pt-[55px] max-[560px]:pb-[55px]">
        <motion.div
          className="sticky top-[118px] max-[780px]:static"
          initial="hidden"
          variants={containerVariants}
          viewport={{ amount: 0.4, once: true }}
          whileInView="visible"
        >
          <motion.p
            className="m-0 mb-[10px] text-[11px] font-extrabold uppercase leading-[1.4] tracking-[0.14em] text-primary-text"
            variants={itemVariants}
          >
            {homeReasonsCopy.eyebrow}
          </motion.p>
          <motion.h2
            className="m-0 max-w-[410px] text-[clamp(1.875rem,3.5vw,2.75rem)]"
            variants={itemVariants}
          >
            {homeReasonsCopy.title}
          </motion.h2>
          <motion.p
            className="m-0 mt-4 mb-5 max-w-[420px] text-[14px] leading-[1.75] text-text-muted"
            variants={itemVariants}
          >
            {homeReasonsCopy.lede}
          </motion.p>
          <motion.div variants={itemVariants}>
            <Link
              className="group inline-flex items-center gap-[9px] text-[13px] font-bold text-primary-text"
              href={homeReasonsCopy.action.href}
            >
              {homeReasonsCopy.action.label}
              <LuArrowRight
                aria-hidden="true"
                className="size-4 transition-transform duration-200 group-hover:translate-x-1"
              />
            </Link>
          </motion.div>
        </motion.div>

        <div className="grid min-w-0">
          {homeReasons.map((reason, index) => (
            <motion.article
              className="grid grid-cols-[46px_1fr_20px] items-start gap-4 border-b border-border py-[22px] first:pt-0 max-[560px]:grid-cols-[39px_1fr_16px] max-[560px]:gap-3"
              custom={index}
              initial="hidden"
              key={reason.id}
              whileInView="visible"
              variants={rowVariants}
              viewport={{ amount: 0.35, once: true }}
            >
              <span className="grid size-[42px] place-items-center rounded-[14px] bg-secondary text-primary-text max-[560px]:size-9">
                <ReasonGlyph icon={reason.icon} />
              </span>

              <div className="min-w-0">
                <span className="m-0 mb-[5px] block text-[9px] font-extrabold tracking-[0.12em] text-primary-text">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h3 className="m-0 mb-[6px] text-[17px]">{reason.title}</h3>
                <p className="m-0 max-w-[430px] text-[12px] leading-[1.7] text-text-muted">
                  {reason.body}
                </p>
              </div>

              <LuArrowRight
                aria-hidden="true"
                className="size-4 text-text-muted"
              />
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
