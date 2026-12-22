"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { IconType } from "react-icons";
import {
  LuActivity,
  LuArrowRight,
  LuArrowUpRight,
  LuCalendarDays,
  LuChartColumn,
  LuChartPie,
  LuCheck,
  LuCircleAlert,
  LuClipboardList,
  LuClock3,
  LuDroplet,
  LuHandCoins,
  LuHeartHandshake,
  LuLoaderCircle,
  LuMapPin,
  LuRefreshCw,
  LuX,
} from "react-icons/lu";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { ApiRequestError, apiRequest } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import type {
  DonationRequest,
  DonationRequestStatus,
} from "@/types/donation-request";

type ActionName = "approve" | "reject";
type DisplayStatus = "pending" | "inprogress" | "done" | "canceled";

type FundingSummaryResponse = {
  summary?: {
    totalContributions?: unknown;
  };
};

type Metric = {
  label: string;
  value: string;
  trend: string;
  icon: IconType;
};

type WeeklyTrendPoint = {
  label: string;
  range: string;
  requests: number;
};

type StatusDistributionPoint = {
  status: DisplayStatus;
  label: string;
  count: number;
  color: string;
};

const ALL_REQUESTS_HREF = "/dashboard/volunteer/all-blood-donation-request";
const OPEN_REQUESTS_HREF = "/donation-requests";

const DISPLAY_STATUS_ORDER: DisplayStatus[] = [
  "pending",
  "inprogress",
  "done",
  "canceled",
];

const DISPLAY_STATUS_META: Record<
  DisplayStatus,
  { label: string; badgeClass: string; color: string }
> = {
  pending: {
    label: "Needs a donor",
    badgeClass:
      "border-warning/30 bg-[color-mix(in_srgb,var(--color-warning)_12%,var(--color-surface))] text-warning",
    color: "var(--color-warning)",
  },
  inprogress: {
    label: "Donor found",
    badgeClass: "border-primary/20 bg-primary-soft text-primary-text",
    color: "var(--color-primary)",
  },
  done: {
    label: "Completed",
    badgeClass:
      "border-success/30 bg-[color-mix(in_srgb,var(--color-success)_12%,var(--color-surface))] text-success",
    color: "var(--color-success)",
  },
  canceled: {
    label: "Closed",
    badgeClass: "border-border bg-secondary text-text-muted",
    color: "var(--color-text-muted)",
  },
};

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiRequestError ? error.message : fallback;
}

