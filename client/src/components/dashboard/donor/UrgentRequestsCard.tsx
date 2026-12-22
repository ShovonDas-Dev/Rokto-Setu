"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { LuCalendarDays, LuDroplet, LuMapPin, LuSiren } from "react-icons/lu";
import { Card } from "@/components/ui/Card";
import { getUrgentRequests } from "@/lib/donor-dashboard-api";
import { ApiRequestError } from "@/lib/api-client";
import type { DonationRequest } from "@/types/donation-request";
import {
  SectionEmpty,
  SectionError,
  SectionHeading,
  SectionLoading,
} from "./CardStates";

const MAX_ROWS = 4;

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

type UrgentRequestsCardProps = {
  bloodGroup: string | null | undefined;
};

// Open requests that match the donor's blood group with future dates.
export function UrgentRequestsCard({ bloodGroup }: UrgentRequestsCardProps) {
  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const reduceMotion = useReducedMotion();

  const fetchRequests = useCallback(
    () => getUrgentRequests(bloodGroup),
    [bloodGroup],
  );

  useEffect(() => {
    let active = true;

    fetchRequests()
      .then((result) => {
        if (!active) return;
        setRequests(result.slice(0, MAX_ROWS));
        setLoadError("");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoadError(
          getErrorMessage(error, "Could not load urgent requests right now."),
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
        setRequests(result.slice(0, MAX_ROWS));
        setLoadError("");
      })
      .catch((error: unknown) =>
        setLoadError(
          getErrorMessage(error, "Could not load urgent requests right now."),
        ),
      )
      .finally(() => setIsLoading(false));
  }

  return (
    <Card className="p-5 sm:p-6">
      <SectionHeading
        subtitle={
          bloodGroup
            ? `Future requests compatible with ${bloodGroup}`
            : "Add your blood group to see matching requests"
        }
        title="Urgent requests for you"
      />

      <div className="mt-4">
        {isLoading ? (
          <SectionLoading label="Loading urgent requests..." />
        ) : loadError ? (
          <SectionError message={loadError} onRetry={handleRetry} />
        ) : requests.length === 0 ? (
          <SectionEmpty
            description="No upcoming requests match your blood group right now. Check back soon."
            icon={LuSiren}
            title="No urgent requests"
          />
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {requests.map((request, index) => (
              <motion.li
                animate={{ opacity: 1, y: 0 }}
                className="rounded-control border border-border bg-secondary p-4"
                initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
                key={request.id}
                transition={{
                  duration: reduceMotion ? 0 : 0.22,
                  delay: reduceMotion ? 0 : index * 0.05,
                  ease: "easeOut",
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary-soft px-2.5 py-1 text-sm font-bold text-primary-text">
                    <LuDroplet aria-hidden="true" className="size-3.5" />
                    {request.bloodGroup}
                  </span>
                  <Link
                    className="text-xs font-bold text-primary-text hover:underline"
                    href={`/donation-requests/${request.id}`}
                  >
                    View
                  </Link>
                </div>
                <p className="mt-2 truncate text-sm font-semibold text-text-primary">
                  {request.hospitalName}
                </p>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <LuMapPin aria-hidden="true" className="size-3.5" />
                    {request.upazila}, {request.district}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <LuCalendarDays aria-hidden="true" className="size-3.5" />
                    {formatNeedDate(request.donationDate)}
                  </span>
                </div>
              </motion.li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
