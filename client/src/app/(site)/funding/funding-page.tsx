"use client";

import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { toast } from "sonner";
import {
  LuChevronLeft,
  LuChevronRight,
  LuCircleDollarSign,
  LuHandHeart,
  LuHeartHandshake,
  LuLoaderCircle,
  LuShieldCheck,
  LuUsers,
} from "react-icons/lu";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Input } from "@/components/ui/Input";
import { apiRequest, getApiUrl } from "@/lib/api-client";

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

type InitiateFundingResponse = {
  checkout?: {
    redirectUrl?: unknown;
    mode?: unknown;
  };
};

type MockCheckout = {
  amount: string;
  tranId: string;
};

const PAGE_SIZE = 10;
const quickAmounts = [500, 1000, 2000, 5000];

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
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function parseAmountInput(value: string): number | null {
  const normalized = value.trim();
  if (!/^\d+$/.test(normalized)) return null;

  const parsed = Number(normalized);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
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

function openMockCallback(path: string, tranId: string) {
  const url = getApiUrl(path);
  url.searchParams.set("tran_id", tranId);
  window.location.assign(url.toString());
}

function subscribeToLocation(callback: () => void) {
  window.addEventListener("popstate", callback);
  return () => window.removeEventListener("popstate", callback);
}

function getLocationSearch() {
  return typeof window === "undefined" ? "" : window.location.search;
}

function getServerLocationSearch() {
  return "";
}

export function FundingPage() {
  const reduceMotion = useReducedMotion();
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [summary, setSummary] = useState({
    totalContributions: 0,
    supporterCount: 0,
  });
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [dataError, setDataError] = useState("");
  const [page, setPage] = useState(1);

  const [amount, setAmount] = useState("");
  const [touched, setTouched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const search = useSyncExternalStore(
    subscribeToLocation,
    getLocationSearch,
    getServerLocationSearch,
  );
  const mockCheckout = useMemo<MockCheckout | null>(() => {
    const params = new URLSearchParams(search);
    if (params.get("payment") !== "mock_checkout") return null;

    const tranId = params.get("tran_id") ?? "";
    return tranId ? { tranId, amount: params.get("amount") ?? "" } : null;
  }, [search]);

  useEffect(() => {
    let active = true;

    async function loadFundingData() {
      setIsLoadingData(true);
      setDataError("");

      try {
        const [history, summaryResponse] = await Promise.all([
          apiRequest<FundingHistoryResponse>("api/funding/history"),
          apiRequest<FundingSummaryResponse>("api/funding/summary"),
        ]);

        if (!active) return;

        setContributions(
          (history.contributions ?? [])
            .map(toContribution)
            .filter((item): item is Contribution => item !== null),
        );

        const total = parseApiAmount(summaryResponse.summary?.totalContributions);
        const count = summaryResponse.summary?.supporterCount;
        setSummary({
          totalContributions: total ?? 0,
          supporterCount:
            typeof count === "number" && Number.isFinite(count) && count >= 0
              ? count
              : 0,
        });
      } catch (error) {
        if (!active) return;
        setDataError(
          error instanceof Error
            ? error.message
            : "Could not load funding data.",
        );
      } finally {
        if (active) setIsLoadingData(false);
      }
    }

    void loadFundingData();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const status = new URLSearchParams(search).get("payment");

    if (status === "success") {
      toast.success("Your contribution was verified. Thank you!");
    } else if (status === "failed") {
      toast.error("The payment was not completed. Please try again.");
    } else if (status === "canceled") {
      toast.info("Payment canceled. No contribution was recorded.");
    } else if (status === "invalid") {
      toast.error("The payment could not be verified. No contribution was recorded.");
    } else if (status === "mock_checkout") {
      toast.info("Local mock checkout opened. No verified contribution will be recorded.");
    } else if (status === "mock-success") {
      toast.success("Mock success simulated. No verified contribution was recorded.");
    } else if (status === "mock-failed") {
      toast.error("Mock failure simulated. No contribution was recorded.");
    } else if (status === "mock-canceled") {
      toast.info("Mock cancellation simulated. No contribution was recorded.");
    }
  }, [search]);

  const totalPages = Math.max(1, Math.ceil(contributions.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return contributions.slice(start, start + PAGE_SIZE);
  }, [contributions, currentPage]);

  const parsedAmount = parseAmountInput(amount);
  const mockAmount = mockCheckout ? parseAmountInput(mockCheckout.amount) : null;
  const amountError =
    touched && parsedAmount === null
      ? "Enter a whole BDT amount greater than 0."
      : "";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched(true);

    if (parsedAmount === null || isSubmitting) return;

    setIsSubmitting(true);

    try {
      const response = await apiRequest<InitiateFundingResponse>(
        "api/funding/initiate",
        {
          body: JSON.stringify({ amount: parsedAmount }),
          headers: { "content-type": "application/json" },
          method: "POST",
        },
      );

      const redirectUrl = response.checkout?.redirectUrl;
      if (typeof redirectUrl !== "string" || !redirectUrl.trim()) {
        throw new Error("The payment provider did not return a checkout URL.");
      }

      const checkoutUrl = new URL(redirectUrl);
      if (
        checkoutUrl.protocol !== "https:" &&
        checkoutUrl.protocol !== "http:"
      ) {
        throw new Error("The payment provider returned an invalid checkout URL.");
      }

      toast.success(
        response.checkout?.mode === "mock"
          ? "Redirecting to local mock checkout..."
          : "Redirecting to SSLCommerz...",
      );
      window.location.assign(checkoutUrl.toString());
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not start the payment. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleMockCallback(path: string) {
    if (!mockCheckout) return;

    try {
      openMockCallback(path, mockCheckout.tranId);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Could not open the local mock callback.",
      );
    }
  }

  const headerVariants: Variants = {
    hidden: { opacity: reduceMotion ? 1 : 0, y: reduceMotion ? 0 : 14 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: reduceMotion ? 0 : 0.45, ease: "easeOut" },
    },
  };

  return (
    <main className="min-w-0 bg-canvas">
      <section className="relative isolate overflow-hidden border-b border-border/70 bg-[radial-gradient(ellipse_80%_60%_at_10%_0%,var(--hero-red-glow),transparent_60%),radial-gradient(ellipse_60%_50%_at_90%_10%,var(--hero-teal-glow),transparent_60%)]">
        <Container className="py-14 sm:py-16 lg:py-20" size="content">
          <motion.div
            animate="visible"
            className="grid gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-end"
            initial="hidden"
            variants={{
              hidden: {},
              visible: {
                transition: { staggerChildren: reduceMotion ? 0 : 0.08 },
              },
            }}
          >
            <motion.div variants={headerVariants}>
              <p className="m-0 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-soft px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary-text">
                <LuHeartHandshake aria-hidden="true" className="size-3.5" />
                Keep care moving
              </p>
              <h1 className="mt-5 max-w-[760px] text-[clamp(2.2rem,5.5vw,4rem)] font-extrabold leading-[1.05] tracking-[-0.03em] text-text-primary">
                Fund the{" "}
                <span className="text-primary-text">connection</span>
              </h1>
              <p className="mt-4 max-w-[640px] text-[15px] leading-[1.85] text-text-muted sm:text-base">
                Your support helps keep community outreach, donor education, and
                request coordination within reach for people across Bangladesh.
              </p>

              <div className="mt-7 flex flex-wrap gap-3 text-sm text-text-muted">
                <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/80 px-3 py-2">
                  <LuShieldCheck
                    aria-hidden="true"
                    className="size-4 text-primary-text"
                  />
                  Verified records only
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/80 px-3 py-2">
                  <LuHandHeart
                    aria-hidden="true"
                    className="size-4 text-primary-text"
                  />
                  SSLCommerz Sandbox
                </span>
              </div>
            </motion.div>

            <motion.div
              className="grid gap-4 sm:grid-cols-2"
              variants={headerVariants}
            >
              <Card className="p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="m-0 text-[11px] font-extrabold uppercase tracking-[0.14em] text-text-muted">
                      Total community contributions
                    </p>
                    <p className="mt-3 text-3xl font-extrabold tracking-[-0.03em] text-text-primary sm:text-4xl">
                      {isLoadingData
                        ? "—"
                        : formatCurrency(summary.totalContributions)}
                    </p>
                  </div>
                  <span className="grid size-11 flex-none place-items-center rounded-2xl bg-primary-soft text-primary-text">
                    <LuCircleDollarSign aria-hidden="true" className="size-5" />
                  </span>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-text-muted">
                  {dataError || "Completed SSLCommerz contributions only."}
                </p>
              </Card>

              <Card className="p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="m-0 text-[11px] font-extrabold uppercase tracking-[0.14em] text-text-muted">
                      Kind supporters
                    </p>
                    <p className="mt-3 text-3xl font-extrabold tracking-[-0.03em] text-text-primary sm:text-4xl">
                      {isLoadingData ? "—" : summary.supporterCount}
                    </p>
                  </div>
                  <span className="grid size-11 flex-none place-items-center rounded-2xl bg-accent-soft text-accent">
                    <LuUsers aria-hidden="true" className="size-5" />
                  </span>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-text-muted">
                  People who chose to support the community through Rokto Setu.
                </p>
              </Card>
            </motion.div>
          </motion.div>
        </Container>
      </section>

      <Container className="py-10 sm:py-14" size="content">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:items-start">
          <Card className="p-6 sm:p-7">
            <p className="m-0 text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary-text">
              Give a fund
            </p>
            <h2 className="mt-3 text-2xl font-bold tracking-[-0.02em] text-text-primary">
              Support the mission
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-text-muted">
              Choose an amount to continue to SSLCommerz. Your name and email
              come from your signed-in account.
            </p>

            <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
              <div className="grid gap-2">
                <Input
                  error={amountError}
                  icon={<LuCircleDollarSign aria-hidden="true" />}
                  inputMode="numeric"
                  label="Amount (BDT)"
                  min={1}
                  name="amount"
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder="Enter amount"
                  required
                  step={1}
                  type="number"
                  value={amount}
                />
                <div className="flex flex-wrap gap-2">
                  {quickAmounts.map((value) => {
                    const isActive = amount === String(value);
                    return (
                      <button
                        key={value}
                        aria-pressed={isActive}
                        className={[
                          "inline-flex min-h-9 items-center rounded-full border px-3 text-xs font-bold transition-colors",
                          isActive
                            ? "border-primary/30 bg-primary-soft text-primary-text"
                            : "border-border bg-surface text-text-muted hover:bg-secondary hover:text-text-primary",
                        ].join(" ")}
                        onClick={() => setAmount(String(value))}
                        type="button"
                      >
                        {formatCurrency(value)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-2 rounded-[16px] border border-border bg-secondary/50 px-4 py-3 text-sm leading-relaxed text-text-muted">
                <p className="m-0 flex items-start gap-2">
                  <LuShieldCheck
                    aria-hidden="true"
                    className="mt-0.5 size-4 flex-none text-primary-text"
                  />
                  <span>
                    <span className="font-semibold text-text-primary">
                      Verified payments only.
                    </span>{" "}
                    A contribution is recorded only after SSLCommerz confirms it
                    on the server.
                  </span>
                </p>
              </div>

              <Button
                className="mt-1 w-full"
                disabled={isSubmitting}
                size="lg"
                type="submit"
              >
                {isSubmitting ? (
                  <LuLoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin"
                  />
                ) : (
                  <LuHeartHandshake aria-hidden="true" className="size-4" />
                )}
                {isSubmitting ? "Starting payment..." : "Pay Now"}
              </Button>
            </form>

            {mockCheckout ? (
              <div className="mt-5 rounded-[16px] border border-primary/30 bg-primary-soft/60 p-4">
                <p className="m-0 flex items-center gap-2 text-sm font-bold text-text-primary">
                  <LuShieldCheck
                    aria-hidden="true"
                    className="size-4 text-primary-text"
                  />
                  Local mock checkout
                </p>
                <p className="mt-2 break-all text-xs leading-relaxed text-text-muted">
                  Amount {mockAmount === null ? "—" : formatCurrency(mockAmount)}
                  <span className="mx-2 text-border">•</span>
                  Token {mockCheckout.tranId.slice(0, 18)}…
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    onClick={() => handleMockCallback("api/funding/mock/success")}
                    size="sm"
                    type="button"
                  >
                    Simulate success
                  </Button>
                  <Button
                    onClick={() => handleMockCallback("api/funding/mock/fail")}
                    size="sm"
                    type="button"
                    variant="secondary"
                  >
                    Simulate failure
                  </Button>
                  <Button
                    onClick={() => handleMockCallback("api/funding/mock/cancel")}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    Simulate cancellation
                  </Button>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-text-muted">
                  Mock outcomes are labeled clearly and never create a verified
                  contribution.
                </p>
              </div>
            ) : null}
          </Card>

          <Card className="overflow-hidden p-0">
            <div className="flex flex-col gap-3 border-b border-border px-6 py-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="m-0 text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary-text">
                  Community generosity
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-[-0.02em] text-text-primary">
                  Recent contributions
                </h2>
                <p className="mt-1 text-sm text-text-muted">
                  A record of people supporting Rokto Setu.
                </p>
              </div>
              <span className="inline-flex w-fit items-center rounded-full border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-text-muted">
                {contributions.length} records
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-surface-muted/60 text-[11px] font-extrabold uppercase tracking-[0.12em] text-text-muted">
                    <th className="px-6 py-3 font-extrabold" scope="col">
                      Supporter
                    </th>
                    <th className="px-6 py-3 font-extrabold" scope="col">
                      Date
                    </th>
                    <th className="px-6 py-3 text-right font-extrabold" scope="col">
                      Contribution
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.length === 0 ? (
                    <tr>
                      <td
                        className="px-6 py-10 text-center text-sm text-text-muted"
                        colSpan={3}
                      >
                        {isLoadingData
                          ? "Loading verified contributions..."
                          : "No verified contributions yet."}
                      </td>
                    </tr>
                  ) : (
                    pageItems.map((item) => (
                      <tr
                        className="border-b border-border/70 last:border-b-0"
                        key={item.id}
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <span
                              aria-hidden="true"
                              className="grid size-9 flex-none place-items-center rounded-full bg-primary-soft text-[11px] font-extrabold text-primary-text"
                            >
                              {getInitials(item.name)}
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold text-text-primary">
                                {item.name}
                              </span>
                              <span className="block text-xs text-text-muted">
                                Verified supporter
                              </span>
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-text-muted">
                          {formatDate(item.date)}
                        </td>
                        <td className="px-6 py-4 text-right text-sm font-bold text-text-primary">
                          {formatCurrency(item.amount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-border px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="m-0 text-sm text-text-muted">
                Page <span className="font-semibold text-text-primary">{currentPage}</span>{" "}
                of <span className="font-semibold text-text-primary">{totalPages}</span>
              </p>
              <div className="flex items-center gap-2">
                <Button
                  aria-label="Previous page"
                  disabled={currentPage === 1}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  size="sm"
                  variant="outline"
                >
                  <LuChevronLeft aria-hidden="true" className="size-4" />
                  Previous
                </Button>
                <Button
                  aria-label="Next page"
                  disabled={currentPage === totalPages}
                  onClick={() =>
                    setPage((value) => Math.min(totalPages, value + 1))
                  }
                  size="sm"
                  variant="outline"
                >
                  Next
                  <LuChevronRight aria-hidden="true" className="size-4" />
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </Container>
    </main>
  );
}