function parseFundingAmount(value: unknown): number | null {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function formatCurrency(value: number): string {
  return `৳${value.toLocaleString("en-US")}`;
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

function formatShortDate(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(parsed);
}

function toDisplayStatus(status: DonationRequestStatus): DisplayStatus {
  if (status === "approved") return "inprogress";
  if (status === "rejected") return "canceled";
  return status;
}

function startOfWeekMonday(date: Date): Date {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const offset = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - offset);
  return start;
}

function formatWeekDate(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatWeekRange(start: Date): string {
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  return `${formatWeekDate(start)} – ${formatWeekDate(end)}`;
}

function buildWeeklyTrend(requests: DonationRequest[]): WeeklyTrendPoint[] {
  const currentWeekStart = startOfWeekMonday(new Date());

  return [3, 2, 1, 0].map((weeksAgo, index) => {
    const start = new Date(currentWeekStart);
    start.setDate(start.getDate() - weeksAgo * 7);
    const end = new Date(start);
    end.setDate(end.getDate() + 7);

    const count = requests.filter((request) => {
      const createdAt = new Date(request.createdAt).getTime();
      return (
        Number.isFinite(createdAt) &&
        createdAt >= start.getTime() &&
        createdAt < end.getTime()
      );
    }).length;

    return {
      label: `Week ${index + 1}`,
      range: formatWeekRange(start),
      requests: count,
    };
  });
}

function buildStatusDistribution(
  requests: DonationRequest[],
): StatusDistributionPoint[] {
  const counts = new Map<DisplayStatus, number>(
    DISPLAY_STATUS_ORDER.map((status) => [status, 0]),
  );

  for (const request of requests) {
    const displayStatus = toDisplayStatus(request.status);
    counts.set(displayStatus, (counts.get(displayStatus) ?? 0) + 1);
  }

  return DISPLAY_STATUS_ORDER.map((status) => ({
    status,
    label: DISPLAY_STATUS_META[status].label,
    count: counts.get(status) ?? 0,
    color: DISPLAY_STATUS_META[status].color,
  }));
}

function getRequestTimestamp(request: DonationRequest): number {
  const updatedAt = new Date(request.updatedAt).getTime();
  if (Number.isFinite(updatedAt)) return updatedAt;

  const createdAt = new Date(request.createdAt).getTime();
  return Number.isFinite(createdAt) ? createdAt : 0;
}

function getRecentRequests(requests: DonationRequest[]): DonationRequest[] {
  return [...requests]
    .sort((first, second) => {
      return getRequestTimestamp(second) - getRequestTimestamp(first);
    })
    .slice(0, 5);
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
  icon: Icon,
  index,
  label,
  reduceMotion,
  trend,
  value,
}: Metric & { index: number; reduceMotion: boolean | null }) {
  return (
    <motion.article
      animate={{ y: 0 }}
      className="grid min-h-[145px] content-start justify-items-start rounded-card border border-border bg-surface p-5 shadow-card"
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
  compact = false,
}: {
  description: string;
  icon: IconType;
  title: string;
  compact?: boolean;
}) {
  return (
    <div
      className={[
        "grid place-items-center text-center",
        compact ? "gap-2 px-4 py-10" : "h-[230px] gap-2.5 px-4",
      ].join(" ")}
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

function RequestCard({
  index,
  onAction,
  pendingAction,
  reduceMotion,
  request,
}: {
  index: number;
  onAction: (requestId: string, action: ActionName) => void;
  pendingAction?: ActionName;
  reduceMotion: boolean | null;
  request: DonationRequest;
}) {
  const isUpdating = Boolean(pendingAction);
  const isApproving = pendingAction === "approve";

  return (
    <motion.article
      animate={{ y: 0 }}
      aria-busy={isUpdating ? true : undefined}
      className="flex min-h-[258px] flex-col rounded-card border border-border bg-surface p-5 shadow-card transition-shadow hover:shadow-lg"
      initial={reduceMotion ? false : { y: 10 }}
      transition={{
        duration: reduceMotion ? 0 : 0.24,
        delay: reduceMotion ? 0 : index * 0.05,
        ease: "easeOut",
      }}
      whileHover={
        reduceMotion
          ? undefined
          : { y: -3, transition: { duration: 0.18, delay: 0 } }
      }
    >
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary-soft px-3 py-1 text-sm font-bold text-primary-text">
          <LuDroplet aria-hidden="true" className="size-3.5" />
          {request.bloodGroup}
        </span>
        <StatusBadge status={request.status} />
      </div>

      <h3 className="mt-4 font-display text-lg font-bold text-text-primary">
        {request.recipientName}
      </h3>
      <p className="mt-1 truncate text-sm font-medium text-text-muted">
        {request.hospitalName}
      </p>

      <div className="mt-4 grid gap-2 text-sm text-text-muted">
        <span className="flex items-center gap-2">
          <LuMapPin aria-hidden="true" className="size-4 shrink-0" />
          {request.upazila}, {request.district}
        </span>
        <span className="flex items-center gap-2">
          <LuCalendarDays aria-hidden="true" className="size-4 shrink-0" />
          {formatNeedDate(request.donationDate)}
        </span>
        <span className="flex items-center gap-2">
          <LuClock3 aria-hidden="true" className="size-4 shrink-0" />
          {request.donationTime}
        </span>
      </div>

      <Link
        className="group mt-5 flex items-center justify-between gap-2 border-t border-border pt-3 text-xs font-bold text-primary-text hover:underline"
        href={`/donation-requests/${request.id}`}
      >
        View request
        <LuArrowRight
          aria-hidden="true"
          className="size-4 transition-transform group-hover:translate-x-0.5"
        />
      </Link>

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <Button
          aria-label={`Approve request from ${request.recipientName}`}
          className="w-full"
          disabled={isUpdating}
          onClick={() => onAction(request.id, "approve")}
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
          onClick={() => onAction(request.id, "reject")}
          size="sm"
          variant="destructive"
        >
          {pendingAction === "reject" ? (
            <LuLoaderCircle
              aria-hidden="true"
              className="size-4 animate-spin"
            />
          ) : (
            <LuX aria-hidden="true" className="size-4" />
          )}
          {pendingAction === "reject" ? "Rejecting..." : "Reject"}
        </Button>
      </div>
    </motion.article>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid gap-5" role="status" aria-live="polite">
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            className="min-h-[145px] animate-pulse rounded-card border border-border bg-surface p-5"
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
        <div className="h-[320px] animate-pulse rounded-card border border-border bg-surface" />
        <div className="h-[320px] animate-pulse rounded-card border border-border bg-surface" />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div
            className="h-[258px] animate-pulse rounded-card border border-border bg-surface"
            key={item}
          />
        ))}
      </div>

      <span className="sr-only">Loading volunteer dashboard...</span>
    </div>
  );
}

