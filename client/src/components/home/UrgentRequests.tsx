"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  LuArrowRight,
  LuCalendarDays,
  LuClock3,
  LuDroplet,
  LuHospital,
  LuMapPin,
} from "react-icons/lu";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { ApiRequestError, apiRequest } from "@/lib/api-client";
import type { DonationRequest } from "@/types/donation-request";

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiRequestError ? error.message : fallback;
}

function formatDate(date: string): string {
  const parsed = new Date(`${date}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

function formatTime(time: string): string {
  const parsed = new Date(`1970-01-01T${time}`);
  if (Number.isNaN(parsed.getTime())) return time;

  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

export function UrgentRequests() {
  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const fetchRequests = useCallback(
    () => apiRequest<{ requests: DonationRequest[] }>("/api/donation-requests/open"),
    [],
  );

  useEffect(() => {
    let active = true;

    fetchRequests()
      .then((result) => {
        if (!active) return;
        setRequests(result.requests.slice(0, 4));
        setLoadError("");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoadError(
          getErrorMessage(
            error,
            "Could not load urgent requests right now.",
          ),
        );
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
        setRequests(result.requests.slice(0, 4));
        setLoadError("");
      })
      .catch((error: unknown) => {
        setLoadError(
          getErrorMessage(
            error,
            "Could not load urgent requests right now.",
          ),
        );
      })
      .finally(() => setIsLoading(false));
  }

  return (
    <section className="bg-surface-muted/40" id="urgent-requests">
      <Container className="py-[90px] max-[780px]:py-[68px] max-[560px]:px-4 max-[560px]:py-[55px]" size="content">
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-[620px]">
            <p className="m-0 mb-[10px] text-[11px] font-extrabold uppercase leading-[1.4] tracking-[0.14em] text-primary-text">
              A chance to help, today
            </p>
            <h2 className="m-0 text-[clamp(1.875rem,3.5vw,2.75rem)]">
              Urgent requests near you
            </h2>
            <p className="m-0 mt-3 text-[14px] leading-[1.75] text-text-muted">
              These people are waiting for a donor. If you are eligible, your
              response can make a real difference.
            </p>
          </div>

          <Link
            className="inline-flex items-center gap-2 self-start text-sm font-bold text-primary-text transition-colors hover:text-primary-hover sm:self-auto"
            href="/donation-requests"
          >
            View all requests
            <LuArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>

        {loadError ? (
          <div
            className="rounded-card border border-border bg-surface px-6 py-12 text-center shadow-card"
            role="alert"
          >
            <p className="m-0 text-sm font-medium text-error">{loadError}</p>
            <Button className="mt-4" onClick={handleRetry} variant="outline">
              Try again
            </Button>
          </div>
        ) : isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                aria-hidden="true"
                className="h-[280px] animate-pulse rounded-card border border-border bg-surface"
                key={index}
              />
            ))}
          </div>
        ) : requests.length === 0 ? (
          <div className="rounded-card border border-border bg-surface px-6 py-12 text-center shadow-card">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-primary-soft text-primary-text">
              <LuDroplet aria-hidden="true" className="size-6" />
            </span>
            <h3 className="mt-4 text-lg font-bold text-text-primary">
              No open requests right now
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-text-muted">
              When approved donation requests are available, they will appear here.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {requests.map((request) => (
              <Card className="flex h-full flex-col p-5" key={request.id}>
                <div className="flex items-start justify-between gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-soft px-3 py-1 text-sm font-bold text-primary-text">
                    <span
                      aria-hidden="true"
                      className="size-2 rounded-full bg-primary-text"
                    />
                    {request.bloodGroup}
                  </span>
                  <span className="inline-flex rounded-full border border-warning/30 bg-[color-mix(in_srgb,var(--color-warning)_12%,var(--color-surface))] px-2.5 py-1 text-[11px] font-bold text-warning">
                    Urgent
                  </span>
                </div>

                <h3 className="mt-4 text-lg font-bold text-text-primary">
                  {request.recipientName}
                </h3>

                <div className="mt-3 space-y-2 text-sm text-text-muted">
                  <p className="m-0 flex items-start gap-2">
                    <LuHospital
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-primary-text"
                    />
                    <span>{request.hospitalName}</span>
                  </p>
                  <p className="m-0 flex items-start gap-2">
                    <LuMapPin
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-primary-text"
                    />
                    <span>
                      {request.upazila}, {request.district}
                    </span>
                  </p>
                  <p className="m-0 flex items-start gap-2">
                    <LuCalendarDays
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-primary-text"
                    />
                    <span>{formatDate(request.donationDate)}</span>
                  </p>
                  <p className="m-0 flex items-start gap-2">
                    <LuClock3
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-primary-text"
                    />
                    <span>{formatTime(request.donationTime)}</span>
                  </p>
                </div>

                <Link
                  className="mt-5 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-button border border-primary/35 bg-primary-soft px-4 text-sm font-bold text-primary-text transition-colors hover:bg-primary/15"
                  href={`/donation-requests/${request.id}`}
                >
                  View request
                  <LuArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </Card>
            ))}
          </div>
        )}
      </Container>
    </section>
  );
}
