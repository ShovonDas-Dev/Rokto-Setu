"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  LuCalendarDays,
  LuDroplet,
  LuHeartHandshake,
  LuMapPin,
  LuX,
} from "react-icons/lu";
import { ApiRequestError } from "@/lib/api-client";
import {
  cancelDonationResponse,
  fetchRequestOrNull,
  getMyResponses,
  type DonationResponse,
} from "@/lib/donor-dashboard-api";
import type { DonationRequest } from "@/types/donation-request";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  SectionEmpty,
  SectionError,
  SectionHeading,
  SectionLoading,
} from "@/components/dashboard/donor/CardStates";
import { ConfirmDialog } from "./confirm-dialog";
import {
  RESPONSE_STATUS_CLASSES,
  RESPONSE_STATUS_LABELS,
  formatDate,
  formatNeededBy,
} from "./donation-labels";

const ACTIVE_STATUSES = new Set(["interested", "confirmed"]);

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiRequestError ? error.message : fallback;
}

// Tab 2: the requests I responded to — active, completed history, cancel.
export function MyResponsesTab() {
  const [responses, setResponses] = useState<DonationResponse[]>([]);
  const [requestById, setRequestById] = useState<
    Record<string, DonationRequest | null>
  >({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [cancelling, setCancelling] = useState<DonationResponse | null>(null);
  const [dialogBusy, setDialogBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");

  const fetchData = useCallback(async () => {
    const list = await getMyResponses();
    const requestIds = [...new Set(list.map((response) => response.requestId))];
    const details = await Promise.all(
      requestIds.map(
        async (requestId) =>
          [requestId, await fetchRequestOrNull(requestId)] as const,
      ),
    );

    return { list, details };
  }, []);

  useEffect(() => {
    let active = true;

    fetchData()
      .then(({ list, details }) => {
        if (!active) return;
        setResponses(list);
        setRequestById(Object.fromEntries(details));
        setLoadError("");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoadError(
          getErrorMessage(
            error,
            "Could not load your responses. Please try again.",
          ),
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchData]);

  function handleRetry() {
    setIsLoading(true);
    setLoadError("");
    fetchData()
      .then(({ list, details }) => {
        setResponses(list);
        setRequestById(Object.fromEntries(details));
        setLoadError("");
      })
      .catch((error: unknown) =>
        setLoadError(
          getErrorMessage(
            error,
            "Could not load your responses. Please try again.",
          ),
        ),
      )
      .finally(() => setIsLoading(false));
  }

  function askCancel(response: DonationResponse) {
    setDialogError("");
    setCancelling(response);
  }

  async function handleCancel() {
    if (!cancelling || dialogBusy) return;
    setDialogBusy(true);
    setDialogError("");

    try {
      await cancelDonationResponse(cancelling.id);
      const { list, details } = await fetchData();
      setResponses(list);
      setRequestById(Object.fromEntries(details));
      setLoadError("");
      setCancelling(null);
      toast.success("Your response has been cancelled.");
    } catch (error) {
      setDialogError(
        getErrorMessage(error, "Could not cancel this response."),
      );
    } finally {
      setDialogBusy(false);
    }
  }

  const activeResponses = responses.filter((response) =>
    ACTIVE_STATUSES.has(response.status),
  );
  const historyResponses = responses.filter(
    (response) => !ACTIVE_STATUSES.has(response.status),
  );

  function renderContext(response: DonationResponse) {
    const request = requestById[response.requestId];

    if (!request) {
      return (
        <p className="m-0 mt-1 text-xs text-text-muted">
          Request details are not available.
        </p>
      );
    }

    return (
      <div className="mt-1 space-y-1 text-xs text-text-muted">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <LuDroplet aria-hidden="true" className="size-3.5" />
            {request.bloodGroup} for {request.recipientName}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <LuMapPin aria-hidden="true" className="size-3.5" />
            {request.hospitalName} · {request.upazila}, {request.district}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <LuCalendarDays aria-hidden="true" className="size-3.5" />
            {formatNeededBy(request.donationDate, request.donationTime)}
          </span>
          <Link
            aria-label={`View request for ${request.recipientName}`}
            className="font-bold text-primary-text hover:underline"
            href={`/donation-requests/${request.id}`}
          >
            View request
          </Link>
        </div>
      </div>
    );
  }

  return (
    <Card className="p-5 sm:p-6">
      <SectionHeading
        subtitle="Requests you have offered to donate for, with their latest status"
        title="My responses"
      />

      <div className="mt-4">
        {isLoading ? (
          <SectionLoading label="Loading your responses..." />
        ) : loadError ? (
          <SectionError message={loadError} onRetry={handleRetry} />
        ) : responses.length === 0 ? (
          <SectionEmpty
            description="When you respond to an open request, it will show up here with its status."
            icon={LuHeartHandshake}
            title="No responses yet"
            action={
              <Link
                className="mt-2 inline-flex min-h-9 items-center justify-center gap-2 rounded-button bg-primary px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
                href="/donation-requests"
              >
                Browse open requests
              </Link>
            }
          />
        ) : (
          <div className="space-y-5">
            <section>
              <h3 className="m-0 text-sm font-bold text-text-primary">
                Active responses
              </h3>
              {activeResponses.length === 0 ? (
                <p className="m-0 mt-2 text-sm text-text-muted">
                  You have no responses waiting on a decision.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-border border-t border-border">
                  {activeResponses.map((response) => (
                    <li
                      className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                      key={response.id}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                              RESPONSE_STATUS_CLASSES[response.status]
                            }`}
                          >
                            {RESPONSE_STATUS_LABELS[response.status]}
                          </span>
                          <span className="text-xs text-text-muted">
                            Responded {formatDate(response.createdAt)}
                          </span>
                        </div>
                        {renderContext(response)}
                      </div>

                      <Button
                        disabled={dialogBusy}
                        onClick={() => askCancel(response)}
                        size="sm"
                        variant="outline"
                      >
                        <LuX aria-hidden="true" className="size-3.5" />
                        Cancel response
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h3 className="m-0 text-sm font-bold text-text-primary">
                Completed history
              </h3>
              {historyResponses.length === 0 ? (
                <p className="m-0 mt-2 text-sm text-text-muted">
                  Your completed and cancelled responses will be listed here.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-border border-t border-border">
                  {historyResponses.map((response) => (
                    <li className="py-3" key={response.id}>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                            RESPONSE_STATUS_CLASSES[response.status]
                          }`}
                        >
                          {RESPONSE_STATUS_LABELS[response.status]}
                        </span>
                        <span className="text-xs text-text-muted">
                          {response.status === "completed"
                            ? `Completed ${formatDate(response.updatedAt)}`
                            : `Responded ${formatDate(response.createdAt)}`}
                        </span>
                      </div>
                      {renderContext(response)}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>

      {cancelling ? (
        <ConfirmDialog
          description="You can respond to this request again later if it is still open and your rest period allows it."
          dismissLabel="Keep response"
          errorMessage={dialogError}
          confirmLabel="Cancel response"
          isBusy={dialogBusy}
          onCancel={() => {
            if (!dialogBusy) setCancelling(null);
          }}
          onConfirm={() => void handleCancel()}
          title="Cancel your response?"
        />
      ) : null}
    </Card>
  );
}
