"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { IconType } from "react-icons";
import {
  LuActivity,
  LuArrowRight,
  LuArrowUpRight,
  LuChartPie,
  LuCircleAlert,
  LuClipboardList,
  LuDroplet,
  LuHandCoins,
  LuHeartHandshake,
  LuRefreshCw,
  LuUsersRound,
} from "react-icons/lu";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/Button";
import { ApiRequestError, apiRequest } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import type {
  DonationRequest,
  DonationRequestStatus,
} from "@/types/donation-request";
import { getCommunityUsers, type CommunityUser } from "../people/people-api";

type Period = "daily" | "weekly" | "monthly";
type DisplayStatus = "pending" | "inprogress" | "done" | "canceled";

type FundingSummaryResponse = {
  summary?: {
    totalContributions?: unknown;
  };
};

type FundingHistoryResponse = {
  contributions?: unknown;
};

type Metric = {
  label: string;
  value: string;
  trend: string;
  icon: IconType;
};

type ActivityBucket = {
  label: string;
  fullLabel: string;
  start: number;
  end: number;
};

type ActivityPoint = {
  label: string;
  fullLabel: string;
  requests: number;
  donations: number;
};

const ALL_REQUESTS_HREF = "/dashboard/admin/all-requests";
const OPEN_REQUESTS_HREF = "/donation-requests";

const PERIOD_OPTIONS: { value: Period; label: string }[] = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

const DISPLAY_STATUS_META: Record<
  DisplayStatus,
  { label: string; badgeClass: string }
> = {
  pending: {
    label: "Needs a donor",
    badgeClass:
      "border-warning/30 bg-[color-mix(in_srgb,var(--color-warning)_12%,var(--color-surface))] text-warning",
  },
  inprogress: {
    label: "Donor found",
    badgeClass: "border-primary/20 bg-primary-soft text-primary-text",
  },
  done: {
    label: "Completed",
    badgeClass:
      "border-success/30 bg-[color-mix(in_srgb,var(--color-success)_12%,var(--color-surface))] text-success",
  },
  canceled: {
    label: "Closed",
    badgeClass: "border-border bg-secondary text-text-muted",
  },
};

const BLOOD_GROUP_META = [
  { group: "O+", fill: "#b3122d" },
  { group: "A+", fill: "#14b8a6" },
  { group: "B+", fill: "#e8b93e" },
  { group: "AB+", fill: "#7c3aed" },
  { group: "Other", fill: "#64748b" },
] as const;

type BloodGroupName = (typeof BLOOD_GROUP_META)[number]["group"];

type BloodGroupSlice = {
  group: BloodGroupName;
  count: number;
  fill: string;
};

const CHART_TOOLTIP_STYLE = {
  background: "var(--color-surface)",
  border: "1px solid var(--color-border)",
  borderRadius: "12px",
  boxShadow: "var(--shadow-card)",
  color: "var(--color-text-primary)",
  fontSize: "12px",
};

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiRequestError ? error.message : fallback;
}

function parseFundingAmount(value: unknown): number | null {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim()
        ? Number(value)
        : Number.NaN;

  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function parseContributionTimestamps(raw: unknown[]): number[] {
  return raw.flatMap((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];

    const fundedAt = (item as { fundedAt?: unknown }).fundedAt;
    if (typeof fundedAt !== "string") return [];

    const timestamp = new Date(fundedAt).getTime();
    return Number.isFinite(timestamp) ? [timestamp] : [];
  });
}

function formatCurrency(value: number): string {
  return `৳${value.toLocaleString("en-US")}`;
}

function toDisplayStatus(status: DonationRequestStatus): DisplayStatus {
  if (status === "approved") return "inprogress";
  if (status === "rejected") return "canceled";
  return status;
}

function getRequestTimestamp(request: DonationRequest): number {
  const createdAt = new Date(request.createdAt).getTime();
  return Number.isFinite(createdAt) ? createdAt : 0;
}

