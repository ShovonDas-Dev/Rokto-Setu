"use client";

import Link from "next/link";
import { LuArrowRight, LuCalendarDays, LuDroplet, LuList, LuMapPin } from "react-icons/lu";
import { Card } from "@/components/ui/Card";
import {
  SectionEmpty,
  SectionError,
  SectionHeading,
  SectionLoading,
} from "./CardStates";
import type { DonationRequest } from "@/types/donation-request";

const MAX_ROWS = 2;

const STATUS_LABELS: Record<string, string> = {
  pending: "Needs a donor",
  approved: "Approved",
  inprogress: "Donor found",
};

const STATUS_CLASSES: Record<string, string> = {
  pending:
    "border-warning/30 bg-[color-mix(in_srgb,var(--color-warning)_12%,var(--color-surface))] text-warning",
  approved: "border-accent/30 bg-accent-soft text-accent-foreground",
  inprogress: "border-accent/30 bg-accent-soft text-accent-foreground",
};

function formatNeededBy(date: string, time: string): string {
  const parsed = new Date(`${date}T${time}`);
  if (Number.isNaN(parsed.getTime())) return `${date} · ${time}`;

  const formatted = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(parsed);

  return `${formatted} · ${time}`;
}

type OpenRequestsCardProps = {
  requests: DonationRequest[];
  isLoading: boolean;
  error: string;
  onRetry: () => void;
};

// The donor's most recent open requests (1 to 2 rows).
export function OpenRequestsCard({
  requests,
  isLoading,
  error,
  onRetry,
}: OpenRequestsCardProps) {
  const rows = requests.slice(0, MAX_ROWS);

  return (
    <Card className="p-5 sm:p-6">
      <SectionHeading
        action={
          <Link
            className="inline-flex items-center gap-1.5 text-sm font-bold text-primary-text hover:underline"
            href="/dashboard/donor/my-donation-requests"
          >
            View all requests
            <LuArrowRight aria-hidden="true" className="size-4" />
          </Link>
        }
        subtitle="Blood group, place, needed date and status"
        title="My open requests"
      />

      <div className="mt-4">
        {isLoading ? (
          <SectionLoading label="Loading your open requests..." />
        ) : error ? (
          <SectionError message={error} onRetry={onRetry} />
        ) : rows.length === 0 ? (
          <SectionEmpty
            description="Requests you create for a patient will show up here until a donor is found."
            icon={LuList}
            title="No open requests"
            action={
              <Link
                className="mt-2 inline-flex min-h-9 items-center justify-center gap-2 rounded-button bg-primary px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
                href="/dashboard/donor/create-donation-request"
              >
                Create a request
              </Link>
            }
          />
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((request) => (
              <li
                className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                key={request.id}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary-soft px-2.5 py-1 text-sm font-bold text-primary-text">
                      <LuDroplet aria-hidden="true" className="size-3.5" />
                      {request.bloodGroup}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                        STATUS_CLASSES[request.status] ??
                        "border-border bg-secondary text-text-muted"
                      }`}
                    >
                      {STATUS_LABELS[request.status] ?? request.status}
                    </span>
                  </div>
                  <p className="mt-2 truncate text-sm font-semibold text-text-primary">
                    {request.recipientName} · {request.hospitalName}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <LuMapPin aria-hidden="true" className="size-3.5" />
                      {request.upazila}, {request.district}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <LuCalendarDays aria-hidden="true" className="size-3.5" />
                      {formatNeededBy(request.donationDate, request.donationTime)}
                    </span>
                  </div>
                </div>

                <Link
                  aria-label={`View request for ${request.recipientName}`}
                  className="inline-flex min-h-9 shrink-0 items-center justify-center gap-2 rounded-button border border-border bg-surface px-4 text-xs font-bold text-text-primary transition-colors hover:bg-secondary"
                  href={`/donation-requests/${request.id}`}
                >
                  View
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
