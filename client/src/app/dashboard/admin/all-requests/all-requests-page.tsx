"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  LuArrowUpRight,
  LuCheck,
  LuChevronDown,
  LuCircleAlert,
  LuDroplet,
  LuLoaderCircle,
  LuRefreshCw,
  LuSearch,
  LuSearchX,
  LuX,
} from "react-icons/lu";
import type { IconType } from "react-icons";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { ApiRequestError, apiRequest } from "@/lib/api-client";
import type {
  DonationRequest,
  DonationRequestStatus,
} from "@/types/donation-request";

type DisplayStatus = "pending" | "inprogress" | "done" | "canceled";
type StatusFilter = "all" | DisplayStatus;
type RequestAction = "approve" | "reject";

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "inprogress", label: "In progress" },
  { value: "done", label: "Done" },
  { value: "canceled", label: "Canceled" },
];

const STATUS_LABELS: Record<DisplayStatus, string> = {
  pending: "Needs a donor",
  inprogress: "Donor found",
  done: "Completed",
  canceled: "Closed",
};

const STATUS_CLASSES: Record<DisplayStatus, string> = {
  pending:
    "bg-[color-mix(in_srgb,var(--color-warning)_14%,var(--color-surface))] text-warning",
  inprogress: "bg-primary-soft text-primary-text",
  done: "bg-[color-mix(in_srgb,var(--color-success)_12%,var(--color-surface))] text-success",
  canceled: "bg-secondary text-text-muted",
};

const FILTER_SELECT_CLASSES =
  "min-h-[42px] w-full appearance-none rounded-control border border-input bg-surface px-3 pr-9 text-sm text-text-primary outline-none transition focus:border-primary focus:ring-3 focus:ring-primary/15";

function toDisplayStatus(status: DonationRequestStatus): DisplayStatus {
  if (status === "approved") return "inprogress";
  if (status === "rejected") return "canceled";
  return status;
}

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

function EmptyState({
  action,
  description,
  icon: Icon,
  title,
}: {
  action?: React.ReactNode;
  description: string;
  icon: IconType;
  title: string;
}) {
  return (
    <motion.div
      animate={{ y: 0 }}
      className="rounded-card border border-dashed border-border bg-surface px-6 py-14 text-center shadow-card"
      initial={false}
      role="status"
    >
      <span className="mx-auto grid size-14 place-items-center rounded-full bg-primary-soft text-primary-text">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <h2 className="mt-4 text-lg font-bold text-text-primary">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-text-muted">
        {description}
      </p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </motion.div>
  );
}

