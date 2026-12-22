"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import type { IconType } from "react-icons";
import {
  LuChevronLeft,
  LuChevronRight,
  LuCircleAlert,
  LuHandCoins,
  LuPrinter,
  LuSearch,
  LuWalletCards,
} from "react-icons/lu";
import { Button } from "@/components/ui/Button";
import { ApiRequestError, apiRequest } from "@/lib/api-client";

type Contribution = {
  id: string;
  name: string;
  date: string;
  amount: number;
};

type ApiContribution = {
  id?: unknown;
  contributorName?: unknown;
  amount?: unknown;
  fundedAt?: unknown;
};

type FundingHistoryResponse = {
  contributions?: ApiContribution[];
};

type FundingSummaryResponse = {
  summary?: {
    totalContributions?: unknown;
    supporterCount?: unknown;
  };
};

const PAGE_SIZE = 10;

function formatCurrency(amount: number): string {
  return `৳${amount.toLocaleString("en-US")}`;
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

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function parseApiAmount(value: unknown): number | null {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function toContribution(item: ApiContribution): Contribution | null {
  if (
    typeof item.id !== "string" ||
    typeof item.contributorName !== "string" ||
    typeof item.fundedAt !== "string"
  ) {
    return null;
  }

  const amount = parseApiAmount(item.amount);
  if (amount === null) return null;

  return {
    id: item.id,
    name: item.contributorName.trim() || "Supporter",
    date: item.fundedAt.slice(0, 10),
    amount,
  };
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiRequestError ? error.message : fallback;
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
    <div className="grid place-items-center gap-3 px-6 py-14 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-primary-soft text-primary-text">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <div>
        <h2 className="text-base font-bold text-text-primary">{title}</h2>
        <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-text-muted">
          {description}
        </p>
      </div>
      {action}
    </div>
  );
}

export default function DashboardFundingPage() {
  const reduceMotion = useReducedMotion();
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [summary, setSummary] = useState({
    totalContributions: 0,
    supporterCount: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadFundingData() {
      setIsLoading(true);
      setLoadError("");

      try {
        const [history, summaryResponse] = await Promise.all([
          apiRequest<FundingHistoryResponse>("/api/funding/history"),
          apiRequest<FundingSummaryResponse>("/api/funding/summary"),
        ]);

        if (!active) return;

        setContributions(
          (history.contributions ?? [])
            .map(toContribution)
            .filter((item): item is Contribution => item !== null),
        );

        const total = parseApiAmount(
          summaryResponse.summary?.totalContributions,
        );
        const count = summaryResponse.summary?.supporterCount;
        setSummary({
          totalContributions: total ?? 0,
          supporterCount:
            typeof count === "number" && Number.isFinite(count) && count >= 0
              ? count
              : 0,
        });
        setPage(1);
      } catch (error) {
        if (!active) return;
        setLoadError(
          getErrorMessage(
            error,
            "Could not load funding records. Please try again.",
          ),
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadFundingData();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const filteredContributions = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    if (!normalizedQuery) return contributions;

    return contributions.filter((item) =>
      item.name.toLowerCase().includes(normalizedQuery),
    );
  }, [contributions, query]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredContributions.length / PAGE_SIZE),
  );
  const currentPage = Math.min(page, totalPages);
  const pageItems = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredContributions.slice(start, start + PAGE_SIZE);
  }, [currentPage, filteredContributions]);

  const containerVariants: Variants = {
    hidden: {},
    visible: {
      transition: { staggerChildren: reduceMotion ? 0 : 0.07 },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: reduceMotion ? 1 : 0, y: reduceMotion ? 0 : 14 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: reduceMotion ? 0 : 0.4, ease: "easeOut" },
    },
  };

  const hoverLift = reduceMotion
    ? undefined
    : { y: -3, transition: { duration: 0.18, ease: "easeOut" as const } };

  function handleSearchChange(value: string) {
    setQuery(value);
    setPage(1);
  }

  return (
    <motion.div
      animate="visible"
      className="grid gap-6"
      initial="hidden"
      variants={containerVariants}
    >
      <motion.header
        className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        variants={itemVariants}
      >
        <div>
          <p className="auth-eyebrow">Community support</p>
          <h1 className="font-display text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight">
            Funding records
          </h1>
          <p className="mt-2 max-w-[630px] text-sm leading-relaxed text-text-muted">
            See the verified contributions that support community outreach and
            care across Bangladesh.
          </p>
        </div>
      </motion.header>

      {isLoading ? (
        <motion.div
          aria-live="polite"
          className="grid gap-5"
          role="status"
          variants={itemVariants}
        >
          <div className="flex items-center gap-4 rounded-card border border-border bg-surface p-5 shadow-card sm:gap-5 sm:p-6">
            <div className="size-12 flex-none animate-pulse rounded-2xl bg-secondary sm:size-14" />
            <div className="grid min-w-0 flex-1 gap-2.5">
              <div className="h-3 w-28 animate-pulse rounded-full bg-secondary" />
              <div className="h-8 w-40 max-w-full animate-pulse rounded-lg bg-secondary" />
              <div className="h-3 w-52 max-w-full animate-pulse rounded-full bg-secondary" />
            </div>
            <div className="grid shrink-0 justify-items-end gap-2">
              <div className="h-7 w-10 animate-pulse rounded-lg bg-secondary" />
              <div className="h-3 w-14 animate-pulse rounded-full bg-secondary" />
            </div>
          </div>

          <div className="grid gap-3">
            <div className="h-[42px] w-full animate-pulse rounded-control bg-secondary sm:w-[min(380px,100%)]" />
            <div className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
              <div className="h-10 animate-pulse bg-secondary/70" />
              {[0, 1, 2, 3, 4].map((row) => (
                <div
                  className="flex items-center gap-4 border-t border-border px-5 py-4"
                  key={row}
                >
                  <div className="size-9 flex-none animate-pulse rounded-full bg-secondary" />
                  <div className="h-3 w-36 max-w-full animate-pulse rounded-full bg-secondary" />
                  <div className="ml-auto h-3 w-20 flex-none animate-pulse rounded-full bg-secondary" />
                </div>
              ))}
            </div>
          </div>
          <span className="sr-only">Loading funding records...</span>
        </motion.div>
      ) : loadError ? (
        <motion.div
          className="rounded-card border border-border bg-surface px-6 py-12 text-center shadow-card"
          role="alert"
          variants={itemVariants}
        >
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-primary-soft text-error">
            <LuCircleAlert aria-hidden="true" className="size-6" />
          </span>
          <h2 className="mt-4 text-lg font-bold text-text-primary">
            Could not load funding records
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-text-muted">
            {loadError}
          </p>
          <Button
            className="mt-5"
            onClick={() => setReloadKey((value) => value + 1)}
            variant="outline"
          >
            Try again
          </Button>
        </motion.div>
      ) : (
        <>
          <motion.section
            aria-label="Funding summary"
            className="flex items-center gap-4 rounded-card border border-border bg-surface p-5 shadow-card transition-shadow hover:shadow-lg sm:gap-5 sm:p-6"
            variants={itemVariants}
            whileHover={hoverLift}
          >
            <span className="grid size-12 flex-none place-items-center rounded-2xl bg-accent-soft text-accent-foreground sm:size-14">
              <LuWalletCards aria-hidden="true" className="size-6" />
            </span>
            <div className="grid min-w-0 gap-1">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-text-muted">
                Visible contributions
              </span>
              <strong className="font-display text-2xl font-extrabold tracking-[-0.03em] text-text-primary sm:text-3xl">
                {formatCurrency(summary.totalContributions)}
              </strong>
              <small className="text-xs text-text-muted">
                Verified SSLCommerz contributions only.
              </small>
            </div>
            <div className="ml-auto grid shrink-0 justify-items-end gap-1 text-right">
              <strong className="font-display text-xl font-extrabold text-text-primary sm:text-2xl">
                {summary.supporterCount}
              </strong>
              <span className="text-[11px] font-medium text-text-muted">
                records
              </span>
            </div>
          </motion.section>

          <motion.div
            className="flex flex-col gap-3 sm:flex-row sm:items-center"
            variants={itemVariants}
          >
            <label className="flex min-h-[42px] w-full items-center gap-2.5 rounded-control border border-input bg-surface px-3 transition focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/15 sm:w-[min(380px,100%)]">
              <LuSearch
                aria-hidden="true"
                className="size-4 flex-none text-text-muted"
              />
              <input
                aria-label="Search contributions"
                className="w-full min-w-0 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted"
                onChange={(event) => handleSearchChange(event.target.value)}
                placeholder="Search supporter"
                type="search"
                value={query}
              />
            </label>
            <span className="text-xs font-medium text-text-muted sm:ml-auto">
              {filteredContributions.length} records
            </span>
          </motion.div>

          <motion.div
            className="overflow-hidden rounded-card border border-border bg-surface shadow-card transition-shadow hover:shadow-lg"
            variants={itemVariants}
            whileHover={
              reduceMotion
                ? undefined
                : { y: -2, transition: { duration: 0.18, ease: "easeOut" } }
            }
          >
            {contributions.length === 0 ? (
              <EmptyState
                description="Verified contributions will appear here once a payment has been completed."
                icon={LuHandCoins}
                title="No contributions yet"
              />
            ) : filteredContributions.length === 0 ? (
              <EmptyState
                action={
                  <Button
                    onClick={() => handleSearchChange("")}
                    size="sm"
                    variant="outline"
                  >
                    Clear search
                  </Button>
                }
                description={`No records match "${query.trim()}". Try a different supporter name.`}
                icon={LuSearch}
                title="No matching supporters"
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left">
                  <thead>
                    <tr className="bg-surface-muted/70">
                      {["Supporter", "Date", "Amount", "Receipt"].map(
                        (heading) => (
                          <th
                            className="whitespace-nowrap px-4 py-3.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-text-muted sm:px-5"
                            key={heading}
                            scope="col"
                          >
                            {heading}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {pageItems.map((item, index) => (
                      <motion.tr
                        animate={{ opacity: 1 }}
                        className="border-t border-border transition-colors hover:bg-primary/[0.03]"
                        initial={
                          reduceMotion ? false : { opacity: 0 }
                        }
                        key={item.id}
                        transition={{
                          duration: reduceMotion ? 0 : 0.2,
                          delay: reduceMotion ? 0 : index * 0.025,
                        }}
                      >
                        <td className="whitespace-nowrap px-4 py-4 align-middle sm:px-5">
                          <span className="flex items-center gap-3">
                            <span className="grid size-9 flex-none place-items-center rounded-full border border-primary/15 bg-primary-soft text-[11px] font-extrabold text-primary-text">
                              {getInitials(item.name)}
                            </span>
                            <span className="text-sm font-semibold text-text-primary">
                              {item.name}
                            </span>
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 align-middle text-sm text-text-muted sm:px-5">
                          {formatDate(item.date)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 align-middle text-sm font-bold text-text-primary sm:px-5">
                          {formatCurrency(item.amount)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 align-middle sm:px-5">
                          <Button
                            aria-label={`Print record for ${item.name}`}
                            size="sm"
                            title="Printing is not available yet"
                            variant="outline"
                          >
                            <LuPrinter
                              aria-hidden="true"
                              className="size-3.5"
                            />
                            Print record
                          </Button>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>

          {filteredContributions.length > 0 ? (
            <motion.nav
              aria-label="Pagination"
              className="flex items-center justify-end gap-3 pt-1 text-xs text-text-muted"
              variants={itemVariants}
            >
              <Button
                aria-label="Previous page"
                className="px-2.5"
                disabled={currentPage === 1}
                onClick={() => setPage(Math.max(1, currentPage - 1))}
                size="sm"
                variant="outline"
              >
                <LuChevronLeft aria-hidden="true" className="size-4" />
              </Button>
              <span>
                Page{" "}
                <strong className="font-bold text-text-primary">
                  {currentPage}
                </strong>{" "}
                of{" "}
                <strong className="font-bold text-text-primary">
                  {totalPages}
                </strong>
              </span>
              <Button
                aria-label="Next page"
                className="px-2.5"
                disabled={currentPage === totalPages}
                onClick={() =>
                  setPage(Math.min(totalPages, currentPage + 1))
                }
                size="sm"
                variant="outline"
              >
                <LuChevronRight aria-hidden="true" className="size-4" />
              </Button>
            </motion.nav>
          ) : null}
        </>
      )}
    </motion.div>
  );
}
