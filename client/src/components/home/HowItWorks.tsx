"use client";

import { motion, useReducedMotion, type Variants } from "framer-motion";
import { LuCheck, LuHeartHandshake, LuMapPin } from "react-icons/lu";
import { homeSteps, homeStepsCopy } from "@/data/home";

type StepIcon = (typeof homeSteps)[number]["icon"];

function StepGlyph({ icon }: { icon: StepIcon }) {
  if (icon === "pin") {
    return (
      <LuMapPin aria-hidden="true" className="size-5 max-[560px]:size-[18px]" />
    );
  }

  if (icon === "handshake") {
    return (
      <LuHeartHandshake
        aria-hidden="true"
        className="size-5 max-[560px]:size-[18px]"
      />
    );
  }

  return (
    <LuCheck aria-hidden="true" className="size-5 max-[560px]:size-[18px]" />
  );
}

export function HowItWorks() {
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

  const cardVariants: Variants = {
    hidden: {
      opacity: reduceMotion ? 1 : 0,
      y: reduceMotion ? 0 : 24,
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
    <section className="bg-canvas" id="how-it-works">
      <div className="mx-auto w-full max-w-[1120px] px-6 py-[90px] max-[780px]:py-[68px] max-[560px]:px-4 max-[560px]:py-[55px]">
        <motion.div
          className="mx-auto mb-[38px] max-w-[620px] text-center"
          initial="hidden"
          variants={containerVariants}
          viewport={{ amount: 0.4, once: true }}
          whileInView="visible"
        >
          <motion.p
            className="m-0 mb-[10px] text-[11px] font-extrabold uppercase leading-[1.4] tracking-[0.14em] text-primary-text"
            variants={itemVariants}
          >
            {homeStepsCopy.eyebrow}
          </motion.p>
          <motion.h2
            className="m-0 text-[clamp(1.875rem,3.5vw,2.75rem)]"
            variants={itemVariants}
          >
            {homeStepsCopy.title}
          </motion.h2>
          <motion.p
            className="m-0 mt-3 text-[14px] leading-[1.75] text-text-muted"
            variants={itemVariants}
          >
            {homeStepsCopy.lede}
          </motion.p>
        </motion.div>

        <div className="grid grid-cols-3 gap-[18px] max-[560px]:grid-cols-1">
          {homeSteps.map((step, index) => (
            <motion.article
              className="relative min-h-[226px] rounded-[22px] border border-border bg-surface p-6 shadow-[0_12px_35px_color-mix(in_srgb,var(--color-text-primary)_4%,transparent)] transition-shadow duration-200 hover:shadow-[0_18px_38px_color-mix(in_srgb,var(--color-text-primary)_8%,transparent)] max-[560px]:min-h-[180px]"
              custom={index}
              initial="hidden"
              key={step.id}
              whileHover={
                reduceMotion
                  ? undefined
                  : { y: -4, transition: { duration: 0.18, ease: "easeOut" } }
              }
              whileInView="visible"
              variants={cardVariants}
              viewport={{ amount: 0.25, once: true }}
            >
              <span
                className="grid size-11 place-items-center rounded-[15px] text-primary-text max-[560px]:size-10"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--color-primary) 9%, var(--color-surface))",
                }}
              >
                <StepGlyph icon={step.icon} />
              </span>

              <span className="absolute right-6 top-[27px] font-display text-[12px] font-extrabold text-text-primary/25">
                {String(index + 1).padStart(2, "0")}
              </span>

              <h3 className="m-0 mt-[27px] mb-2 text-[19px] max-[560px]:mt-[17px]">
                {step.title}
              </h3>
              <p className="m-0 text-[13px] leading-[1.7] text-text-muted">
                {step.body}
              </p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
