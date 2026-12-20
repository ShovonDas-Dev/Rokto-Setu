"use client";

import { useState } from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { LuArrowRight, LuMail, LuMapPin, LuPhone } from "react-icons/lu";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import {
  homeContactCopy,
  homeContactDetails,
  homeContactFormCopy,
} from "@/data/home";

type ContactIcon = (typeof homeContactDetails)[number]["icon"];

function ContactGlyph({ icon }: { icon: ContactIcon }) {
  if (icon === "phone") {
    return <LuPhone aria-hidden="true" className="size-[15px]" />;
  }

  if (icon === "mail") {
    return <LuMail aria-hidden="true" className="size-[15px]" />;
  }

  return <LuMapPin aria-hidden="true" className="size-[15px]" />;
}

export function ContactSection() {
  const reduceMotion = useReducedMotion();
  const [sent, setSent] = useState(false);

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

  const formVariants: Variants = {
    hidden: {
      opacity: reduceMotion ? 1 : 0,
      y: reduceMotion ? 0 : 22,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: reduceMotion ? 0 : 0.55,
        delay: reduceMotion ? 0 : 0.1,
        ease: "easeOut",
      },
    },
  };

  return (
    <section className="bg-secondary" id="contact">
      <div className="mx-auto grid w-full max-w-[1120px] grid-cols-[1fr_0.8fr] items-start gap-[90px] px-6 py-[78px] max-[980px]:gap-[50px] max-[780px]:grid-cols-1 max-[780px]:gap-[28px] max-[560px]:px-4 max-[560px]:py-[56px]">
        <motion.div
          initial="hidden"
          variants={containerVariants}
          viewport={{ amount: 0.35, once: true }}
          whileInView="visible"
        >
          <motion.p
            className="m-0 mb-[10px] text-[11px] font-extrabold uppercase leading-[1.4] tracking-[0.14em] text-primary-text"
            variants={itemVariants}
          >
            {homeContactCopy.eyebrow}
          </motion.p>
          <motion.h2
            className="m-0 max-w-[490px] text-[clamp(1.875rem,3.5vw,2.75rem)] max-[780px]:max-w-none"
            variants={itemVariants}
          >
            {homeContactCopy.title}
          </motion.h2>
          <motion.p
            className="m-0 mt-[14px] mb-[25px] max-w-[440px] text-[13px] leading-[1.75] text-text-muted max-[780px]:max-w-[560px]"
            variants={itemVariants}
          >
            {homeContactCopy.description}
          </motion.p>

          <motion.div
            className="grid grid-cols-2 gap-x-[26px] gap-y-[18px] max-[560px]:grid-cols-1 max-[560px]:gap-y-4"
            variants={itemVariants}
          >
            {homeContactDetails.map((detail) => {
              const content = (
                <>
                  <span className="inline-flex items-center gap-2 text-[10px] text-text-muted">
                    <ContactGlyph icon={detail.icon} />
                    {detail.label}
                  </span>
                  <strong className="text-[12px] font-semibold leading-[1.6] text-text-primary">
                    {detail.value}
                  </strong>
                </>
              );

              const classes =
                "grid gap-1 text-left transition-colors max-[560px]:gap-[3px]";

              return "href" in detail ? (
                <a
                  className={`${classes} hover:text-primary-text`}
                  href={detail.href}
                  key={detail.id}
                >
                  {content}
                </a>
              ) : (
                <div className={classes} key={detail.id}>
                  {content}
                </div>
              );
            })}
          </motion.div>
        </motion.div>

        <motion.form
          className="grid w-full gap-[14px] rounded-[22px] border border-border bg-surface p-[23px] shadow-[0_16px_38px_color-mix(in_srgb,var(--color-text-primary)_7%,transparent)] max-[780px]:max-w-[560px] max-[560px]:p-[17px]"
          initial="hidden"
          onSubmit={(event) => {
            event.preventDefault();
            setSent(true);
          }}
          variants={formVariants}
          viewport={{ amount: 0.2, once: true }}
          whileInView="visible"
        >
          <Input
            label={homeContactFormCopy.nameLabel}
            placeholder={homeContactFormCopy.namePlaceholder}
            required
          />
          <Input
            label={homeContactFormCopy.emailLabel}
            placeholder={homeContactFormCopy.emailPlaceholder}
            required
            type="email"
          />
          <Textarea
            className="min-h-[104px]"
            label={homeContactFormCopy.messageLabel}
            placeholder={homeContactFormCopy.messagePlaceholder}
            required
            rows={4}
          />

          {sent && (
            <p
              aria-live="polite"
              className="m-0 rounded-[10px] bg-accent-soft px-3 py-2 text-[12px] leading-[1.6] text-accent-foreground"
              role="status"
            >
              {homeContactFormCopy.success}
            </p>
          )}

          <Button className="group w-full" type="submit">
            {homeContactFormCopy.submitLabel}
            <LuArrowRight
              aria-hidden="true"
              className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
            />
          </Button>

          <small className="text-center text-[9px] leading-[1.5] text-text-muted">
            {homeContactFormCopy.note}
          </small>
        </motion.form>
      </div>
    </section>
  );
}
