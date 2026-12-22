import type { DonationResponseStatus } from "@/lib/donor-dashboard-api";

export const RESPONSE_STATUS_LABELS: Record<DonationResponseStatus, string> = {
  interested: "Interested",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const RESPONSE_STATUS_CLASSES: Record<DonationResponseStatus, string> = {
  interested:
    "border-warning/30 bg-[color-mix(in_srgb,var(--color-warning)_12%,var(--color-surface))] text-warning",
  confirmed: "border-accent/30 bg-accent-soft text-accent-foreground",
  completed:
    "border-success/30 bg-[color-mix(in_srgb,var(--color-success)_12%,var(--color-surface))] text-success",
  cancelled: "border-border bg-secondary text-text-muted",
};

export const REQUEST_STATUS_LABELS: Record<string, string> = {
  pending: "Needs a donor",
  approved: "Approved",
  inprogress: "Donor found",
  done: "Completed",
  canceled: "Closed",
  rejected: "Rejected",
};

export const REQUEST_STATUS_CLASSES: Record<string, string> = {
  pending:
    "border-warning/30 bg-[color-mix(in_srgb,var(--color-warning)_12%,var(--color-surface))] text-warning",
  approved: "border-accent/30 bg-accent-soft text-accent-foreground",
  inprogress: "border-accent/30 bg-accent-soft text-accent-foreground",
  done: "border-success/30 bg-[color-mix(in_srgb,var(--color-success)_12%,var(--color-surface))] text-success",
  canceled: "border-border bg-secondary text-text-muted",
  rejected: "border-border bg-secondary text-text-muted",
};

export function formatDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

export function formatNeededBy(date: string, time: string): string {
  const parsed = new Date(`${date}T${time}`);
  if (Number.isNaN(parsed.getTime())) return `${date} · ${time}`;

  const formatted = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(parsed);

  return `${formatted} · ${time}`;
}
