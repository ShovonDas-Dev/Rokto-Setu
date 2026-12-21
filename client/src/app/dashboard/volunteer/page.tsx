"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { IconType } from "react-icons";
import { toast } from "sonner";
import {
  LuArrowRight,
  LuCalendarDays,
  LuCheck,
  LuCircleAlert,
  LuClock3,
  LuDroplet,
  LuHeartHandshake,
  LuLoaderCircle,
  LuMapPin,
  LuPhoneCall,
  LuShieldCheck,
  LuUsersRound,
  LuX,
} from "react-icons/lu";
import { Button } from "@/components/ui/Button";
import { ApiRequestError, apiRequest } from "@/lib/api-client";
import type { DonationRequest } from "@/types/donation-request";

type ActionName = "approve" | "reject";

const ALL_REQUESTS_HREF = "/dashboard/volunteer/all-blood-donation-request";

const INFO_CARDS: { title: string; description: string; icon: IconType }[] = [
  {
    title: "Community first",
    description:
      "Make space for the patient and their family in every conversation.",
    icon: LuUsersRound,
  },
  {
    title: "Local coordination",
    description:
      "Help potential donors confirm the location and timing directly.",
    icon: LuMapPin,
  },
  {
    title: "Safety matters",
    description:
      "Never ask for payment or sensitive personal information to arrange a donation.",
    icon: LuShieldCheck,
  },
];

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiRequestError ? error.message : fallback;
}

