"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  LuCheck,
  LuCircleAlert,
  LuDroplet,
  LuEye,
  LuLoaderCircle,
  LuSearch,
  LuSearchX,
  LuX,
} from "react-icons/lu";
import { Button } from "@/components/ui/Button";
import { ApiRequestError, apiRequest } from "@/lib/api-client";
import type {
  DonationRequest,
  DonationRequestStatus,
} from "@/types/donation-request";

type StatusFilter = "all" | DonationRequestStatus;
type ActionName = "approve" | "reject";

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "inprogress", label: "In progress" },
  { value: "done", label: "Done" },
  { value: "canceled", label: "Canceled" },
];

const STATUS_LABELS: Record<DonationRequestStatus, string> = {
  pending: "Pending",
  inprogress: "In progress",
  done: "Done",
  canceled: "Canceled",
  approved: "Approved",
  rejected: "Rejected",
};

const STATUS_CLASSES: Record<DonationRequestStatus, string> = {
  pending:
    "border-warning/30 bg-[color-mix(in_srgb,var(--color-warning)_12%,var(--color-surface))] text-warning",
  inprogress: "border-accent/30 bg-accent-soft text-accent-foreground",
  done: "border-success/30 bg-[color-mix(in_srgb,var(--color-success)_12%,var(--color-surface))] text-success",
  canceled: "border-border bg-secondary text-text-muted",
  approved:
    "border-success/30 bg-[color-mix(in_srgb,var(--color-success)_12%,var(--color-surface))] text-success",
  rejected: "border-error/30 bg-primary-soft text-error",
};

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiRequestError ? error.message : fallback;
}

function formatNeededBy(date: string, time: string): string {
  const parsed = new Date(`${date}T${time}`);
  if (Number.isNaN(parsed.getTime())) return `${date} · ${time}`;

  const formattedDate = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(parsed);

  return `${formattedDate} · ${time}`;
}

