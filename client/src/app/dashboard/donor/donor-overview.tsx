"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { LuCirclePlus } from "react-icons/lu";
import { ApiRequestError } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import {
  getMyRequests,
  getMyResponses,
  isCountableOpenRequest,
  type DonorAvailability,
} from "@/lib/donor-dashboard-api";
import type { DonationRequest } from "@/types/donation-request";
import { AvailabilityCard } from "@/components/dashboard/donor/AvailabilityCard";
import { DonationsCard } from "@/components/dashboard/donor/DonationsCard";
import { OpenRequestsCard } from "@/components/dashboard/donor/OpenRequestsCard";
import { ProfileReminderCard } from "@/components/dashboard/donor/ProfileReminderCard";
import { StatCards } from "@/components/dashboard/donor/StatCards";
import { UrgentRequestsCard } from "@/components/dashboard/donor/UrgentRequestsCard";
import { SectionError } from "@/components/dashboard/donor/CardStates";

// Extra user fields stored by Better Auth on the server.
type SessionUserExtras = {
  bloodGroup?: string | null;
  district?: string | null;
  upazila?: string | null;
  donorAvailability?: string | null;
  donationCount?: number | null;
  lastDonationDate?: string | Date | null;
};

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiRequestError ? error.message : fallback;
}

function PageSkeleton() {
  return (
    <div className="grid gap-5" role="status">
      <div className="h-24 animate-pulse rounded-card bg-secondary" />
      <div className="grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div className="h-36 animate-pulse rounded-card bg-secondary" key={item} />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-card bg-secondary" />
        <div className="h-72 animate-pulse rounded-card bg-secondary" />
      </div>
    </div>
  );
}

export function DonorOverview() {
  const reduceMotion = useReducedMotion();
  const { data: session, isPending, refetch } = authClient.useSession();
  const user = session?.user;
  const extras = (user ?? {}) as SessionUserExtras;

  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestsError, setRequestsError] = useState("");

  // Completed-donation count for the stat card; null = not loaded yet
  // (falls back to the session's donationCount).
  const [completedCount, setCompletedCount] = useState<number | null>(null);
  const [responsesLoading, setResponsesLoading] = useState(true);

  const fetchRequests = useCallback(() => getMyRequests(), []);

  useEffect(() => {
    let active = true;

    fetchRequests()
      .then((result) => {
        if (!active) return;
        setRequests(result);
        setRequestsError("");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setRequestsError(
          getErrorMessage(error, "Could not load your donation requests."),
        );
      })
      .finally(() => {
        if (active) setRequestsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchRequests]);

  useEffect(() => {
    let active = true;

    getMyResponses()
      .then((responses) => {
        if (!active) return;
        setCompletedCount(
          responses.filter((response) => response.status === "completed")
            .length,
        );
      })
      .catch(() => {
        // Keep null so the session's donationCount is used instead.
        if (active) setCompletedCount(null);
      })
      .finally(() => {
        if (active) setResponsesLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function handleRetryRequests() {
    setRequestsLoading(true);
    setRequestsError("");
    fetchRequests()
      .then(setRequests)
      .catch((error: unknown) =>
        setRequestsError(
          getErrorMessage(error, "Could not load your donation requests."),
        ),
      )
      .finally(() => setRequestsLoading(false));
  }

  async function handleAvailabilitySaved() {
    try {
      await refetch({ query: { disableCookieCache: true } });
    } catch {
      // The save already succeeded; the next reload will pick it up.
    }
  }

  if (isPending) {
    return <PageSkeleton />;
  }

  if (!user) {
    return (
      <SectionError
        message="Your session could not be loaded. Refresh the page or sign in again."
        onRetry={() => void refetch()}
      />
    );
  }

  // Open AND not past its needed date (expired requests do not count).
  const openRequests = requests.filter(isCountableOpenRequest);
  const firstName = user.name?.trim().split(/\s+/)[0] || "donor";

  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="grid gap-5"
      initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
      transition={{ duration: reduceMotion ? 0 : 0.22, ease: "easeOut" }}
    >
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="auth-eyebrow">Welcome back</p>
          <h1 className="font-display text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight">
            Hi, {firstName}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
            Here is your donation activity, availability and the requests that
            match your blood group.
          </p>
        </div>
        <Link
          className="inline-flex min-h-9 shrink-0 items-center justify-center gap-2 rounded-button bg-primary px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
          href="/dashboard/donor/create-donation-request"
        >
          <LuCirclePlus aria-hidden="true" className="size-4" />
          Create request
        </Link>
      </header>

      <StatCards
        isLoading={requestsLoading || responsesLoading}
        openRequestCount={openRequests.length}
        sharedCount={requests.length}
        totalDonations={completedCount ?? extras.donationCount ?? 0}
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-5">
          <OpenRequestsCard
            error={requestsError}
            isLoading={requestsLoading}
            onRetry={handleRetryRequests}
            requests={openRequests}
          />
          <UrgentRequestsCard bloodGroup={extras.bloodGroup} />
          <ProfileReminderCard
            bloodGroup={extras.bloodGroup}
            district={extras.district}
            upazila={extras.upazila}
          />
        </div>

        <div className="grid content-start gap-5">
          <AvailabilityCard
            availability={
              (extras.donorAvailability as DonorAvailability) ?? "active"
            }
            lastDonationDate={extras.lastDonationDate}
            onSaved={() => void handleAvailabilitySaved()}
          />
          <DonationsCard totalDonations={extras.donationCount ?? 0} />
        </div>
      </div>
    </motion.div>
  );
}
