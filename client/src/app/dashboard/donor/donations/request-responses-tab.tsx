"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  LuCalendarDays,
  LuCheck,
  LuDroplet,
  LuListChecks,
  LuMapPin,
  LuUser,
} from "react-icons/lu";
import { ApiRequestError } from "@/lib/api-client";
import {
  confirmDonationResponse,
  completeDonationResponse,
  getMyRequests,
  getRequestResponses,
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
  REQUEST_STATUS_CLASSES,
  REQUEST_STATUS_LABELS,
  RESPONSE_STATUS_CLASSES,
  RESPONSE_STATUS_LABELS,
  formatDate,
  formatNeededBy,
} from "./donation-labels";

type ResponseGroup = {
  request: DonationRequest;
  responses: DonationResponse[];
};

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiRequestError ? error.message : fallback;
}

// Tab 1: donors who responded to my requests, with confirm / complete actions.
export function RequestResponsesTab() {
  const [groups, setGroups] = useState<ResponseGroup[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busyResponseId, setBusyResponseId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [completing, setCompleting] = useState<DonationResponse | null>(null);
  const [dialogBusy, setDialogBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");

  const loadGroups = useCallback(async (): Promise<ResponseGroup[]> => {
    const requests = await getMyRequests();
    const loaded = await Promise.all(
      requests.map(async (request) => ({
        request,
        responses: await getRequestResponses(request.id),
      })),
    );
    return loaded.filter((group) => group.responses.length > 0);
  }, []);

  const reload = useCallback(async () => {
    const result = await loadGroups();
    setGroups(result);
    setLoadError("");
  }, [loadGroups]);

  useEffect(() => {
    let active = true;

    loadGroups()
      .then((result) => {
        if (!active) return;
        setGroups(result);
        setLoadError("");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoadError(
          getErrorMessage(
            error,
            "Could not load responses to your requests. Please try again.",
          ),
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadGroups]);

  function handleRetry() {
    setIsLoading(true);
    setLoadError("");
    reload()
      .catch((error: unknown) =>
        setLoadError(
          getErrorMessage(
            error,
            "Could not load responses to your requests. Please try again.",
          ),
        ),
      )
      .finally(() => setIsLoading(false));
  }

  async function handleConfirm(response: DonationResponse) {
    if (busyResponseId) return;
    setBusyResponseId(response.id);
    setActionError("");

    try {
      await confirmDonationResponse(response.id);
      await reload();
      toast.success(`${response.donorName} has been confirmed.`);
    } catch (error) {
      setActionError(getErrorMessage(error, "Could not confirm this donor."));
    } finally {
      setBusyResponseId(null);
    }
  }

  function askComplete(response: DonationResponse) {
    setDialogError("");
    setCompleting(response);
  }

  async function handleComplete() {
    if (!completing || dialogBusy) return;
    setDialogBusy(true);
    setDialogError("");

    try {
      await completeDonationResponse(completing.id);
      await reload();
      setCompleting(null);
      toast.success(
        "Donation marked as completed. The request is now closed.",
      );
    } catch (error) {
      setDialogError(
        getErrorMessage(error, "Could not complete this donation."),
      );
    } finally {
      setDialogBusy(false);
    }
  }

  return (
    <Card className="p-5 sm:p-6">
      <SectionHeading
        subtitle="Confirm donors who responded, then mark the donation as completed"
        title="Donors for my requests"
      />

      <div className="mt-4">
        {isLoading ? (
          <SectionLoading label="Loading responses to your requests..." />
        ) : loadError ? (
          <SectionError message={loadError} onRetry={handleRetry} />
        ) : groups.length === 0 ? (
          <SectionEmpty
            description="When someone responds to one of your requests, they will appear here so you can confirm them."
            icon={LuListChecks}
            title="No responses yet"
          />
        ) : (
          <div className="space-y-5">
            {actionError ? (
              <p
                className="m-0 rounded-control border border-error/30 bg-error/10 px-4 py-3 text-sm text-error"
                role="alert"
              >
                {actionError}
              </p>
            ) : null}

            {groups.map(({ request, responses }) => (
              <div
                className="rounded-control border border-border bg-surface-muted/40 p-4"
                key={request.id}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary-soft px-2.5 py-1 text-sm font-bold text-primary-text">
                      <LuDroplet aria-hidden="true" className="size-3.5" />
                      {request.bloodGroup}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                        REQUEST_STATUS_CLASSES[request.status] ??
                        "border-border bg-secondary text-text-muted"
                      }`}
                    >
                      {REQUEST_STATUS_LABELS[request.status] ?? request.status}
                    </span>
                  </div>
                  <Link
                    aria-label={`View request for ${request.recipientName}`}
                    className="text-xs font-bold text-primary-text hover:underline"
                    href={`/donation-requests/${request.id}`}
                  >
                    View request
                  </Link>
                </div>

                <p className="mt-2 text-sm font-semibold text-text-primary">
                  {request.recipientName} · {request.hospitalName}
                </p>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <LuMapPin aria-hidden="true" className="size-3.5" />
                    {request.upazila}, {request.district}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <LuCalendarDays aria-hidden="true" className="size-3.5" />
                    {formatNeededBy(request.donationDate, request.donationTime)}
                  </span>
                </div>

                <ul className="mt-3 divide-y divide-border border-t border-border">
                  {responses.map((response) => (
                    <li
                      className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                      key={response.id}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-text-primary">
                            {response.donorName}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                              RESPONSE_STATUS_CLASSES[response.status]
                            }`}
                          >
                            {RESPONSE_STATUS_LABELS[response.status]}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-muted">
                          <span className="inline-flex items-center gap-1.5">
                            <LuUser aria-hidden="true" className="size-3.5" />
                            {response.donorEmail}
                          </span>
                          <span>Responded {formatDate(response.createdAt)}</span>
                          {response.status === "completed" ? (
                            <span className="font-semibold text-success">
                              Completed {formatDate(response.updatedAt)}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap gap-2">
                        {response.status === "interested" ? (
                          <Button
                            disabled={busyResponseId !== null}
                            onClick={() => void handleConfirm(response)}
                            size="sm"
                            variant="outline"
                          >
                            {busyResponseId === response.id ? (
                              "Confirming..."
                            ) : (
                              <>
                                <LuCheck aria-hidden="true" className="size-3.5" />
                                Confirm donor
                              </>
                            )}
                          </Button>
                        ) : null}
                        {response.status === "confirmed" ? (
                          <Button
                            disabled={busyResponseId !== null}
                            onClick={() => askComplete(response)}
                            size="sm"
                          >
                            <LuCheck aria-hidden="true" className="size-3.5" />
                            Mark completed
                          </Button>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>

      {completing ? (
        <ConfirmDialog
          description={`${completing.donorName} will be recorded as the donor for this request, the request will be closed, and the donation will count toward their total.`}
          dismissLabel="Keep open"
          errorMessage={dialogError}
          confirmLabel="Mark completed"
          isBusy={dialogBusy}
          onCancel={() => {
            if (!dialogBusy) setCompleting(null);
          }}
          onConfirm={() => void handleComplete()}
          title="Complete this donation?"
        />
      ) : null}
    </Card>
  );
}