function startOfDay(date: Date): Date {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  return start;
}

function formatHourLabel(hour: number): string {
  const normalized = hour % 12 === 0 ? 12 : hour % 12;
  return `${normalized} ${hour < 12 ? "AM" : "PM"}`;
}

function formatMonthDay(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

function createActivityBuckets(period: Period, now: Date): ActivityBucket[] {
  if (period === "daily") {
    const dayStart = startOfDay(now);

    return Array.from({ length: 6 }, (_, index) => {
      const start = new Date(dayStart);
      start.setHours(index * 4, 0, 0, 0);
      const end = new Date(dayStart);
      end.setHours((index + 1) * 4, 0, 0, 0);
      const startLabel = formatHourLabel(index * 4);
      const endLabel =
        index === 5 ? "12 AM" : formatHourLabel((index + 1) * 4);

      return {
        label: startLabel,
        fullLabel: `${formatMonthDay(start)} · ${startLabel} – ${endLabel}`,
        start: start.getTime(),
        end: end.getTime(),
      };
    });
  }

  if (period === "weekly") {
    const today = startOfDay(now);

    return Array.from({ length: 7 }, (_, index) => {
      const start = new Date(today);
      start.setDate(start.getDate() - (6 - index));
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      const weekday = new Intl.DateTimeFormat("en-US", {
        weekday: "short",
      }).format(start);

      return {
        label: weekday,
        fullLabel: `${weekday}, ${formatMonthDay(start)}`,
        start: start.getTime(),
        end: end.getTime(),
      };
    });
  }

  const base = new Date(now.getFullYear(), now.getMonth(), 1);

  return Array.from({ length: 6 }, (_, index) => {
    const monthsAgo = 5 - index;
    const start = new Date(
      base.getFullYear(),
      base.getMonth() - monthsAgo,
      1,
    );
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);

    return {
      label: new Intl.DateTimeFormat("en-US", { month: "short" }).format(
        start,
      ),
      fullLabel: new Intl.DateTimeFormat("en-US", {
        month: "long",
        year: "numeric",
      }).format(start),
      start: start.getTime(),
      end: end.getTime(),
    };
  });
}

function buildActivityData(
  period: Period,
  requestTimestamps: number[],
  contributionTimestamps: number[],
  now: Date,
): ActivityPoint[] {
  return createActivityBuckets(period, now).map((bucket) => ({
    label: bucket.label,
    fullLabel: bucket.fullLabel,
    requests: requestTimestamps.filter(
      (timestamp) => timestamp >= bucket.start && timestamp < bucket.end,
    ).length,
    donations: contributionTimestamps.filter(
      (timestamp) => timestamp >= bucket.start && timestamp < bucket.end,
    ).length,
  }));
}

function buildBloodGroupData(users: CommunityUser[]): BloodGroupSlice[] {
  const counts = new Map<BloodGroupName, number>(
    BLOOD_GROUP_META.map((item) => [item.group, 0]),
  );

  for (const user of users) {
    if (user.role !== "donor" || user.status !== "active") continue;

    const rawGroup = user.bloodGroup?.trim().toUpperCase() ?? "";
    const key: BloodGroupName =
      rawGroup === "O+" ||
      rawGroup === "A+" ||
      rawGroup === "B+" ||
      rawGroup === "AB+"
        ? rawGroup
        : "Other";

    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return BLOOD_GROUP_META.map((item) => ({
    group: item.group,
    count: counts.get(item.group) ?? 0,
    fill: item.fill,
  }));
}

function StatusBadge({ status }: { status: DonationRequestStatus }) {
  const meta = DISPLAY_STATUS_META[toDisplayStatus(status)];

  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-bold",
        meta.badgeClass,
      ].join(" ")}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {meta.label}
    </span>
  );
}

