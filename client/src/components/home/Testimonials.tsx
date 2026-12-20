"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { LuArrowRight } from "react-icons/lu";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import { homeTestimonials, homeTestimonialsCopy } from "@/data/home";

export function Testimonials() {
  const reduceMotion = useReducedMotion();
  const [api, setApi] = useState<CarouselApi>();
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!api) return;

    const onSelect = () => setActiveIndex(api.selectedScrollSnap());
    api.on("select", onSelect);

    return () => {
      api.off("select", onSelect);
    };
  }, [api]);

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

  return (
    <section className="bg-primary px-6 py-[80px] text-white max-[560px]:px-[18px] max-[560px]:py-[58px]">
      <motion.div
        className="mx-auto w-full max-w-[800px] text-center"
        initial="hidden"
        variants={containerVariants}
        viewport={{ amount: 0.4, once: true }}
        whileInView="visible"
      >
        <motion.div
          aria-hidden="true"
          className="h-12 font-serif text-[80px] leading-[0.95] text-white/40"
          variants={itemVariants}
        >
          “
        </motion.div>

        <motion.p
          className="my-[14px] text-[11px] font-extrabold uppercase leading-[1.4] tracking-[0.14em] text-white/72"
          variants={itemVariants}
        >
          {homeTestimonialsCopy.eyebrow}
        </motion.p>

        <motion.div variants={itemVariants}>
          <Carousel
            opts={{ align: "start", duration: 400, loop: true }}
            setApi={setApi}
          >
            <CarouselContent>
              {homeTestimonials.map((testimonial) => (
                <CarouselItem key={testimonial.id}>
                  <blockquote className="m-0 min-h-[88px] text-[clamp(20px,3vw,29px)] font-semibold leading-[1.45] tracking-[-0.035em] max-[560px]:min-h-[140px] max-[560px]:text-[21px]">
                    {testimonial.quote}
                  </blockquote>
                  <div className="mt-[22px] flex items-center justify-center gap-[10px] text-left">
                    <span
                      aria-hidden="true"
                      className="size-[9px] shrink-0 rounded-full bg-accent"
                    />
                    <span>
                      <strong className="block text-[12px]">
                        {testimonial.name}
                      </strong>
                      <small className="mt-[3px] block text-[10px] text-white/68">
                        {testimonial.location}
                      </small>
                    </span>
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
          </Carousel>
        </motion.div>

        <motion.div
          aria-label="Testimonial controls"
          className="mt-[22px] flex items-center justify-center gap-2"
          variants={itemVariants}
        >
          {homeTestimonials.map((testimonial, index) => (
            <button
              aria-current={activeIndex === index}
              aria-label={`Show testimonial ${index + 1}`}
              className={`h-[7px] cursor-pointer rounded-full border-0 p-0 ${
                activeIndex === index ? "w-[19px] bg-white" : "w-[7px] bg-white/48"
              }`}
              key={testimonial.id}
              onClick={() => api?.scrollTo(index)}
              type="button"
            />
          ))}
          <button
            aria-label="Next testimonial"
            className="ml-2 grid size-8 cursor-pointer place-items-center rounded-full border border-white/40 bg-transparent p-0 text-white"
            onClick={() => api?.scrollNext()}
            type="button"
          >
            <LuArrowRight aria-hidden="true" className="size-4" />
          </button>
        </motion.div>
      </motion.div>
    </section>
  );
}
