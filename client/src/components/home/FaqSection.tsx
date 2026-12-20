"use client";

import { motion, useReducedMotion, type Variants } from "framer-motion";
import { LuMessageCircleHeart } from "react-icons/lu";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { homeFaqCopy, homeFaqItems } from "@/data/home";

export function FaqSection() {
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

  const listVariants: Variants = {
    hidden: {
      opacity: reduceMotion ? 1 : 0,
      y: reduceMotion ? 0 : 22,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: reduceMotion ? 0 : 0.55,
        delay: reduceMotion ? 0 : 0.08,
        ease: "easeOut",
      },
    },
  };

  return (
    <section className="bg-canvas" id="faq">
      <div className="mx-auto w-full max-w-[1120px] px-6 py-[90px] max-[780px]:py-[68px] max-[560px]:px-4 max-[560px]:py-[55px]">
        <div className="grid grid-cols-[0.9fr_1.1fr] items-start gap-[72px] max-[980px]:gap-[40px] max-[780px]:grid-cols-1 max-[780px]:gap-[28px]">
          <motion.div
            className="max-[780px]:max-w-[640px]"
            initial="hidden"
            variants={containerVariants}
            viewport={{ amount: 0.35, once: true }}
            whileInView="visible"
          >
            <motion.p
              className="m-0 mb-[10px] text-[11px] font-extrabold uppercase leading-[1.4] tracking-[0.14em] text-primary-text"
              variants={itemVariants}
            >
              {homeFaqCopy.eyebrow}
            </motion.p>
            <motion.h2
              className="m-0 max-w-[420px] text-[clamp(1.875rem,3.5vw,2.75rem)] max-[780px]:max-w-none"
              variants={itemVariants}
            >
              {homeFaqCopy.title}
            </motion.h2>
            <motion.p
              className="m-0 mt-4 max-w-[420px] text-[14px] leading-[1.75] text-text-muted max-[780px]:max-w-[560px]"
              variants={itemVariants}
            >
              {homeFaqCopy.lede}
            </motion.p>

            <motion.div
              className="mt-8 inline-flex items-center gap-3 rounded-[16px] border border-border bg-surface px-4 py-3 text-[13px] text-text-muted shadow-[0_10px_28px_color-mix(in_srgb,var(--color-text-primary)_4%,transparent)] max-[780px]:mt-6"
              variants={itemVariants}
            >
              <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-[12px] text-primary-text"
                style={{
                  backgroundColor:
                    "color-mix(in srgb, var(--color-primary) 9%, var(--color-surface))",
                }}
              >
                <LuMessageCircleHeart className="size-[18px]" />
              </span>
              <span className="leading-[1.6]">
                Real people, ready to help when you need it.
              </span>
            </motion.div>
          </motion.div>

          <motion.div
            initial="hidden"
            variants={listVariants}
            viewport={{ amount: 0.2, once: true }}
            whileInView="visible"
          >
            <Accordion
              className="rounded-[22px] border border-border bg-surface px-6 shadow-[0_12px_35px_color-mix(in_srgb,var(--color-text-primary)_4%,transparent)] max-[560px]:px-4"
              collapsible
              defaultValue={homeFaqItems[0]?.id}
              type="single"
            >
              {homeFaqItems.map((item) => (
                <AccordionItem
                  className="last:border-b-0"
                  key={item.id}
                  value={item.id}
                >
                  <AccordionTrigger>{item.question}</AccordionTrigger>
                  <AccordionContent>{item.answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