function MetricCard({
  className = "",
  icon: Icon,
  index,
  label,
  reduceMotion,
  trend,
  value,
}: Metric & {
  className?: string;
  index: number;
  reduceMotion: boolean | null;
}) {
  return (
    <motion.article
      animate={{ y: 0 }}
      className={[
        "grid min-h-[145px] content-start justify-items-start rounded-card border border-border bg-surface p-5 shadow-card",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      initial={reduceMotion ? false : { y: 10 }}
      transition={{
        duration: reduceMotion ? 0 : 0.26,
        delay: reduceMotion ? 0 : index * 0.05,
        ease: "easeOut",
      }}
      whileHover={
        reduceMotion
          ? undefined
          : { y: -3, transition: { duration: 0.16, delay: 0 } }
      }
    >
      <span
        aria-hidden="true"
        className="mb-3 grid size-9 place-items-center rounded-[11px] bg-[color-mix(in_srgb,var(--color-primary)_9%,var(--color-surface))] text-primary-text"
      >
        <Icon className="size-4" />
      </span>
      <span className="text-[11px] font-semibold text-text-muted">{label}</span>
      <strong className="mt-0.5 font-display text-2xl font-extrabold leading-tight tracking-tight text-text-primary">
        {value}
      </strong>
      <small className="mt-1 text-[11px] leading-snug text-text-muted">
        {trend}
      </small>
    </motion.article>
  );
}

function InlineEmptyState({
  description,
  icon: Icon,
  title,
}: {
  description: string;
  icon: IconType;
  title: string;
}) {
  return (
    <div
      className="grid h-[250px] place-items-center gap-2.5 px-4 text-center"
      role="status"
    >
      <span className="grid size-11 place-items-center rounded-full bg-primary-soft text-primary-text">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <div>
        <p className="text-sm font-bold text-text-primary">{title}</p>
        <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-text-muted">
          {description}
        </p>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid gap-5" aria-live="polite" role="status">
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div
            className={[
              "min-h-[145px] animate-pulse rounded-card border border-border bg-surface p-5",
              item === 2 ? "sm:col-span-2 lg:col-span-1" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            key={item}
          >
            <div className="size-9 rounded-[11px] bg-secondary" />
            <div className="mt-4 h-3 w-24 rounded-full bg-secondary" />
            <div className="mt-3 h-7 w-16 rounded-lg bg-secondary" />
            <div className="mt-2 h-2.5 w-28 rounded-full bg-secondary" />
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="h-[330px] animate-pulse rounded-card border border-border bg-surface" />
        <div className="h-[330px] animate-pulse rounded-card border border-border bg-surface" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="h-[290px] animate-pulse rounded-card border border-border bg-surface" />
        <div className="h-[290px] animate-pulse rounded-card border border-border bg-surface" />
      </div>

      <span className="sr-only">Loading admin dashboard...</span>
    </div>
  );
}

export function AdminDashboard() {
  const reduceMotion = useReducedMotion();
  const { data: session } = authClient.useSession();

  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [users, setUsers] = useState<CommunityUser[]>([]);
  const [fundingTotal, setFundingTotal] = useState<number | null>(null);
  const [contributionTimestamps, setContributionTimestamps] = useState<
    number[]
  >([]);

  const [requestsError, setRequestsError] = useState("");
  const [usersError, setUsersError] = useState("");
  const [fundingSummaryError, setFundingSummaryError] = useState("");
  const [fundingHistoryError, setFundingHistoryError] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);
  const [period, setPeriod] = useState<Period>("weekly");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setIsLoading(true);
      setRequestsError("");
      setUsersError("");
      setFundingSummaryError("");
      setFundingHistoryError("");

      try {
        const [
          requestsResult,
          usersResult,
          fundingSummaryResult,
          fundingHistoryResult,
        ] = await Promise.allSettled([
          apiRequest<{ requests?: unknown }>("/api/donation-requests", {
            cache: "no-store",
          }),
          getCommunityUsers(),
          apiRequest<FundingSummaryResponse>("/api/funding/summary", {
            cache: "no-store",
          }),
          apiRequest<FundingHistoryResponse>("/api/funding/history", {
            cache: "no-store",
          }),
        ]);

        if (!active) return;

        if (requestsResult.status === "fulfilled") {
          if (Array.isArray(requestsResult.value.requests)) {
            setRequests(requestsResult.value.requests as DonationRequest[]);
          } else {
            setRequests([]);
            setRequestsError(
              "The API returned an unexpected donation requests response.",
            );
          }
        } else {
          setRequests([]);
          setRequestsError(
            getErrorMessage(
              requestsResult.reason,
              "Could not load donation requests. Please try again.",
            ),
          );
        }

        if (usersResult.status === "fulfilled") {
          setUsers(usersResult.value);
        } else {
          setUsers([]);
          setUsersError(
            getErrorMessage(
              usersResult.reason,
              "Could not load community members. Please try again.",
            ),
          );
        }

        if (fundingSummaryResult.status === "fulfilled") {
          const parsedTotal = parseFundingAmount(
            fundingSummaryResult.value.summary?.totalContributions,
          );

          if (parsedTotal === null) {
            setFundingTotal(null);
            setFundingSummaryError("Funding summary is unavailable.");
          } else {
            setFundingTotal(parsedTotal);
          }
        } else {
          setFundingTotal(null);
          setFundingSummaryError(
            getErrorMessage(
              fundingSummaryResult.reason,
              "Could not load total funding.",
            ),
          );
        }

        if (fundingHistoryResult.status === "fulfilled") {
          if (Array.isArray(fundingHistoryResult.value.contributions)) {
            setContributionTimestamps(
              parseContributionTimestamps(
                fundingHistoryResult.value.contributions,
              ),
            );
          } else {
            setContributionTimestamps([]);
            setFundingHistoryError(
              "The API returned an unexpected funding history response.",
            );
          }
        } else {
          setContributionTimestamps([]);
          setFundingHistoryError(
            getErrorMessage(
              fundingHistoryResult.reason,
              "Could not load funding history.",
            ),
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadDashboard();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const activeDonors = useMemo(
    () =>
      users.filter(
        (user) => user.role === "donor" && user.status === "active",
      ).length,
    [users],
  );

  const bloodGroupData = useMemo(() => buildBloodGroupData(users), [users]);
  const activeBloodGroupData = useMemo(
    () => bloodGroupData.filter((item) => item.count > 0),
    [bloodGroupData],
  );

  const requestTimestamps = useMemo(
    () =>
      requests
        .map((request) => new Date(request.createdAt).getTime())
        .filter((timestamp) => Number.isFinite(timestamp)),
    [requests],
  );

  const activityData = useMemo(
    () =>
      buildActivityData(
        period,
        requestTimestamps,
        contributionTimestamps,
        new Date(),
      ),
    [period, requestTimestamps, contributionTimestamps],
  );

  const activityTotals = useMemo(
    () =>
      activityData.reduce(
        (totals, point) => ({
          requests: totals.requests + point.requests,
          donations: totals.donations + point.donations,
        }),
        { requests: 0, donations: 0 },
      ),
    [activityData],
  );

  const hasAnyActivityData =
    requests.length > 0 || contributionTimestamps.length > 0;
  const hasPeriodActivity =
    activityTotals.requests > 0 || activityTotals.donations > 0;

  const districtsReached = useMemo(
    () =>
      new Set(
        requests
          .map((request) => request.district.trim())
          .filter((district) => district.length > 0),
      ).size,
    [requests],
  );

  const recentPendingRequests = useMemo(
    () =>
      requests
        .filter((request) => request.status === "pending")
        .sort(
          (first, second) =>
            getRequestTimestamp(second) - getRequestTimestamp(first),
        )
        .slice(0, 4),
    [requests],
  );

  const firstName =
    session?.user?.name?.trim().split(/\s+/)[0] || "Admin";

  const metrics: Metric[] = [
    {
      label: "Total donors",
      value: usersError ? "—" : activeDonors.toLocaleString("en-US"),
      trend: usersError ? "Donor data unavailable" : "Active community members",
      icon: LuUsersRound,
    },
    {
      label: "Total funding",
      value:
        fundingTotal === null ? "—" : formatCurrency(fundingTotal),
      trend: fundingSummaryError
        ? "Funding summary unavailable"
        : "Community support (BDT)",
      icon: LuHandCoins,
    },
    {
      label: "Total requests",
      value: requests.length.toLocaleString("en-US"),
      trend: `${districtsReached.toLocaleString("en-US")} ${
        districtsReached === 1 ? "district" : "districts"
      } reached`,
      icon: LuClipboardList,
    },
  ];

  const hasPartialError = Boolean(
    usersError || fundingSummaryError || fundingHistoryError,
  );

  return (
    <motion.div
      animate={{ y: 0 }}
      className="grid gap-5 sm:gap-6"
      initial={reduceMotion ? false : { y: 8 }}
      transition={{ duration: reduceMotion ? 0 : 0.28, ease: "easeOut" }}
    >
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="auth-eyebrow">Network overview</p>
          <h1 className="font-display text-[clamp(1.75rem,3.2vw,2.35rem)] leading-tight">
            Welcome back, {firstName}.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
            Here&apos;s a snapshot of the people and requests moving through
            RoktoSetu.
          </p>
        </div>
        <Link
          className="inline-flex min-h-9 shrink-0 items-center justify-center gap-2 rounded-button bg-primary px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
          href={ALL_REQUESTS_HREF}
        >
          Review requests
          <LuArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </header>

      {requestsError ? (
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
            Could not load your dashboard
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-text-muted">
            {requestsError}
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
      ) : isLoading ? (
        <DashboardSkeleton />
      ) : (
        <>
          {hasPartialError ? (
            <div
              className="flex flex-col gap-3 rounded-card border border-border bg-surface px-4 py-3 text-xs text-text-muted shadow-card sm:flex-row sm:items-center sm:justify-between"
              role="alert"
            >
              <span className="flex items-start gap-2 sm:items-center">
                <LuCircleAlert
                  aria-hidden="true"
                  className="mt-0.5 size-4 flex-none text-warning sm:mt-0"
                />
                Some overview data could not be loaded. Showing the information
                that is available.
              </span>
              <Button
                className="w-fit"
                onClick={() => setReloadKey((value) => value + 1)}
                size="sm"
                variant="outline"
              >
                <LuRefreshCw aria-hidden="true" className="size-3.5" />
                Retry
              </Button>
            </div>
          ) : null}

          <section
            aria-label="Admin overview"
            className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {metrics.map((metric, index) => (
              <MetricCard
                className={
                  index === metrics.length - 1
                    ? "sm:col-span-2 lg:col-span-1"
                    : ""
                }
                icon={metric.icon}
                index={index}
                key={metric.label}
                label={metric.label}
                reduceMotion={reduceMotion}
                trend={metric.trend}
                value={metric.value}
              />
            ))}
          </section>

          <section
            aria-label="Admin analytics"
            className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]"
          >
            <motion.article
              animate={{ y: 0 }}
              className="min-w-0 rounded-card border border-border bg-surface shadow-card"
              initial={reduceMotion ? false : { y: 10 }}
              transition={{
                duration: reduceMotion ? 0 : 0.28,
                ease: "easeOut",
              }}
            >
              <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
                <div>
                  <p className="auth-eyebrow">Community activity</p>
                  <h2 className="font-display text-base font-bold tracking-tight text-text-primary">
                    Requests and donations
                  </h2>
                </div>
                <div
                  aria-label="Choose chart period"
                  className="flex rounded-[10px] border border-border bg-surface-muted p-1"
                  role="group"
                >
                  {PERIOD_OPTIONS.map((option) => (
                    <button
                      aria-pressed={period === option.value}
                      className={[
                        "rounded-md px-2.5 py-1.5 text-[11px] font-bold transition-colors",
                        period === option.value
                          ? "bg-surface text-primary-text shadow-sm"
                          : "text-text-muted hover:text-text-primary",
                      ].join(" ")}
                      key={option.value}
                      onClick={() => setPeriod(option.value)}
                      type="button"
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="px-3 pb-4 pt-2">
                {!hasAnyActivityData ? (
                  <InlineEmptyState
                    description="New requests and verified funding contributions will appear here."
                    icon={LuActivity}
                    title="No activity yet"
                  />
                ) : !hasPeriodActivity ? (
                  <InlineEmptyState
                    description="Try another period to see earlier requests and contributions."
                    icon={LuActivity}
                    title="No activity in this period"
                  />
                ) : (
                  <>
                    {fundingHistoryError ? (
                      <p
                        className="mb-1 flex items-center gap-1.5 px-2 text-[11px] text-text-muted"
                        role="status"
                      >
                        <LuCircleAlert
                          aria-hidden="true"
                          className="size-3.5 flex-none text-warning"
                        />
                        Donation history unavailable — showing requests only.
                      </p>
                    ) : null}

                    <div className="h-[250px] w-full">
                      <ResponsiveContainer height="100%" width="100%">
                        <AreaChart
                          accessibilityLayer
                          data={activityData}
                          margin={{ top: 8, right: 10, bottom: 0, left: -18 }}
                        >
                          <defs>
                            <linearGradient
                              id="admin-request-fill"
                              x1="0"
                              x2="0"
                              y1="0"
                              y2="1"
                            >
                              <stop
                                offset="0%"
                                stopColor="var(--color-primary)"
                                stopOpacity={0.22}
                              />
                              <stop
                                offset="100%"
                                stopColor="var(--color-primary)"
                                stopOpacity={0}
                              />
                            </linearGradient>
                            <linearGradient
                              id="admin-donation-fill"
                              x1="0"
                              x2="0"
                              y1="0"
                              y2="1"
                            >
                              <stop
                                offset="0%"
                                stopColor="var(--color-accent)"
                                stopOpacity={0.18}
                              />
                              <stop
                                offset="100%"
                                stopColor="var(--color-accent)"
                                stopOpacity={0}
                              />
                            </linearGradient>
                          </defs>
                          <CartesianGrid
                            stroke="var(--color-border)"
                            strokeDasharray="3 4"
                            vertical={false}
                          />
                          <XAxis
                            axisLine={false}
                            dataKey="label"
                            interval="preserveStartEnd"
                            tick={{
                              fill: "var(--color-text-muted)",
                              fontSize: 11,
                            }}
                            tickLine={false}
                            tickMargin={10}
                          />
                          <YAxis
                            allowDecimals={false}
                            axisLine={false}
                            tick={{
                              fill: "var(--color-text-muted)",
                              fontSize: 11,
                            }}
                            tickLine={false}
                            width={32}
                          />
                          <Tooltip
                            contentStyle={CHART_TOOLTIP_STYLE}
                            cursor={{
                              stroke: "var(--color-border)",
                              strokeWidth: 1,
                            }}
                            itemStyle={{
                              color: "var(--color-text-primary)",
                            }}
                            labelFormatter={(label, payload) => {
                              const fullLabel = payload?.[0]?.payload?.fullLabel;
                              return typeof fullLabel === "string"
                                ? fullLabel
                                : String(label);
                            }}
                            labelStyle={{
                              color: "var(--color-text-muted)",
                              fontSize: 11,
                            }}
                          />
                          <Area
                            animationDuration={reduceMotion ? 0 : 550}
                            dataKey="requests"
                            fill="url(#admin-request-fill)"
                            isAnimationActive={!reduceMotion}
                            name="Requests"
                            stroke="var(--color-primary)"
                            strokeWidth={2.5}
                            type="monotone"
                          />
                          {!fundingHistoryError ? (
                            <Area
                              animationDuration={reduceMotion ? 0 : 550}
                              dataKey="donations"
                              fill="url(#admin-donation-fill)"
                              isAnimationActive={!reduceMotion}
                              name="Donations"
                              stroke="var(--color-accent)"
                              strokeWidth={2.5}
                              type="monotone"
                            />
                          ) : null}
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>

                    <ul className="mt-1 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 px-2 text-[11px] text-text-muted">
                      <li className="inline-flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className="size-2 rounded-full bg-primary"
                        />
                        Requests
                        <strong className="font-bold text-text-primary">
                          {activityTotals.requests.toLocaleString("en-US")}
                        </strong>
                      </li>
                      {!fundingHistoryError ? (
                        <li className="inline-flex items-center gap-1.5">
                          <span
                            aria-hidden="true"
                            className="size-2 rounded-full bg-accent"
                          />
                          Donations
                          <strong className="font-bold text-text-primary">
                            {activityTotals.donations.toLocaleString("en-US")}
                          </strong>
                        </li>
                      ) : null}
                    </ul>
                  </>
                )}
              </div>
            </motion.article>

            <motion.article
              animate={{ y: 0 }}
              className="min-w-0 rounded-card border border-border bg-surface shadow-card"
              initial={reduceMotion ? false : { y: 10 }}
              transition={{
                duration: reduceMotion ? 0 : 0.28,
                delay: reduceMotion ? 0 : 0.04,
                ease: "easeOut",
              }}
            >
              <div className="px-5 pt-5">
                <p className="auth-eyebrow">Network snapshot</p>
                <h2 className="font-display text-base font-bold tracking-tight text-text-primary">
                  Donors by blood group
                </h2>
              </div>

              <div className="px-5 pb-5 pt-1">
                {usersError ? (
                  <InlineEmptyState
                    description="Donor data could not be loaded. Use Retry above to try again."
                    icon={LuCircleAlert}
                    title="Donor breakdown unavailable"
                  />
                ) : activeDonors === 0 ? (
                  <InlineEmptyState
                    description="Blood group data will appear as active donors join the community."
                    icon={LuChartPie}
                    title="No active donors yet"
                  />
                ) : (
                  <>
                    <div className="relative h-[230px] w-full">
                      <ResponsiveContainer height="100%" width="100%">
                        <PieChart accessibilityLayer>
                          <Tooltip
                            contentStyle={CHART_TOOLTIP_STYLE}
                            itemStyle={{
                              color: "var(--color-text-primary)",
                            }}
                            labelStyle={{
                              color: "var(--color-text-muted)",
                              fontSize: 11,
                            }}
                          />
                          <Pie
                            animationDuration={reduceMotion ? 0 : 550}
                            data={activeBloodGroupData}
                            dataKey="count"
                            innerRadius={62}
                            isAnimationActive={!reduceMotion}
                            nameKey="group"
                            outerRadius={92}
                            paddingAngle={3}
                            stroke="none"
                          >
                            {activeBloodGroupData.map((entry) => (
                              <Cell fill={entry.fill} key={entry.group} />
                            ))}
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 grid place-items-center">
                        <div className="text-center">
                          <strong className="block font-display text-2xl font-extrabold leading-none text-text-primary">
                            {activeDonors.toLocaleString("en-US")}
                          </strong>
                          <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-text-muted">
                            active donors
                          </span>
                        </div>
                      </div>
                    </div>

                    <ul className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-2">
                      {bloodGroupData.map((item) => (
                        <li
                          className="inline-flex items-center gap-1.5 text-[11px] text-text-muted"
                          key={item.group}
                        >
                          <span
                            aria-hidden="true"
                            className="size-2 rounded-full"
                            style={{ background: item.fill }}
                          />
                          {item.group}
                          <strong className="font-bold text-text-primary">
                            {item.count}
                          </strong>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </motion.article>
          </section>

          <section
            aria-label="Recent activity"
            className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]"
          >
            <motion.article
              animate={{ y: 0 }}
              className="min-w-0 rounded-card border border-border bg-surface shadow-card"
              initial={reduceMotion ? false : { y: 10 }}
              transition={{
                duration: reduceMotion ? 0 : 0.28,
                ease: "easeOut",
              }}
            >
              <div className="flex items-center justify-between gap-3 px-5 pt-5">
                <div>
                  <p className="auth-eyebrow">Needs attention</p>
                  <h2 className="font-display text-base font-bold tracking-tight text-text-primary">
                    Recent requests
                  </h2>
                </div>
                <Link
                  className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-primary-text hover:underline"
                  href={ALL_REQUESTS_HREF}
                >
                  View all
                  <LuArrowRight aria-hidden="true" className="size-3.5" />
                </Link>
              </div>

              <div className="px-5 pb-5 pt-2">
                {recentPendingRequests.length === 0 ? (
                  <div
                    className="grid place-items-center gap-2.5 px-4 py-10 text-center"
                    role="status"
                  >
                    <span className="grid size-11 place-items-center rounded-full bg-primary-soft text-primary-text">
                      <LuDroplet aria-hidden="true" className="size-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-text-primary">
                        No open requests
                      </p>
                      <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-text-muted">
                        New pending community requests will show up here.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid">
                    {recentPendingRequests.map((request, index) => (
                      <motion.div
                        animate={{ y: 0 }}
                        className="flex min-h-[54px] items-center gap-3 border-t border-border py-2.5 first:border-t-0"
                        initial={reduceMotion ? false : { y: 6 }}
                        key={request.id}
                        transition={{
                          duration: reduceMotion ? 0 : 0.22,
                          delay: reduceMotion ? 0 : index * 0.035,
                          ease: "easeOut",
                        }}
                      >
                        <span className="inline-grid h-7 min-w-9 flex-none place-items-center rounded-lg bg-primary-soft px-2 text-[11px] font-extrabold text-primary-text">
                          {request.bloodGroup}
                        </span>
                        <div className="min-w-0 flex-1">
                          <strong className="block truncate text-sm font-semibold text-text-primary">
                            {request.recipientName}
                          </strong>
                          <small className="block truncate text-[11px] text-text-muted">
                            {request.district} — {request.hospitalName}
                          </small>
                        </div>
                        <span className="hidden sm:inline-flex">
                          <StatusBadge status={request.status} />
                        </span>
                        <Link
                          aria-label={`View ${request.recipientName} request`}
                          className="inline-flex size-8 flex-none items-center justify-center rounded-control border border-border bg-surface text-text-muted transition-colors hover:bg-secondary hover:text-text-primary"
                          href={`/donation-requests/${request.id}`}
                          title="View request"
                        >
                          <LuArrowUpRight
                            aria-hidden="true"
                            className="size-4"
                          />
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </motion.article>

            <motion.aside
              animate={{ y: 0 }}
              className="flex flex-col items-start rounded-card border border-border bg-accent-soft p-5 shadow-card"
              initial={reduceMotion ? false : { y: 10 }}
              transition={{
                duration: reduceMotion ? 0 : 0.28,
                delay: reduceMotion ? 0 : 0.05,
                ease: "easeOut",
              }}
            >
              <span className="mb-4 grid size-10 place-items-center rounded-[13px] bg-surface text-accent-foreground shadow-sm">
                <LuHeartHandshake aria-hidden="true" className="size-5" />
              </span>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-accent-foreground">
                Make the next connection
              </p>
              <h2 className="mt-1.5 font-display text-lg font-bold text-text-primary">
                Every request deserves to be seen.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-text-muted">
                Share an open request with your community and help a donor find
                their way.
              </p>
              <Link
                className="mt-5 inline-flex min-h-9 items-center justify-center gap-2 rounded-button border border-border bg-surface px-4 text-sm font-bold text-text-primary transition-colors hover:bg-secondary"
                href={OPEN_REQUESTS_HREF}
              >
                Explore requests
                <LuArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </motion.aside>
          </section>
        </>
      )}
    </motion.div>
  );
}