export default function VolunteerAllBloodDonationRequestPage() {
  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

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

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase();

    return requests.filter((request) => {
      const matchesStatus =
        statusFilter === "all" || request.status === statusFilter;
      const matchesSearch =
        query === "" ||
        [request.recipientName, request.hospitalName, request.id].some((value) =>
          value.toLowerCase().includes(query),
        );

      return matchesStatus && matchesSearch;
    });
  }, [requests, search, statusFilter]);

  const hasActiveFilters = search.trim() !== "" || statusFilter !== "all";

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
  }

  async function updateStatus(request: DonationRequest, action: ActionName) {
    setUpdatingId(request.id);

    try {
      const result = await apiRequest<{ request: DonationRequest }>(
        `/api/donation-requests/${request.id}/${action}`,
        { method: "PATCH" },
      );

      setRequests((current) =>
        current.map((item) => (item.id === result.request.id ? result.request : item)),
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
    }
  }

  return (
    <section className="mx-auto w-full max-w-[1100px]">
      <header className="mb-6">
        <p className="auth-eyebrow">Local coordination</p>
        <h1 className="font-display text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight">
          All Blood Requests
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
          Review request details, keep statuses up to date and help donors find the
          right next step.
        </p>
      </header>

      <div className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="flex w-full items-center gap-2 rounded-control border border-border bg-canvas px-3 py-2 text-text-muted sm:w-[300px]">
              <LuSearch aria-hidden="true" className="size-4 shrink-0" />
              <input
                aria-label="Search requests"
                className="w-full bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search recipient, hospital or ID"
                type="search"
                value={search}
              />
            </label>

            <label>
              <span className="sr-only">Filter by status</span>
              <select
                className="w-full rounded-control border border-border bg-canvas px-3 py-2 text-sm text-text-primary sm:w-auto"
                onChange={(event) =>
                  setStatusFilter(event.target.value as StatusFilter)
                }
                value={statusFilter}
              >
                {STATUS_FILTERS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <span className="text-sm text-text-muted">
            {filteredRequests.length} records
          </span>
        </div>

        {loadError ? (
          <div className="px-6 py-16 text-center" role="alert">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-primary-soft text-error">
              <LuCircleAlert aria-hidden="true" className="size-6" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-text-primary">
              Could not load donation requests
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-text-muted">
              {loadError}
            </p>
            <Button
              className="mt-5"
              onClick={handleRetry}
              variant="outline"
            >
              Try again
            </Button>
          </div>
        ) : isLoading ? (
          <div className="px-6 py-16 text-center text-sm text-text-muted">
            <LuLoaderCircle
              aria-hidden="true"
              className="mx-auto size-6 animate-spin text-primary-text"
            />
            <p className="mt-3">Loading donation requests...</p>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-primary-soft text-primary-text">
              {hasActiveFilters ? (
                <LuSearchX aria-hidden="true" className="size-6" />
              ) : (
                <LuDroplet aria-hidden="true" className="size-6" />
              )}
            </span>
            <h2 className="mt-4 text-lg font-bold text-text-primary">
              {hasActiveFilters
                ? "No requests match your filters"
                : "No donation requests yet"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-text-muted">
              {hasActiveFilters
                ? "Try a different search or clear the filters to see more requests."
                : "When donors post a blood donation request, it will show up here."}
            </p>
            {hasActiveFilters && (
              <Button className="mt-5" onClick={clearFilters} variant="outline">
                <LuX aria-hidden="true" className="size-4" />
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-border bg-surface-muted/60">
                  <th
                    className="whitespace-nowrap px-5 py-3 text-[11px] font-extrabold uppercase tracking-[0.1em] text-text-muted"
                    scope="col"
                  >
                    Recipient
                  </th>
                  <th
                    className="whitespace-nowrap px-5 py-3 text-[11px] font-extrabold uppercase tracking-[0.1em] text-text-muted"
                    scope="col"
                  >
                    Blood group
                  </th>
                  <th
                    className="whitespace-nowrap px-5 py-3 text-[11px] font-extrabold uppercase tracking-[0.1em] text-text-muted"
                    scope="col"
                  >
                    Hospital / area
                  </th>
                  <th
                    className="whitespace-nowrap px-5 py-3 text-[11px] font-extrabold uppercase tracking-[0.1em] text-text-muted"
                    scope="col"
                  >
                    Need date
                  </th>
                  <th
                    className="whitespace-nowrap px-5 py-3 text-[11px] font-extrabold uppercase tracking-[0.1em] text-text-muted"
                    scope="col"
                  >
                    Status
                  </th>
                  <th
                    className="whitespace-nowrap px-5 py-3 text-[11px] font-extrabold uppercase tracking-[0.1em] text-text-muted"
                    scope="col"
                  >
                    Manage
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.map((request) => {
                  const isUpdating = updatingId === request.id;
                  const isReviewed =
                    request.status === "approved" || request.status === "rejected";

                  return (
                    <tr className="border-b border-border last:border-0" key={request.id}>
                      <td className="px-5 py-4 align-middle">
                        <Link
                          className="font-semibold text-text-primary hover:text-primary-text hover:underline"
                          href={`/donation-requests/${request.id}`}
                        >
                          {request.recipientName}
                        </Link>
                        <small className="mt-1 block font-mono text-[11px] text-text-muted">
                          {request.id}
                        </small>
                      </td>
                      <td className="px-5 py-4 align-middle">
                        <span className="inline-flex rounded-control border border-border bg-surface-muted px-2.5 py-1 font-bold text-text-primary">
                          {request.bloodGroup}
                        </span>
                      </td>
                      <td className="px-5 py-4 align-middle">
                        <span className="font-medium text-text-primary">
                          {request.hospitalName}
                        </span>
                        <small className="mt-1 block text-[11px] text-text-muted">
                          {request.upazila}, {request.district}
                        </small>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 align-middle text-text-primary">
                        {formatNeededBy(request.donationDate, request.donationTime)}
                      </td>
                      <td className="px-5 py-4 align-middle">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-bold ${STATUS_CLASSES[request.status]}`}
                        >
                          {STATUS_LABELS[request.status]}
                        </span>
                      </td>
                      <td className="px-5 py-4 align-middle">
                        <div className="flex items-center gap-2">
                          <Link
                            aria-label={`View request ${request.id}`}
                            className="inline-flex min-h-9 items-center gap-2 rounded-button border border-border bg-surface px-3 text-xs font-bold text-text-primary transition-colors hover:bg-secondary"
                            href={`/donation-requests/${request.id}`}
                            title="View request"
                          >
                            <LuEye aria-hidden="true" className="size-4" />
                            View
                          </Link>
                          {isReviewed ? (
                            <span
                              className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-bold ${STATUS_CLASSES[request.status]}`}
                            >
                              {STATUS_LABELS[request.status]}
                            </span>
                          ) : (
                            <>
                              <Button
                                aria-label={`Approve request ${request.id}`}
                                disabled={isUpdating}
                                onClick={() => void updateStatus(request, "approve")}
                                size="sm"
                                title="Approve request"
                                variant="outline"
                              >
                                {isUpdating ? (
                                  <LuLoaderCircle
                                    aria-hidden="true"
                                    className="size-4 animate-spin"
                                  />
                                ) : (
                                  <LuCheck aria-hidden="true" className="size-4" />
                                )}
                                Approve
                              </Button>
                              <Button
                                aria-label={`Reject request ${request.id}`}
                                disabled={isUpdating}
                                onClick={() => void updateStatus(request, "reject")}
                                size="sm"
                                title="Reject request"
                                variant="outline"
                              >
                                {isUpdating ? (
                                  <LuLoaderCircle
                                    aria-hidden="true"
                                    className="size-4 animate-spin"
                                  />
                                ) : (
                                  <LuX aria-hidden="true" className="size-4" />
                                )}
                                Reject
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
