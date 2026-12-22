"use client";

import { useCallback, useEffect, useState } from "react";
import { LuHeart, LuMapPin, LuUser } from "react-icons/lu";
import { Card } from "@/components/ui/Card";
import { getMyDonations, type MyDonation } from "@/lib/donor-dashboard-api";
import { ApiRequestError } from "@/lib/api-client";
import {
  SectionEmpty,
  SectionError,
  SectionHeading,
  SectionLoading,
} from "./CardStates";

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiRequestError ? error.message : fallback;
}

function formatDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

type DonationsCardProps = {
  totalDonations: number;
};

// Total donation count plus the 2 most recent completed donations.
export function DonationsCard({ totalDonations }: DonationsCardProps) {
  const [donations, setDonations] = useState<MyDonation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const fetchDonations = useCallback(() => getMyDonations(2), []);

  useEffect(() => {
    let active = true;

    fetchDonations()
      .then((result) => {
        if (!active) return;
        setDonations(result);
        setLoadError("");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoadError(
          getErrorMessage(error, "Could not load your donations. Please try again."),
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchDonations]);

  function handleRetry() {
    setIsLoading(true);
    setLoadError("");
    fetchDonations()
      .then(setDonations)
      .catch((error: unknown) =>
        setLoadError(
          getErrorMessage(error, "Could not load your donations. Please try again."),
        ),
      )
      .finally(() => setIsLoading(false));
  }

  return (
    <Card className="p-5 sm:p-6">
      <SectionHeading
        subtitle="Every completed donation counts"
        title="My donations"
      />

      <div className="mt-4 flex items-center gap-4 rounded-control border border-border bg-secondary px-4 py-3">
        <span
          aria-hidden="true"
          className="grid size-11 place-items-center rounded-full border border-success/30 bg-[color-mix(in_srgb,var(--color-success)_12%,var(--color-surface))] text-success"
        >
          <LuHeart className="size-5" />
        </span>
        <div>
          <p className="font-display text-2xl font-extrabold leading-none text-text-primary">
            {totalDonations}
          </p>
          <p className="mt-1 text-xs text-text-muted">Total donations</p>
        </div>
      </div>

      <div className="mt-4">
        <h3 className="text-sm font-bold text-text-primary">
          Recent donations
        </h3>

        {isLoading ? (
          <SectionLoading label="Loading your recent donations..." />
        ) : loadError ? (
          <SectionError message={loadError} onRetry={handleRetry} />
        ) : donations.length === 0 ? (
          <SectionEmpty
            description="When you complete a donation through a request, it will appear here."
            icon={LuHeart}
            title="No donations yet"
          />
        ) : (
          <ul className="mt-1 divide-y divide-border">
            {donations.map(({ response, request }) => (
              <li className="py-3 first:pt-0 last:pb-0" key={response.id}>
                <p className="text-sm font-semibold text-text-primary">
                  {formatDate(response.updatedAt)}
                </p>
                {request ? (
                  <div className="mt-1 space-y-1 text-xs text-text-muted">
                    <span className="flex items-center gap-1.5">
                      <LuMapPin aria-hidden="true" className="size-3.5" />
                      {request.hospitalName} · {request.upazila},{" "}
                      {request.district}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <LuUser aria-hidden="true" className="size-3.5" />
                      Recipient: {request.recipientName}
                    </span>
                  </div>
                ) : (
                  <p className="mt-1 text-xs text-text-muted">
                    Place and recipient are not available.
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
