"use client";

import Link from "next/link";
import { LuCircleAlert, LuUser } from "react-icons/lu";
import { Card } from "@/components/ui/Card";
import { SectionHeading } from "./CardStates";

type ProfileReminderCardProps = {
  bloodGroup?: string | null;
  district?: string | null;
  upazila?: string | null;
};

// Shown only while required profile fields are missing.
export function ProfileReminderCard({
  bloodGroup,
  district,
  upazila,
}: ProfileReminderCardProps) {
  const missing: string[] = [];
  if (!bloodGroup) missing.push("blood group");
  if (!district) missing.push("district");
  if (!upazila) missing.push("upazila");

  if (missing.length === 0) return null;

  return (
    <Card className="p-5 sm:p-6">
      <SectionHeading
        subtitle="Your donations and matches use these details"
        title="Complete your profile"
      />

      <div className="mt-4 flex flex-col gap-4 rounded-control border border-warning/30 bg-[color-mix(in_srgb,var(--color-warning)_10%,var(--color-surface))] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="grid size-10 flex-none place-items-center rounded-full bg-surface text-warning"
          >
            <LuCircleAlert className="size-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-text-primary">
              Still missing: {missing.join(", ")}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-text-muted">
              Add these so donors and patients can match with you correctly.
            </p>
          </div>
        </div>

        <Link
          className="inline-flex min-h-9 shrink-0 items-center justify-center gap-2 rounded-button bg-primary px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
          href="/profile"
        >
          <LuUser aria-hidden="true" className="size-4" />
          Complete profile
        </Link>
      </div>
    </Card>
  );
}