export function AllRequestsPage() {
  const reduceMotion = useReducedMotion();
  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [reloadKey, setReloadKey] = useState(0);
  const [pendingActions, setPendingActions] = useState<
    Record<string, RequestAction>
  >({});

  useEffect(() => {
    let active = true;

    async function loadRequests() {
      setIsLoading(true);
      setLoadError("");

      try {
        const result = await apiRequest<{ requests: DonationRequest[] }>(
          "/api/donation-requests",
          { cache: "no-store" },
        );
        if (!active) return;

        setRequests(Array.isArray(result.requests) ? result.requests : []);
      } catch (error) {
        if (!active) return;

        setLoadError(
          getErrorMessage(
            error,
            "Could not load donation requests. Please try again.",
          ),
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadRequests();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase();

    return requests.filter((request) => {
      const matchesStatus =
        statusFilter === "all" ||
        toDisplayStatus(request.status) === statusFilter;

      if (!matchesStatus) return false;
      if (!query) return true;

      return [request.recipientName, request.hospitalName, request.id].some(
        (value) => value.toLowerCase().includes(query),
      );
    });
  }, [requests, search, statusFilter]);

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
  }

  async function updateRequestStatus(
    request: DonationRequest,
    action: RequestAction,
  ) {
    if (pendingActions[request.id]) return;
    setPendingActions((current) => ({ ...current, [request.id]: action }));

    try {
      const result = await apiRequest<{ request: DonationRequest }>(
        `/api/donation-requests/${encodeURIComponent(request.id)}/${action}`,
        { method: "PATCH" },
      );

      setRequests((current) =>
        current.map((item) =>
          item.id === result.request.id ? result.request : item,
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
      setPendingActions((current) => {
        const next = { ...current };
        delete next[request.id];
        return next;
      });
    }
  }

  return (
    <motion.div
      animate={{ y: 0 }}
      className="grid gap-5 sm:gap-6"
      initial={reduceMotion ? false : { y: 10 }}
      transition={{ duration: reduceMotion ? 0 : 0.32, ease: "easeOut" }}
    >
      <header>
        <p className="auth-eyebrow">Local coordination</p>
        <h1 className="font-display text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight">
          All requests
        </h1>
        <p className="mt-2 max-w-[630px] text-sm leading-relaxed text-text-muted">
          Review request details, keep statuses up to date and help donors find
          the right next step.
        </p>
      </header>

      {isLoading ? (
        <motion.div
          animate={{ y: 0 }}
          aria-live="polite"
          className="grid gap-4"
          initial={reduceMotion ? false : { y: 8 }}
          role="status"
          transition={{ duration: reduceMotion ? 0 : 0.25, ease: "easeOut" }}
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="h-[42px] w-full animate-pulse rounded-control border border-input bg-surface md:w-[min(380px,100%)]" />
            <div className="h-[42px] w-full animate-pulse rounded-control border border-input bg-surface md:w-40" />
            <div className="h-3 w-16 animate-pulse rounded-full bg-secondary md:ml-auto" />
          </div>

          <div className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
            <div className="h-12 animate-pulse bg-secondary/70" />
            {[0, 1, 2, 3, 4].map((row) => (
              <div
                className="flex items-center gap-4 border-t border-border px-5 py-4"
                key={row}
              >
                <div className="grid min-w-0 flex-1 gap-2">
                  <div className="h-3 w-28 max-w-full animate-pulse rounded-full bg-secondary" />
                  <div className="h-2.5 w-20 max-w-full animate-pulse rounded-full bg-secondary" />
                </div>
                <div className="h-7 w-10 flex-none animate-pulse rounded-lg bg-secondary" />
                <div className="hidden min-w-0 flex-1 gap-2 sm:grid">
                  <div className="h-3 w-40 max-w-full animate-pulse rounded-full bg-secondary" />
                  <div className="h-2.5 w-28 max-w-full animate-pulse rounded-full bg-secondary" />
                </div>
                <div className="h-7 w-20 flex-none animate-pulse rounded-full bg-secondary" />
                <div className="h-8 w-24 flex-none animate-pulse rounded-control bg-secondary" />
              </div>
            ))}
          </div>
          <span className="sr-only">Loading donation requests...</span>
        </motion.div>
      ) : loadError ? (
        <motion.div
          animate={{ y: 0 }}
          className="rounded-card border border-border bg-surface px-6 py-12 text-center shadow-card"
          initial={reduceMotion ? false : { y: 8 }}
          role="alert"
          transition={{ duration: reduceMotion ? 0 : 0.25, ease: "easeOut" }}
        >
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-primary-soft text-error">
            <LuCircleAlert aria-hidden="true" className="size-6" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-text-primary">
            Could not load donation requests
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-text-muted">
            {loadError}
          </p>
          <Button
            className="mt-5"
            onClick={() => setReloadKey((value) => value + 1)}
            variant="outline"
          >
            <LuRefreshCw aria-hidden="true" className="size-4" />
            Try again
          </Button>
        </motion.div>
      ) : (
        <motion.div
          animate={{ y: 0 }}
          className="grid gap-4"
          initial={reduceMotion ? false : { y: 8 }}
          transition={{ duration: reduceMotion ? 0 : 0.28, ease: "easeOut" }}
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <label className="flex min-h-[42px] w-full items-center gap-2.5 rounded-control border border-input bg-surface px-3 transition focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/15 md:w-[min(380px,100%)]">
              <LuSearch
                aria-hidden="true"
                className="size-4 flex-none text-text-muted"
              />
              <input
                aria-label="Search requests"
                className="w-full min-w-0 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search recipient, hospital or ID"
                type="search"
                value={search}
              />
            </label>

            <label className="relative block w-full md:w-40">
              <span className="sr-only">Filter by status</span>
              <select
                className={FILTER_SELECT_CLASSES}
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
              <LuChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-text-muted"
              />
            </label>

            <span
              aria-live="polite"
              className="text-xs font-medium text-text-muted md:ml-auto"
            >
              {filteredRequests.length}{" "}
              {filteredRequests.length === 1 ? "record" : "records"}
            </span>
          </div>

          {requests.length === 0 ? (
            <EmptyState
              description="When donors post a blood donation request, it will show up here."
              icon={LuDroplet}
              title="No donation requests yet"
            />
          ) : filteredRequests.length === 0 ? (
            <EmptyState
              action={
                <Button onClick={clearFilters} size="sm" variant="outline">
                  <LuX aria-hidden="true" className="size-4" />
                  Clear filters
                </Button>
              }
              description="Try a different search or clear the filters to see more requests."
              icon={LuSearchX}
              title="No requests match your filters"
            />
          ) : (
            <div className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[980px] border-collapse text-left">
                  <thead>
                    <tr className="bg-surface-muted/70">
                      {[
                        "Recipient",
                        "Blood group",
                        "Hospital / area",
                        "Need date",
                        "Status",
                        "Manage",
                      ].map((heading) => (
                        <th
                          className="whitespace-nowrap px-4 py-3.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-text-muted sm:px-5"
                          key={heading}
                          scope="col"
                        >
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRequests.map((request, index) => {
                      const displayStatus = toDisplayStatus(request.status);
                      const isReviewed =
                        request.status === "approved" ||
                        request.status === "rejected";
                      const pendingAction = pendingActions[request.id];
                      const isUpdating = Boolean(pendingAction);

                      return (
                        <motion.tr
                          animate={{ y: 0 }}
                          aria-busy={isUpdating ? true : undefined}
                          className="border-t border-border transition-colors hover:bg-primary/[0.03]"
                          initial={reduceMotion ? false : { y: 6 }}
                          key={request.id}
                          transition={{
                            duration: reduceMotion ? 0 : 0.22,
                            delay: reduceMotion ? 0 : index * 0.02,
                            ease: "easeOut",
                          }}
                        >
                          <td className="px-4 py-4 align-middle sm:px-5">
                            <Link
                              className="text-sm font-semibold text-text-primary transition-colors hover:text-primary-text hover:underline"
                              href={`/donation-requests/${request.id}`}
                            >
                              {request.recipientName}
                            </Link>
                            <small className="mt-1 block font-mono text-[11px] text-text-muted">
                              {request.id}
                            </small>
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 align-middle sm:px-5">
                            <span className="inline-grid h-7 min-w-9 place-items-center rounded-lg bg-primary-soft px-2 text-xs font-extrabold text-primary-text">
                              {request.bloodGroup}
                            </span>
                          </td>

                          <td className="min-w-[220px] px-4 py-4 align-middle sm:px-5">
                            <strong className="block text-sm font-semibold text-text-primary">
                              {request.hospitalName}
                            </strong>
                            <small className="mt-1 block text-xs text-text-muted">
                              {request.upazila}, {request.district}
                            </small>
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 align-middle text-sm text-text-muted sm:px-5">
                            {formatNeededBy(
                              request.donationDate,
                              request.donationTime,
                            )}
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 align-middle sm:px-5">
                            <span
                              className={[
                                "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-[11px] font-bold",
                                STATUS_CLASSES[displayStatus],
                              ].join(" ")}
                            >
                              <span
                                aria-hidden="true"
                                className="size-1.5 rounded-full bg-current"
                              />
                              {STATUS_LABELS[displayStatus]}
                            </span>
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 align-middle sm:px-5">
                            <div className="flex items-center gap-2">
                              {isReviewed ? (
                                <span className="inline-flex min-h-8 items-center rounded-control border border-border bg-surface px-2.5 text-[11px] font-semibold text-text-muted">
                                  {request.status === "approved"
                                    ? "Approved"
                                    : "Rejected"}
                                </span>
                              ) : (
                                <>
                                  <Button
                                    aria-label={`Approve request ${request.id}`}
                                    className="px-2.5"
                                    disabled={isUpdating}
                                    onClick={() =>
                                      void updateRequestStatus(
                                        request,
                                        "approve",
                                      )
                                    }
                                    size="sm"
                                    title="Approve request"
                                    variant="outline"
                                  >
                                    {pendingAction === "approve" ? (
                                      <LuLoaderCircle
                                        aria-hidden="true"
                                        className="size-3.5 animate-spin"
                                      />
                                    ) : (
                                      <LuCheck
                                        aria-hidden="true"
                                        className="size-3.5"
                                      />
                                    )}
                                    Approve
                                  </Button>
                                  <Button
                                    aria-label={`Reject request ${request.id}`}
                                    className="px-2.5"
                                    disabled={isUpdating}
                                    onClick={() =>
                                      void updateRequestStatus(request, "reject")
                                    }
                                    size="sm"
                                    title="Reject request"
                                    variant="outline"
                                  >
                                    {pendingAction === "reject" ? (
                                      <LuLoaderCircle
                                        aria-hidden="true"
                                        className="size-3.5 animate-spin"
                                      />
                                    ) : (
                                      <LuX
                                        aria-hidden="true"
                                        className="size-3.5"
                                      />
                                    )}
                                    Reject
                                  </Button>
                                </>
                              )}

                              <Link
                                aria-label={`Open ${request.recipientName} request`}
                                className="inline-flex size-8 flex-none items-center justify-center rounded-control border border-border bg-surface text-text-muted transition-colors hover:bg-secondary hover:text-text-primary"
                                href={`/donation-requests/${request.id}`}
                                title="View request"
                              >
                                <LuArrowUpRight
                                  aria-hidden="true"
                                  className="size-4"
                                />
                              </Link>
                            </div>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </motion.div>
  );
}