function formatNeedDate(date: string): string {
  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

export default function VolunteerDashboardPage() {
  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [updatingAction, setUpdatingAction] = useState<ActionName | null>(null);

  const fetchRequests = useCallback(
    () => apiRequest<{ requests: DonationRequest[] }>("/api/donation-requests"),
    [],
  );

  useEffect(() => {
    let active = true;

    fetchRequests()
      .then((result) => {
        if (!active) return;
        setRequests(result.requests);
        setLoadError("");
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = getErrorMessage(
          error,
          "Could not load donation requests. Please try again.",
        );
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchRequests]);

  function handleRetry() {
    setIsLoading(true);
    setLoadError("");

    fetchRequests()
      .then((result) => {
        setRequests(result.requests);
        setLoadError("");
      })
      .catch((error: unknown) => {
        const message = getErrorMessage(
          error,
          "Could not load donation requests. Please try again.",
        );
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => setIsLoading(false));
  }

  async function handleUpdateStatus(requestId: string, action: ActionName) {
    setUpdatingId(requestId);
    setUpdatingAction(action);

    try {
      const result = await apiRequest<{ request: DonationRequest }>(
        `/api/donation-requests/${requestId}/${action}`,
        { method: "PATCH" },
      );

      setRequests((current) =>
        current.map((request) =>
          request.id === result.request.id ? result.request : request,
        ),
      );
      toast.success(
        action === "approve" ? "Request approved." : "Request rejected.",
      );
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          action === "approve"
            ? "Could not approve the request."
            : "Could not reject the request.",
        ),
      );
    } finally {
      setUpdatingId(null);
      setUpdatingAction(null);
    }
  }

  const pendingRequests = useMemo(
    () => requests.filter((request) => request.status === "pending"),
    [requests],
  );

  return (
    <section className="mx-auto w-full max-w-[1100px] space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="auth-eyebrow">Local connection, lasting impact</p>
          <h1 className="font-display text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight">
            Volunteer workspace
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
            Help your community make safe, informed connections between donors
            and patients.
          </p>
        </div>
        <Link
          className="inline-flex min-h-9 shrink-0 items-center justify-center gap-2 rounded-button bg-primary px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
          href={ALL_REQUESTS_HREF}
        >
          All requests
          <LuArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </header>

      <div className="flex flex-col gap-5 rounded-card bg-primary p-6 text-primary-foreground shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] opacity-80">
            Volunteer note
          </p>
          <h2 className="mt-3 font-display text-2xl font-bold sm:text-3xl">
            Coordinate with care. Always.
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed opacity-90 sm:text-base">
            Confirm hospital details, share accurate request information and
            encourage donors to follow the medical team&apos;s guidance.
          </p>
        </div>
        <LuHeartHandshake
          aria-hidden="true"
          className="size-14 shrink-0 opacity-80 sm:size-16"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {INFO_CARDS.map(({ title, description, icon: Icon }) => (
          <article
            className="rounded-card border border-border bg-surface p-5 shadow-card"
            key={title}
          >
            <Icon aria-hidden="true" className="size-7 text-primary-text" />
            <strong className="mt-4 block text-base text-text-primary">
              {title}
            </strong>
            <p className="mt-2 text-sm leading-relaxed text-text-muted">
              {description}
            </p>
          </article>
        ))}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="auth-eyebrow">Waiting for a connection</p>
          <h2 className="font-display text-2xl font-bold">Open requests</h2>
        </div>
        <span className="text-sm font-medium text-text-muted">
          {isLoading || loadError ? "Loading..." : `${pendingRequests.length} pending`}
        </span>
      </div>

      {loadError ? (
        <div
          className="rounded-card border border-border bg-surface px-6 py-12 text-center shadow-card"
          role="alert"
        >
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-primary-soft text-error">
            <LuCircleAlert aria-hidden="true" className="size-6" />
          </span>
          <h3 className="mt-4 text-lg font-bold text-text-primary">
            Could not load donation requests
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-text-muted">
            {loadError}
          </p>
          <Button className="mt-5" onClick={handleRetry} variant="outline">
            Try again
          </Button>
        </div>
      ) : isLoading ? (
        <div className="rounded-card border border-border bg-surface px-6 py-12 text-center text-sm text-text-muted shadow-card">
          <LuLoaderCircle
            aria-hidden="true"
            className="mx-auto size-6 animate-spin text-primary-text"
          />
          <p className="mt-3">Loading pending donation requests...</p>
        </div>
      ) : pendingRequests.length === 0 ? (
        <div className="rounded-card border border-border bg-surface px-6 py-12 text-center shadow-card">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-primary-soft text-primary-text">
            <LuDroplet aria-hidden="true" className="size-6" />
          </span>
          <h3 className="mt-4 text-lg font-bold text-text-primary">
            No pending requests
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-text-muted">
            New pending donation requests will appear here for review.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {pendingRequests.map((request) => {
            const isUpdating = updatingId === request.id;
            const isApproving = isUpdating && updatingAction === "approve";
            const isRejecting = isUpdating && updatingAction === "reject";

            return (
              <article
                className="rounded-card border border-border bg-surface p-5 shadow-card"
                key={request.id}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-soft px-3 py-1 text-sm font-bold text-primary-text">
                    <span
                      aria-hidden="true"
                      className="size-2 rounded-full bg-primary-text"
                    />
                    {request.bloodGroup}
                  </span>
                  <span className="inline-flex whitespace-nowrap rounded-full border border-warning/30 bg-[color-mix(in_srgb,var(--color-warning)_12%,var(--color-surface))] px-2.5 py-1 text-[11px] font-bold text-warning">
                    Needs a donor
                  </span>
                </div>

                <h3 className="mt-4 font-display text-lg font-bold text-text-primary">
                  {request.recipientName}
                </h3>
                <p className="mt-1 text-sm font-medium text-text-muted">
                  {request.hospitalName}
                </p>

                <div className="mt-4 space-y-2 text-sm text-text-muted">
                  <span className="flex items-center gap-2">
                    <LuMapPin aria-hidden="true" className="size-4 shrink-0" />
                    {request.upazila}, {request.district}
                  </span>
                  <span className="flex items-center gap-2">
                    <LuCalendarDays
                      aria-hidden="true"
                      className="size-4 shrink-0"
                    />
                    {formatNeedDate(request.donationDate)}
                  </span>
                  <span className="flex items-center gap-2">
                    <LuClock3 aria-hidden="true" className="size-4 shrink-0" />
                    {request.donationTime}
                  </span>
                  <span className="flex items-center gap-2">
                    <LuPhoneCall aria-hidden="true" className="size-4 shrink-0" />
                    Coordinate directly with the patient
                  </span>
                </div>

                <Link
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-primary-text hover:underline"
                  href={`/donation-requests/${request.id}`}
                >
                  View request
                  <LuArrowRight aria-hidden="true" className="size-4" />
                </Link>

                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4">
                  <Button
                    aria-label={`Approve request from ${request.recipientName}`}
                    className="w-full"
                    disabled={isUpdating}
                    onClick={() => void handleUpdateStatus(request.id, "approve")}
                    size="sm"
                    variant="outline"
                  >
                    {isApproving ? (
                      <LuLoaderCircle
                        aria-hidden="true"
                        className="size-4 animate-spin"
                      />
                    ) : (
                      <LuCheck aria-hidden="true" className="size-4" />
                    )}
                    {isApproving ? "Approving..." : "Approve"}
                  </Button>
                  <Button
                    aria-label={`Reject request from ${request.recipientName}`}
                    className="w-full"
                    disabled={isUpdating}
                    onClick={() => void handleUpdateStatus(request.id, "reject")}
                    size="sm"
                    variant="destructive"
                  >
                    {isRejecting ? (
                      <LuLoaderCircle
                        aria-hidden="true"
                        className="size-4 animate-spin"
                      />
                    ) : (
                      <LuX aria-hidden="true" className="size-4" />
                    )}
                    {isRejecting ? "Rejecting..." : "Reject"}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
