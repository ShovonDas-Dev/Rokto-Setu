"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import {
  LuArrowLeft,
  LuCalendarDays,
  LuCircleAlert,
  LuClock,
  LuDroplet,
  LuHandHelping,
  LuHeartHandshake,
  LuHospital,
  LuInbox,
  LuLoaderCircle,
  LuMapPin,
  LuMessageSquareText,
  LuRefreshCw,
  LuX,
} from "react-icons/lu";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { authClient } from "@/lib/auth-client";
import { ApiRequestError, apiRequest } from "@/lib/api-client";
import type {
  DonationRequest,
  DonationRequestStatus,
} from "@/types/donation-request";

type RequestDetailsProps = {
  requestId: string;
};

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
  approved: "border-accent/30 bg-accent-soft text-accent-foreground",
  rejected: "border-error/30 bg-primary-soft text-error",
};

const RESPONSE_STATUSES = new Set<DonationRequestStatus>(["pending", "approved"]);

function canRespondToRequest(request: DonationRequest): boolean {
  return RESPONSE_STATUSES.has(request.status);
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiRequestError ? error.message : fallback;
}

function formatDonationDate(date: string): string {
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;

  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(parsed);
}

function formatPostedDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;

  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(parsed);
}

function StatusBadge({ status }: { status: DonationRequestStatus }) {
  return (
    <span
      className={[
        "inline-flex whitespace-nowrap rounded-full border px-3 py-1 text-xs font-bold",
        STATUS_CLASSES[status],
      ].join(" ")}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

function DetailRow({
  icon,
  label,
  value,
  wide = false,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  wide?: boolean;
}) {
  return (
    <div
      className={[
        "rounded-control border border-border bg-surface-muted/60 p-3.5",
        wide ? "sm:col-span-2" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <dt className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.1em] text-text-muted">
        <span aria-hidden="true" className="text-primary-text [&>svg]:size-3.5">
          {icon}
        </span>
        {label}
      </dt>
      <dd className="m-0 mt-1.5 text-sm font-semibold leading-snug text-text-primary">
        {value}
      </dd>
    </div>
  );
}

function DetailsSkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-6">
      <div className="h-5 w-36 animate-pulse rounded-full bg-secondary" />
      <div className="h-10 w-full max-w-md animate-pulse rounded-control bg-secondary" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="h-[440px] animate-pulse rounded-card bg-secondary" />
        <div className="h-[320px] animate-pulse rounded-card bg-secondary" />
      </div>
      <span className="sr-only">Loading donation request...</span>
    </div>
  );
}

function CenteredState({
  action,
  icon,
  message,
  title,
}: {
  action?: ReactNode;
  icon: ReactNode;
  message: string;
  title: string;
}) {
  return (
    <div className="rounded-card border border-border bg-surface px-6 py-14 text-center shadow-card">
      <span className="mx-auto grid size-14 place-items-center rounded-full bg-primary-soft text-primary-text">
        {icon}
      </span>
      <h1 className="m-0 mt-4 text-xl font-bold text-text-primary">{title}</h1>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-text-muted">
        {message}
      </p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function RequestDetails({ requestId }: RequestDetailsProps) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { data: session, isPending: isSessionPending } = authClient.useSession();
  const user = session?.user;
  const isSignedIn = Boolean(user);

  const [request, setRequest] = useState<DonationRequest | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [confirmRequestId, setConfirmRequestId] = useState<string | null>(null);
  const [isSubmittingResponse, setIsSubmittingResponse] = useState(false);
  const [responseState, setResponseState] = useState<{
    requestId: string;
    hasResponded: boolean;
  } | null>(null);

  const isConfirmOpen = confirmRequestId === requestId;
  const hasResponded =
    responseState?.requestId === requestId && responseState.hasResponded;

  useEffect(() => {
    if (!isSessionPending && !isSignedIn) {
      router.replace("/login");
    }
  }, [isSessionPending, isSignedIn, router]);

  const fetchRequest = useCallback(
    () =>
      apiRequest<{ request: DonationRequest }>(
        `/api/donation-requests/${requestId}`,
      ),
    [requestId],
  );

  useEffect(() => {
    if (!isSignedIn) return;

    let active = true;

    fetchRequest()
      .then((result) => {
        if (!active) return;
        setRequest(result.request);
        setLoadError("");
        setNotFound(false);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiRequestError && error.status === 404) {
          setNotFound(true);
          setLoadError("");
          return;
        }
        setLoadError(
          getErrorMessage(
            error,
            "Could not load this donation request. Please try again.",
          ),
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchRequest, isSignedIn]);

  useEffect(() => {
    if (!isSignedIn || user?.role !== "donor") return;

    let active = true;

    apiRequest<{ responses: { requestId: string }[] }>(
      "/api/donation-responses/my",
    )
      .then((result) => {
        if (active) {
          setResponseState({
            requestId,
            hasResponded: result.responses.some(
              (item) => item.requestId === requestId,
            ),
          });
        }
      })
      .catch(() => {
        // The POST endpoint still enforces duplicate prevention.
      });

    return () => {
      active = false;
    };
  }, [isSignedIn, requestId, user?.role]);

  useEffect(() => {
    if (!isConfirmOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSubmittingResponse) {
        setConfirmRequestId(null);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isConfirmOpen, isSubmittingResponse]);

  function handleRetry() {
    setIsLoading(true);
    setLoadError("");
    setNotFound(false);

    fetchRequest()
      .then((result) => {
        setRequest(result.request);
        setLoadError("");
        setNotFound(false);
      })
      .catch((error: unknown) => {
        if (error instanceof ApiRequestError && error.status === 404) {
          setNotFound(true);
          setLoadError("");
          return;
        }
        setLoadError(
          getErrorMessage(
            error,
            "Could not load this donation request. Please try again.",
          ),
        );
      })
      .finally(() => setIsLoading(false));
  }

  const isOwnRequest = Boolean(
    request && user?.id && request.requesterUserId && user.id === request.requesterUserId,
  );
  const canDonate = Boolean(
    request && canRespondToRequest(request) && !isOwnRequest && !hasResponded,
  );
  const donateDisabledReason = isOwnRequest
    ? "You cannot donate to your own request."
    : hasResponded
      ? "You have already responded to this request."
      : request && !canRespondToRequest(request)
        ? "This request is not open for responses."
        : "";

  function closeConfirm() {
    if (!isSubmittingResponse) setConfirmRequestId(null);
  }

  async function handleDonateSubmit() {
    if (!request || isSubmittingResponse || hasResponded) return;

    setIsSubmittingResponse(true);

    try {
      await apiRequest<{ response: { id: string } }>("/api/donation-responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: request.id }),
      });

      setResponseState({ requestId, hasResponded: true });
      setConfirmRequestId(null);
      toast.success("Your donation response has been submitted.");
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 409) {
        setResponseState({ requestId, hasResponded: true });
        setConfirmRequestId(null);
      }

      toast.error(
        getErrorMessage(error, "Could not submit your donation response."),
      );
    } finally {
      setIsSubmittingResponse(false);
    }
  }

  const backLink = (
    <Link
      className="inline-flex items-center gap-2 text-sm font-semibold text-text-muted transition-colors hover:text-primary-text"
      href="/donation-requests"
    >
      <LuArrowLeft aria-hidden="true" className="size-4" />
      Back to requests
    </Link>
  );

  const headerVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        delayChildren: reduceMotion ? 0 : 0.05,
        staggerChildren: reduceMotion ? 0 : 0.08,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: {
      opacity: reduceMotion ? 1 : 0,
      y: reduceMotion ? 0 : 16,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: reduceMotion ? 0 : 0.5, ease: "easeOut" },
    },
  };

  const cardVariants: Variants = {
    hidden: {
      opacity: reduceMotion ? 1 : 0,
      y: reduceMotion ? 0 : 22,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: reduceMotion ? 0 : 0.5, ease: "easeOut" },
    },
  };

  let content: ReactNode;

  if (isSessionPending || (isSignedIn && isLoading)) {
    content = <DetailsSkeleton />;
  } else if (!isSignedIn) {
    content = (
      <CenteredState
        action={
          <Link
            className="inline-flex min-h-[42px] items-center justify-center rounded-button bg-primary px-5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
            href="/login"
          >
            Go to login
          </Link>
        }
        icon={<LuDroplet aria-hidden="true" className="size-6" />}
        message="You need to be signed in to view the full details of a donation request. Redirecting to sign-in..."
        title="Sign in to view this request"
      />
    );
  } else if (notFound) {
    content = (
      <CenteredState
        action={
          <Link
            className="inline-flex min-h-[42px] items-center justify-center rounded-button bg-primary px-5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
            href="/donation-requests"
          >
            Back to requests
          </Link>
        }
        icon={<LuInbox aria-hidden="true" className="size-6" />}
        message="This donation request does not exist or is no longer available."
        title="Request not found"
      />
    );
  } else if (loadError) {
    content = (
      <div
        className="rounded-card border border-border bg-surface px-6 py-12 text-center shadow-card"
        role="alert"
      >
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-primary-soft text-error">
          <LuCircleAlert aria-hidden="true" className="size-6" />
        </span>
        <h1 className="m-0 mt-4 text-xl font-bold text-text-primary">
          Could not load this request
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-text-muted">
          {loadError}
        </p>
        <Button className="mt-5" onClick={handleRetry} variant="outline">
          <LuRefreshCw aria-hidden="true" className="size-4" />
          Try again
        </Button>
      </div>
    );
  } else if (request) {
    content = (
      <>
        <motion.div
          animate="visible"
          className="max-w-3xl"
          initial="hidden"
          variants={headerVariants}
        >
          <motion.p
            className="m-0 mb-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary-text"
            variants={itemVariants}
          >
            Donation request
          </motion.p>
          <motion.div
            className="flex flex-wrap items-center gap-3"
            variants={itemVariants}
          >
            <h1 className="m-0 font-display text-[clamp(1.75rem,3.2vw,2.5rem)]">
              {request.recipientName}
            </h1>
            <StatusBadge status={request.status} />
          </motion.div>
          <motion.p
            className="m-0 mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-text-muted"
            variants={itemVariants}
          >
            <span className="inline-flex items-center gap-1.5">
              <LuHospital aria-hidden="true" className="size-4" />
              {request.hospitalName}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <LuMapPin aria-hidden="true" className="size-4" />
              {request.upazila}, {request.district}
            </span>
          </motion.p>
        </motion.div>

        <motion.div
          animate="visible"
          className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]"
          initial="hidden"
          variants={headerVariants}
        >
          <motion.section
            className="rounded-card border border-border bg-surface p-6 shadow-card"
            variants={cardVariants}
          >
            <h2 className="m-0 text-lg font-bold text-text-primary">
              Request details
            </h2>

            <dl className="m-0 mt-5 grid gap-4 sm:grid-cols-2">
              <DetailRow
                icon={<LuDroplet />}
                label="Blood group"
                value={request.bloodGroup}
              />
              <DetailRow
                icon={<LuHospital />}
                label="Hospital name"
                value={request.hospitalName}
              />
              <DetailRow
                icon={<LuCalendarDays />}
                label="Donation date"
                value={formatDonationDate(request.donationDate)}
              />
              <DetailRow
                icon={<LuClock />}
                label="Donation time"
                value={request.donationTime}
              />
              <DetailRow
                icon={<LuMapPin />}
                label="District"
                value={request.district}
              />
              <DetailRow
                icon={<LuMapPin />}
                label="Upazila"
                value={request.upazila}
              />
              <DetailRow
                icon={<LuMapPin />}
                label="Full address"
                value={request.fullAddress}
                wide
              />
            </dl>

            <div className="mt-6 border-t border-border pt-5">
              <h3 className="m-0 flex items-center gap-2 text-sm font-extrabold uppercase tracking-[0.1em] text-text-muted">
                <LuMessageSquareText
                  aria-hidden="true"
                  className="size-4 text-primary-text"
                />
                Request message
              </h3>
              <p className="m-0 mt-3 whitespace-pre-wrap text-sm leading-relaxed text-text-primary">
                {request.requestMessage}
              </p>
            </div>
          </motion.section>

          <motion.aside
            className="rounded-card border border-border bg-surface p-6 shadow-card"
            variants={cardVariants}
          >
            <div className="grid place-items-center">
              <span className="grid size-24 place-items-center rounded-full border border-primary/25 bg-primary-soft font-display text-3xl font-extrabold text-primary-text">
                {request.bloodGroup}
              </span>
              <div className="mt-4">
                <StatusBadge status={request.status} />
              </div>
            </div>

            <div className="mt-6 grid gap-3 border-t border-border pt-5">
              <div className="flex items-center gap-2.5 text-sm text-text-muted">
                <LuCalendarDays
                  aria-hidden="true"
                  className="size-4 flex-none text-primary-text"
                />
                <span>
                  Needed on{" "}
                  <strong className="font-semibold text-text-primary">
                    {formatDonationDate(request.donationDate)}
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-sm text-text-muted">
                <LuClock
                  aria-hidden="true"
                  className="size-4 flex-none text-primary-text"
                />
                <span>
                  At{" "}
                  <strong className="font-semibold text-text-primary">
                    {request.donationTime}
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-sm text-text-muted">
                <LuInbox
                  aria-hidden="true"
                  className="size-4 flex-none text-primary-text"
                />
                <span>Posted on {formatPostedDate(request.createdAt)}</span>
              </div>
            </div>

            <div className="mt-6 grid gap-3 border-t border-border pt-5 sm:grid-cols-2 lg:grid-cols-1">
              <Button
                className="w-full"
                disabled={!canDonate || isSubmittingResponse}
                onClick={() => setConfirmRequestId(request.id)}
                title={donateDisabledReason || undefined}
              >
                {isSubmittingResponse ? (
                  <LuLoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin"
                  />
                ) : (
                  <LuHeartHandshake aria-hidden="true" className="size-4" />
                )}
                {hasResponded
                  ? "Response sent"
                  : isSubmittingResponse
                    ? "Submitting..."
                    : "I Can Donate"}
              </Button>
              <Button className="w-full" variant="outline">
                <LuHandHelping aria-hidden="true" className="size-4" />
                Need Help
              </Button>
            </div>
          </motion.aside>
        </motion.div>

        {isConfirmOpen && request && (
          <div
            className="fixed inset-0 z-[100] grid place-items-center bg-black/50 px-4 py-6"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeConfirm();
            }}
            role="presentation"
          >
            <div
              aria-labelledby="donate-confirm-title"
              aria-modal="true"
              className="grid w-full max-w-md gap-4 rounded-card border border-border bg-surface p-6 shadow-menu"
              role="dialog"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="grid size-10 flex-none place-items-center rounded-full bg-primary-soft text-primary-text [&>svg]:size-5"
                  >
                    <LuHeartHandshake />
                  </span>
                  <div className="grid gap-1">
                    <h2
                      className="text-lg font-extrabold tracking-[-0.03em] text-text-primary"
                      id="donate-confirm-title"
                    >
                      Confirm your interest
                    </h2>
                    <p className="text-sm text-text-muted">
                      Your name and email will be shared with the request owner.
                    </p>
                  </div>
                </div>
                <button
                  aria-label="Close dialog"
                  className="grid size-8 flex-none place-items-center rounded-full text-text-muted transition-colors hover:text-text-primary"
                  onClick={closeConfirm}
                  type="button"
                >
                  <LuX aria-hidden="true" className="size-4" />
                </button>
              </div>

              <dl className="grid gap-3 rounded-control border border-border bg-surface-muted/60 p-4">
                <div className="grid gap-1">
                  <dt className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-text-muted">
                    Name
                  </dt>
                  <dd className="m-0 text-sm font-semibold text-text-primary">
                    {user?.name || "—"}
                  </dd>
                </div>
                <div className="grid gap-1">
                  <dt className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-text-muted">
                    Email
                  </dt>
                  <dd className="m-0 text-sm font-semibold text-text-primary">
                    {user?.email || "—"}
                  </dd>
                </div>
              </dl>

              <p className="m-0 text-sm leading-relaxed text-text-muted">
                Confirm only if you can donate for {request.recipientName} at{" "}
                {request.hospitalName}.
              </p>

              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  disabled={isSubmittingResponse}
                  onClick={closeConfirm}
                  type="button"
                  variant="secondary"
                >
                  Cancel
                </Button>
                <Button
                  disabled={isSubmittingResponse}
                  onClick={() => void handleDonateSubmit()}
                  type="button"
                >
                  {isSubmittingResponse ? (
                    <LuLoaderCircle
                      aria-hidden="true"
                      className="size-4 animate-spin"
                    />
                  ) : (
                    <LuHeartHandshake aria-hidden="true" className="size-4" />
                  )}
                  {isSubmittingResponse ? "Submitting..." : "Confirm donation"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <main className="min-w-0">
      <Container className="py-10 max-[560px]:py-7" size="content">
        <div className="mb-6">{backLink}</div>
        {content}
      </Container>
    </main>
  );
}
