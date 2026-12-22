"use client";

import type { IconType } from "react-icons";
import { LuCircleAlert, LuLoaderCircle } from "react-icons/lu";
import { Button } from "@/components/ui/Button";

// Loading state for one dashboard section.
export function SectionLoading({ label }: { label: string }) {
  return (
    <div
      className="grid place-items-center gap-3 px-2 py-10 text-center"
      role="status"
    >
      <LuLoaderCircle
        aria-hidden="true"
        className="size-6 animate-spin text-primary-text"
      />
      <p className="text-sm text-text-muted">{label}</p>
    </div>
  );
}

// Error state for one dashboard section.
export function SectionError({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      className="grid place-items-center gap-3 px-2 py-10 text-center"
      role="alert"
    >
      <span className="grid size-12 place-items-center rounded-full bg-primary-soft text-error">
        <LuCircleAlert aria-hidden="true" className="size-5" />
      </span>
      <p className="max-w-sm text-sm text-text-muted">{message}</p>
      {onRetry ? (
        <Button onClick={onRetry} size="sm" variant="outline">
          Try again
        </Button>
      ) : null}
    </div>
  );
}

// Empty state for one dashboard section.
export function SectionEmpty({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: IconType;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="grid place-items-center gap-2 px-2 py-10 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-primary-soft text-primary-text">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <h3 className="text-base font-bold text-text-primary">{title}</h3>
      <p className="max-w-sm text-sm text-text-muted">{description}</p>
      {action}
    </div>
  );
}

// Heading shown at the top of every section card.
export function SectionHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-lg font-extrabold text-text-primary sm:text-xl">
          {title}
        </h2>
        {subtitle ? (
          <p className="mt-1 text-sm text-text-muted">{subtitle}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