const CHART_TOOLTIP_STYLE = {
  background: "var(--color-surface)",
  border: "1px solid var(--color-border)",
  borderRadius: "12px",
  boxShadow: "var(--shadow-card)",
  color: "var(--color-text-primary)",
  fontSize: "12px",
};

export default function VolunteerDashboardPage() {
  const reduceMotion = useReducedMotion();
  const { data: session } = authClient.useSession();
  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [fundingTotal, setFundingTotal] = useState<number | null>(null);
  const [fundingError, setFundingError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [pendingActions, setPendingActions] = useState<
    Record<string, ActionName>
  >({});

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setIsLoading(true);
      setLoadError("");
      setFundingError("");

      const [requestsResult, fundingResult] = await Promise.allSettled([
        apiRequest<{ requests: DonationRequest[] }>("/api/donation-requests", {
          cache: "no-store",
        }),
        apiRequest<FundingSummaryResponse>("/api/funding/summary", {
          cache: "no-store",
        }),
      ]);

      if (!active) return;

      if (requestsResult.status === "fulfilled") {
        setRequests(
          Array.isArray(requestsResult.value.requests)
            ? requestsResult.value.requests
            : [],
        );
      } else {
        setLoadError(
          getErrorMessage(
            requestsResult.reason,
            "Could not load donation requests. Please try again.",
          ),
        );
      }

      if (fundingResult.status === "fulfilled") {
        const parsedTotal = parseFundingAmount(
          fundingResult.value.summary?.totalContributions,
        );

        if (parsedTotal === null) {
          setFundingTotal(null);
          setFundingError("Funding summary is unavailable.");
        } else {
          setFundingTotal(parsedTotal);
        }
      } else {
        setFundingTotal(null);
        setFundingError(
          getErrorMessage(
            fundingResult.reason,
            "Could not load total funding.",
          ),
        );
      }

      setIsLoading(false);
    }

    void loadDashboard();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  async function handleUpdateStatus(requestId: string, action: ActionName) {
    if (pendingActions[requestId]) return;
    setPendingActions((current) => ({ ...current, [requestId]: action }));

    try {
      const result = await apiRequest<{ request: DonationRequest }>(
        `/api/donation-requests/${encodeURIComponent(requestId)}/${action}`,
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
      setPendingActions((current) => {
        const next = { ...current };
        delete next[requestId];
        return next;
      });
    }
  }

  const pendingRequests = useMemo(
    () => requests.filter((request) => request.status === "pending"),
    [requests],
  );

  const completedCount = useMemo(
    () => requests.filter((request) => request.status === "done").length,
    [requests],
  );

  const districtsReached = useMemo(
    () =>
      new Set(
        requests
          .map((request) => request.district.trim())
          .filter((district) => district.length > 0),
      ).size,
    [requests],
  );

  const weeklyTrend = useMemo(() => buildWeeklyTrend(requests), [requests]);

  const statusDistribution = useMemo(
    () => buildStatusDistribution(requests),
    [requests],
  );

  const activeStatusDistribution = useMemo(
    () => statusDistribution.filter((item) => item.count > 0),
    [statusDistribution],
  );

  const hasWeeklyActivity = useMemo(
    () => weeklyTrend.some((point) => point.requests > 0),
    [weeklyTrend],
  );

  const recentRequests = useMemo(() => getRecentRequests(requests), [requests]);

  const firstName =
    session?.user?.name?.trim().split(/\s+/)[0] || "Volunteer";

  const metrics: Metric[] = [
    {
      label: "Open requests",
      value: pendingRequests.length.toLocaleString("en-US"),
      trend: "Need local attention",
      icon: LuClipboardList,
    },
    {
      label: "Completed requests",
      value: completedCount.toLocaleString("en-US"),
      trend: "Lives supported",
      icon: LuHeartHandshake,
    },
    {
      label: "Districts reached",
      value: districtsReached.toLocaleString("en-US"),
      trend: "Across communities",
      icon: LuMapPin,
    },
    {
      label: "Total funding",
      value: fundingTotal === null ? "—" : formatCurrency(fundingTotal),
      trend: fundingError || "Verified contributions",
      icon: LuHandCoins,
    },
  ];

  return (
    <motion.div
      animate={{ y: 0 }}
      className="grid gap-5 sm:gap-6"
      initial={reduceMotion ? false : { y: 8 }}
      transition={{ duration: reduceMotion ? 0 : 0.28, ease: "easeOut" }}
    >
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="auth-eyebrow">Volunteer workspace</p>
          <h1 className="font-display text-[clamp(1.75rem,3.2vw,2.35rem)] leading-tight">
            Thank you for showing up, {firstName}.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
            Keep your community close to the people who need a donor.
          </p>
        </div>
        <Link
          className="inline-flex min-h-9 shrink-0 items-center justify-center gap-2 rounded-button bg-primary px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
          href={ALL_REQUESTS_HREF}
        >
          Open workspace
          <LuArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </header>

      {loadError ? (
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
      ) : isLoading ? (
        <DashboardSkeleton />
      ) : (
        <>
          <section
            aria-label="Volunteer overview"
            className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4"
          >
            {metrics.map((metric, index) => (
              <MetricCard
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
            aria-label="Request charts"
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
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
                <div>
                  <p className="auth-eyebrow">Community requests</p>
                  <h2 className="font-display text-base font-bold tracking-tight text-text-primary">
                    Weekly request trend
                  </h2>
                </div>
                <span className="rounded-full border border-border bg-surface-muted px-2.5 py-1 text-[10px] font-semibold text-text-muted">
                  Last 4 weeks
                </span>
              </div>

              <div className="px-3 pb-4 pt-2">
                {!hasWeeklyActivity ? (
                  <InlineEmptyState
                    description="No requests were created in the last 4 weeks."
                    icon={LuChartColumn}
                    title="No recent request activity"
                  />
                ) : (
                  <div className="h-[230px] w-full">
                    <ResponsiveContainer height="100%" width="100%">
                      <BarChart
                        accessibilityLayer
                        data={weeklyTrend}
                        margin={{ top: 8, right: 10, bottom: 0, left: -18 }}
                      >
                        <CartesianGrid
                          stroke="var(--color-border)"
                          strokeDasharray="3 4"
                          vertical={false}
                        />
                        <XAxis
                          axisLine={false}
                          dataKey="label"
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
                            fill: "var(--color-surface-muted)",
                            opacity: 0.6,
                          }}
                          itemStyle={{ color: "var(--color-text-primary)" }}
                          labelFormatter={(label, payload) => {
                            const range = payload?.[0]?.payload?.range;
                            return typeof range === "string"
                              ? `${String(label)} · ${range}`
                              : String(label);
                          }}
                          labelStyle={{
                            color: "var(--color-text-muted)",
                            fontSize: 11,
                          }}
                        />
                        <Bar
                          animationDuration={reduceMotion ? 0 : 550}
                          dataKey="requests"
                          fill="var(--color-primary)"
                          isAnimationActive={!reduceMotion}
                          maxBarSize={56}
                          name="Requests"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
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
                  Request status distribution
                </h2>
              </div>

              <div className="px-5 pb-5 pt-1">
                {requests.length === 0 ? (
                  <InlineEmptyState
                    description="Status distribution will appear when requests are available."
                    icon={LuChartPie}
                    title="No status data yet"
                  />
                ) : (
                  <>
                    <div className="relative h-[220px] w-full">
                      <ResponsiveContainer height="100%" width="100%">
                        <PieChart accessibilityLayer>
                          <Tooltip
                            contentStyle={CHART_TOOLTIP_STYLE}
                            itemStyle={{ color: "var(--color-text-primary)" }}
                            labelStyle={{
                              color: "var(--color-text-muted)",
                              fontSize: 11,
                            }}
                          />
                          <Pie
                            animationDuration={reduceMotion ? 0 : 550}
                            data={activeStatusDistribution}
                            dataKey="count"
                            innerRadius={60}
                            isAnimationActive={!reduceMotion}
                            nameKey="label"
                            outerRadius={90}
                            paddingAngle={3}
                            stroke="none"
                          >
                            {activeStatusDistribution.map((entry) => (
                              <Cell fill={entry.color} key={entry.status} />
                            ))}
                          </Pie>
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 grid place-items-center">
                        <div className="text-center">
                          <strong className="block font-display text-2xl font-extrabold leading-none text-text-primary">
                            {requests.length.toLocaleString("en-US")}
                          </strong>
                          <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-text-muted">
                            requests
                          </span>
                        </div>
                      </div>
                    </div>

                    <ul className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-2">
                      {statusDistribution.map((item) => (
                        <li
                          className="inline-flex items-center gap-1.5 text-[11px] text-text-muted"
                          key={item.status}
                        >
                          <span
                            aria-hidden="true"
                            className="size-2 rounded-full"
                            style={{ background: item.color }}
                          />
                          {item.label}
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

          <section aria-labelledby="where-to-help-heading">
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <p className="auth-eyebrow">Community requests</p>
                <h2
                  className="font-display text-xl font-bold text-text-primary"
                  id="where-to-help-heading"
                >
                  Where you can help
                </h2>
              </div>
              <Link
                className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-primary-text hover:underline"
                href={ALL_REQUESTS_HREF}
              >
                View workspace
                <LuArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
            </div>

            {pendingRequests.length === 0 ? (
              <motion.div
                animate={{ y: 0 }}
                className="rounded-card border border-dashed border-border bg-surface px-6 py-12 text-center shadow-card"
                initial={reduceMotion ? false : { y: 8 }}
                role="status"
                transition={{
                  duration: reduceMotion ? 0 : 0.24,
                  ease: "easeOut",
                }}
              >
                <span className="mx-auto grid size-12 place-items-center rounded-full bg-primary-soft text-primary-text">
                  <LuDroplet aria-hidden="true" className="size-5" />
                </span>
                <h3 className="mt-4 text-base font-bold text-text-primary">
                  No pending requests
                </h3>
                <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-text-muted">
                  New pending donation requests will appear here for review.
                </p>
              </motion.div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {pendingRequests.slice(0, 3).map((request, index) => (
                  <RequestCard
                    index={index}
                    key={request.id}
                    onAction={(requestId, action) =>
                      void handleUpdateStatus(requestId, action)
                    }
                    pendingAction={pendingActions[request.id]}
                    reduceMotion={reduceMotion}
                    request={request}
                  />
                ))}
              </div>
            )}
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
                  <p className="auth-eyebrow">Latest updates</p>
                  <h2 className="font-display text-base font-bold tracking-tight text-text-primary">
                    Recent request activity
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
                {recentRequests.length === 0 ? (
                  <InlineEmptyState
                    compact
                    description="New requests and status updates will show up here."
                    icon={LuActivity}
                    title="No recent activity"
                  />
                ) : (
                  <div className="grid">
                    {recentRequests.map((request, index) => (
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
                            {formatShortDate(request.updatedAt)} ·{" "}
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
