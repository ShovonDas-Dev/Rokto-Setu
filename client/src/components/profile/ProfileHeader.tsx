"use client";

import { FiCalendar, FiMail } from "react-icons/fi";
import { Card } from "@/components/ui/Card";

export type ProfileHeaderProps = {
  name: string;
  email: string;
  image?: string | null;
  bloodGroup?: string | null;
  status?: string | null;
  role?: string | null;
  memberSince?: string | null;
};

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfileHeader({
  name,
  email,
  image,
  bloodGroup,
  status,
  role,
  memberSince,
}: ProfileHeaderProps) {
  const displayName = name?.trim() || "RoktoSetu member";
  const statusLabel = status?.trim() || (role?.trim() ? "Active" : "Unknown");
  const roleLabel = role?.trim() || "Donor";

  return (
    <Card className="overflow-hidden !p-0">
      <div className="h-20 bg-[linear-gradient(120deg,var(--color-primary),var(--color-primary-hover))] sm:h-24" />
      <div className="grid gap-4 px-5 pb-6 sm:grid-cols-[auto_1fr] sm:items-end sm:px-7">
        <div className="relative -mt-10 size-20 flex-none overflow-hidden rounded-full border-4 border-surface bg-primary-soft shadow-card sm:size-24">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              alt={`${displayName}'s profile photo`}
              className="size-full object-cover"
              src={image}
            />
          ) : (
            <span
              aria-hidden="true"
              className="grid size-full place-items-center text-lg font-extrabold text-primary-text sm:text-xl"
            >
              {getInitials(displayName)}
            </span>
          )}
        </div>

        <div className="grid gap-3 sm:pb-1">
          <div className="grid gap-1 sm:grid-cols-[1fr_auto] sm:items-start">
            <div className="grid gap-1">
              <h1 className="text-2xl font-extrabold tracking-[-0.04em] text-text-primary sm:text-3xl">
                {displayName}
              </h1>
              <p className="flex items-center gap-1.5 text-sm text-text-muted">
                <FiMail aria-hidden="true" className="size-4 flex-none" />
                <span className="truncate">{email || "No email on file"}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              <span className="inline-flex min-h-10 items-center rounded-full bg-primary px-4 text-lg font-extrabold text-primary-foreground shadow-[0_8px_18px_rgb(179_18_45_/_19%)]">
                {bloodGroup?.trim() || "?"}
              </span>
              <span className="inline-flex min-h-8 items-center rounded-full border border-success/30 bg-[color-mix(in_srgb,var(--color-success)_10%,var(--color-surface))] px-3 text-xs font-bold text-success">
                {statusLabel}
              </span>
              <span className="inline-flex min-h-8 items-center rounded-full bg-secondary px-3 text-xs font-bold text-text-primary">
                {roleLabel}
              </span>
            </div>
          </div>

          {memberSince && (
            <p className="flex items-center gap-1.5 text-xs text-text-muted">
              <FiCalendar aria-hidden="true" className="size-4 flex-none" />
              Member since {memberSince}
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
