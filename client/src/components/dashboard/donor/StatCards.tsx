"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { IconType } from "react-icons";
import { LuHeartPulse, LuHourglass, LuSend } from "react-icons/lu";
import { Card } from "@/components/ui/Card";

type Stat = {
  title: string;
  description: string;
  value: number;
  icon: IconType;
  toneClasses: string;
};

type StatCardsProps = {
  openRequestCount: number;
  sharedCount: number;
  totalDonations: number;
  isLoading: boolean;
};

// The four requested stats minus "community donors" (no API yet, card hidden).
export function StatCards({
  openRequestCount,
  sharedCount,
  totalDonations,
  isLoading,
}: StatCardsProps) {
  const reduceMotion = useReducedMotion();

  const stats: Stat[] = [
    {
      title: "Open requests",
      description: "Your requests still looking for a donor",
      value: openRequestCount,
      icon: LuHourglass,
      toneClasses:
        "border-warning/30 bg-[color-mix(in_srgb,var(--color-warning)_12%,var(--color-surface))] text-warning",
    },
    {
      title: "Total donations",
      description: "Donations you have completed",
      value: totalDonations,
      icon: LuHeartPulse,
      toneClasses:
        "border-success/30 bg-[color-mix(in_srgb,var(--color-success)_12%,var(--color-surface))] text-success",
    },
    {
      title: "Requests shared",
      description: "Requests you have posted for others",
      value: sharedCount,
      icon: LuSend,
      toneClasses: "border-primary/20 bg-primary-soft text-primary-text",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {stats.map(({ title, description, value, icon: Icon, toneClasses }, index) => (
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          initial={{ opacity: 0, y: reduceMotion ? 0 : 10 }}
          key={title}
          transition={{
            duration: reduceMotion ? 0 : 0.25,
            delay: reduceMotion ? 0 : index * 0.06,
            ease: "easeOut",
          }}
        >
          <Card className="h-full p-5">
            <div className="flex items-start justify-between gap-3">
              <span
                aria-hidden="true"
                className={`grid size-11 place-items-center rounded-full border ${toneClasses}`}
              >
                <Icon className="size-5" />
              </span>
              {isLoading ? (
                <span className="h-8 w-12 animate-pulse rounded-control bg-secondary" />
              ) : (
                <span className="font-display text-3xl font-extrabold leading-none text-text-primary">
                  {value}
                </span>
              )}
            </div>
            <h3 className="mt-4 text-base font-bold text-text-primary">
              {title}
            </h3>
            <p className="mt-1 text-sm text-text-muted">{description}</p>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
