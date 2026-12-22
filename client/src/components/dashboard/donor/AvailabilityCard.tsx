"use client";

import { useState } from "react";
import { toast } from "sonner";
import { LuCircleCheck, LuInfo, LuLoaderCircle, LuMoon, LuZap } from "react-icons/lu";
import { Card } from "@/components/ui/Card";
import {
  getNextEligibleDate,
  getDaysRemaining,
  updateAvailability,
  REST_DAYS,
  type DonorAvailability,
} from "@/lib/donor-dashboard-api";
import { ApiRequestError } from "@/lib/api-client";
import { SectionHeading } from "./CardStates";

type Option = {
  value: DonorAvailability;
  label: string;
  hint: string;
  icon: typeof LuCircleCheck;
};

const OPTIONS: Option[] = [
  {
    value: "available",
    label: "Available",
    hint: "I can donate now",
    icon: LuCircleCheck,
  },
  {
    value: "resting",
    label: "Resting",
    hint: "I donated recently and cannot donate yet",
    icon: LuMoon,
  },
  {
    value: "active",
    label: "Active",
    hint: "I use the platform but am not offering to donate",
    icon: LuZap,
  },
];

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatMaybeDate(value: string | Date | null | undefined): string {
  if (!value) return "Not recorded yet";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Not recorded yet";
  return formatDate(parsed);
}

type AvailabilityCardProps = {
  availability: DonorAvailability;
  lastDonationDate: string | Date | null | undefined;
  onSaved: () => void;
};

// Availability choice plus the rest-period countdown.
export function AvailabilityCard({
  availability,
  lastDonationDate,
  onSaved,
}: AvailabilityCardProps) {
  const [saving, setSaving] = useState<DonorAvailability | null>(null);
  const [error, setError] = useState("");
  // Keeps the highlight moving right after a save, even if the session
  // refetch is still in flight.
  const [pendingChoice, setPendingChoice] = useState<DonorAvailability | null>(
    null,
  );

  const current = pendingChoice ?? availability;
  const daysRemaining = getDaysRemaining(lastDonationDate);
  const inRestPeriod = daysRemaining > 0;
  const nextEligible = getNextEligibleDate(lastDonationDate);

  async function handleSelect(value: DonorAvailability) {
    if (saving || value === current) return;
    if (value === "available" && inRestPeriod) return;

    setSaving(value);
    setError("");
    try {
      await updateAvailability(value);
      setPendingChoice(value);
      toast.success(`Availability saved: ${value}.`);
      onSaved();
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : "Could not save your availability. Please try again.",
      );
    } finally {
      setSaving(null);
    }
  }

  return (
    <Card className="p-5 sm:p-6">
      <SectionHeading
        subtitle="Tell the community whether you are offering to donate"
        title="Availability"
      />

      <div
        aria-label="Availability options"
        className="mt-4 grid gap-2 sm:grid-cols-3"
        role="group"
      >
        {OPTIONS.map(
          ({ value, label, hint, icon: Icon }) => {
            const isSelected = current === value;
            const isBlocked =
              value === "available" && inRestPeriod;
            const isDisabled = saving !== null || isBlocked;

            return (
              <button
                aria-pressed={isSelected}
                className={[
                  "rounded-control border px-3 py-3 text-left transition-colors",
                  isSelected
                    ? "border-primary/40 bg-primary-soft"
                    : "border-border bg-surface hover:bg-secondary",
                  isDisabled ? "cursor-not-allowed opacity-60" : "",
                ].join(" ")}
                disabled={isDisabled}
                key={value}
                onClick={() => void handleSelect(value)}
                title={
                  isBlocked
                    ? `Rest period: available again on ${
                        nextEligible ? formatDate(nextEligible) : "a later date"
                      }`
                    : hint
                }
                type="button"
              >
                <span className="flex items-center gap-2">
                  <Icon
                    aria-hidden="true"
                    className={
                      isSelected ? "size-4 text-primary-text" : "size-4 text-text-muted"
                    }
                  />
                  <span className="text-sm font-bold text-text-primary">
                    {label}
                  </span>
                  {saving === value ? (
                    <span className="ml-auto text-[11px] text-text-muted">
                      Saving...
                    </span>
                  ) : null}
                </span>
                <span className="mt-1 block text-xs text-text-muted">
                  {isBlocked && nextEligible
                    ? `Resting until ${formatDate(nextEligible)}`
                    : hint}
                </span>
              </button>
            );
          },
        )}
      </div>

      {saving ? (
        <p
          className="mt-3 inline-flex items-center gap-2 text-xs text-text-muted"
          role="status"
        >
          <LuLoaderCircle
            aria-hidden="true"
            className="size-3.5 animate-spin"
          />
          Saving your choice...
        </p>
      ) : null}

      {error ? (
        <p
          className="mt-3 rounded-control border border-error/30 bg-[color-mix(in_srgb,var(--color-error)_10%,var(--color-surface))] px-3 py-2 text-xs font-semibold text-error"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <dl className="mt-4 grid gap-2 rounded-control border border-border bg-secondary px-4 py-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-text-muted">Last donation</dt>
          <dd className="mt-0.5 font-semibold text-text-primary">
            {formatMaybeDate(lastDonationDate)}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-text-muted">Next eligible date</dt>
          <dd className="mt-0.5 font-semibold text-text-primary">
            {!lastDonationDate
              ? "Eligible now"
              : nextEligible && getDaysRemaining(lastDonationDate) > 0
                ? formatDate(nextEligible)
                : "Eligible now"}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-text-muted">Days remaining</dt>
          <dd className="mt-0.5 font-semibold text-text-primary">
            {inRestPeriod ? `${daysRemaining} day${daysRemaining === 1 ? "" : "s"}` : "Eligible now"}
          </dd>
        </div>
      </dl>

      {inRestPeriod ? (
        <p className="mt-3 inline-flex items-start gap-2 text-xs text-text-muted">
          <LuInfo aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          You are in a {REST_DAYS}-day rest period after your last donation, so
          &quot;Available&quot; is disabled until{" "}
          {nextEligible ? formatDate(nextEligible) : "the rest period ends"}.
        </p>
      ) : null}
    </Card>
  );
}
