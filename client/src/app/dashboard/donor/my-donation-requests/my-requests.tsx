"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { toast } from "sonner";
import {
  LuCheck,
  LuLoaderCircle,
  LuPencil,
  LuPlus,
  LuX,
} from "react-icons/lu";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { ApiRequestError, apiRequest } from "@/lib/api-client";
import {
  bloodGroups,
  districts,
  upazilasByDistrict,
} from "@/lib/bangladesh-locations";

type RequestStatus =
  | "pending"
  | "inprogress"
  | "done"
  | "canceled"
  | "approved"
  | "rejected";

type VisibleStatus = "pending" | "inprogress" | "done" | "canceled";
type StatusFilter = "all" | VisibleStatus;

type DonationRequest = {
  id: string;
  recipientName: string;
  district: string;
  upazila: string;
  hospitalName: string;
  fullAddress: string;
  bloodGroup: string;
  donationDate: string;
  donationTime: string;
  requestMessage: string;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
};

type EditableFields = Pick<
  DonationRequest,
  | "recipientName"
  | "district"
  | "upazila"
  | "hospitalName"
  | "fullAddress"
  | "bloodGroup"
  | "donationDate"
  | "donationTime"
  | "requestMessage"
>;

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "inprogress", label: "In Progress" },
  { value: "done", label: "Done" },
  { value: "canceled", label: "Canceled" },
];

const STATUS_LABELS: Record<VisibleStatus, string> = {
  pending: "Needs a donor",
  inprogress: "Donor found",
  done: "Completed",
  canceled: "Closed",
};

const STATUS_CLASSES: Record<VisibleStatus, string> = {
  pending:
    "border-warning/30 bg-[color-mix(in_srgb,var(--color-warning)_12%,var(--color-surface))] text-warning",
  inprogress:
    "border-accent/30 bg-accent-soft text-accent-foreground",
  done: "border-success/30 bg-[color-mix(in_srgb,var(--color-success)_12%,var(--color-surface))] text-success",
  canceled: "border-border bg-secondary text-text-muted",
};

const districtOptions = [...districts]
  .sort((a, b) => a.localeCompare(b))
  .map((value) => ({ value, label: value }));

const bloodGroupOptions = bloodGroups.map((value) => ({
  value,
  label: value,
}));

function toVisibleStatus(status: RequestStatus): VisibleStatus {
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

export function MyRequests() {
  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [editing, setEditing] = useState<DonationRequest | null>(null);
  const [draft, setDraft] = useState<EditableFields | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState<
    "done" | "canceled" | null
  >(null);

  const fetchRequests = useCallback(
    () =>
      apiRequest<{ requests: DonationRequest[] }>("/api/donation-requests/my"),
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
          "Could not load your donation requests. Please try again.",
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
          "Could not load your donation requests. Please try again.",
        );
        setLoadError(message);
        toast.error(message);
      })
      .finally(() => setIsLoading(false));
  }

  const filteredRequests = useMemo(
    () =>
      filter === "all"
        ? requests
        : requests.filter((request) => toVisibleStatus(request.status) === filter),
    [filter, requests],
  );

  const upazilaOptions = useMemo(
    () =>
      (draft ? (upazilasByDistrict[draft.district] ?? []) : []).map((value) => ({
        value,
        label: value,
      })),
    [draft],
  );

  function startEdit(request: DonationRequest) {
    setEditing(request);
    setDraft({
      recipientName: request.recipientName,
      district: request.district,
      upazila: request.upazila,
      hospitalName: request.hospitalName,
      fullAddress: request.fullAddress,
      bloodGroup: request.bloodGroup,
      donationDate: request.donationDate,
      donationTime: request.donationTime,
      requestMessage: request.requestMessage,
    });
  }

  function closeEdit() {
    if (isSaving) return;
    setEditing(null);
    setDraft(null);
  }

  function handleDraftChange(
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) {
    const { name, value } = event.target;
    setDraft((current) =>
      current
        ? {
            ...current,
            [name]: value,
            ...(name === "district" ? { upazila: "" } : {}),
          }
        : current,
    );
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editing || !draft || isSaving) return;

    setIsSaving(true);

    try {
      const result = await apiRequest<{ request: DonationRequest }>(
        `/api/donation-requests/${editing.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            recipientName: draft.recipientName.trim(),
            district: draft.district,
            upazila: draft.upazila,
            hospitalName: draft.hospitalName.trim(),
            fullAddress: draft.fullAddress.trim(),
            bloodGroup: draft.bloodGroup,
            donationDate: draft.donationDate,
            donationTime: draft.donationTime,
            requestMessage: draft.requestMessage.trim(),
          } satisfies EditableFields),
        },
      );

      setRequests((current) =>
        current.map((request) =>
          request.id === editing.id ? result.request : request,
        ),
      );
      toast.success("Request updated successfully!");
      setEditing(null);
      setDraft(null);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update this request."));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleStatusUpdate(
    request: DonationRequest,
    nextStatus: "done" | "canceled",
  ) {
    if (updatingId) return;

    setUpdatingId(request.id);
    setUpdatingStatus(nextStatus);

    try {
      const result = await apiRequest<{ request: DonationRequest }>(
        `/api/donation-requests/${encodeURIComponent(request.id)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStatus }),
        },
      );

      setRequests((current) =>
        current.map((item) =>
          item.id === result.request.id ? result.request : item,
        ),
      );
      toast.success(
        nextStatus === "done"
          ? "Request marked as completed."
          : "Request canceled.",
      );
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          nextStatus === "done"
            ? "Could not mark this request as done."
            : "Could not cancel this request.",
        ),
      );
    } finally {
      setUpdatingId(null);
      setUpdatingStatus(null);
    }
  }

  return (
    <section className="mx-auto w-full max-w-[1100px]">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="m-0 mb-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary-text">
            Dashboard
          </p>
          <h1 className="m-0 font-display text-[clamp(1.75rem,3.2vw,2.5rem)] font-extrabold tracking-[-0.04em] text-text-primary">
            My Req
          </h1>
          <p className="m-0 mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
            Review the requests you have shared with the donor community.
          </p>
        </div>
        <Link
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-control bg-primary px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
          href="/dashboard/donor/create-donation-request"
        >
          <LuPlus aria-hidden="true" className="size-4" />
          New request
        </Link>
      </div>

      <div className="overflow-hidden rounded-[22px] border border-border bg-surface shadow-card">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div
            aria-label="Filter requests"
            className="flex flex-wrap gap-2"
            role="group"
          >
            {FILTERS.map((option) => (
              <button
                aria-pressed={filter === option.value}
                className={[
                  "min-h-8 rounded-full border px-3 text-[12px] font-semibold transition-colors",
                  filter === option.value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface text-text-muted hover:bg-secondary hover:text-text-primary",
                ].join(" ")}
                key={option.value}
                onClick={() => setFilter(option.value)}
                type="button"
              >
                {option.label}
              </button>
            ))}
          </div>
          <p className="m-0 text-[12px] text-text-muted">
            {filteredRequests.length} requests
          </p>
        </div>

        {loadError ? (
          <div className="flex flex-col items-start gap-3 p-6">
            <p className="m-0 text-sm text-error" role="alert">
              {loadError}
            </p>
            <Button onClick={handleRetry} variant="outline">
              Try again
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-border bg-surface-muted/60">
                  {[
                    "Recipient",
                    "Blood group",
                    "Location",
                    "Needed by",
                    "Status",
                    "Actions",
                  ].map((heading) => (
                    <th
                      className="whitespace-nowrap px-5 py-3 text-[11px] font-extrabold uppercase tracking-[0.1em] text-text-muted"
                      key={heading}
                      scope="col"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td className="px-5 py-8 text-center text-text-muted" colSpan={6}>
                      Loading requests...
                    </td>
                  </tr>
                ) : filteredRequests.length === 0 ? (
                  <tr>
                    <td className="px-5 py-8 text-center text-text-muted" colSpan={6}>
                      No donation requests found for this filter.
                    </td>
                  </tr>
                ) : (
                  filteredRequests.map((request) => {
                    const visibleStatus = toVisibleStatus(request.status);

                    return (
                      <tr className="border-b border-border last:border-0" key={request.id}>
                        <td className="px-5 py-4 align-middle">
                          <span className="block font-semibold text-text-primary">
                            {request.recipientName}
                          </span>
                          <small className="mt-1 block text-[11px] text-text-muted">
                            {request.hospitalName}
                          </small>
                        </td>
                        <td className="px-5 py-4 align-middle">
                          <span className="inline-flex min-w-10 justify-center rounded-md border border-border bg-secondary px-2 py-1 font-bold text-text-primary">
                            {request.bloodGroup}
                          </span>
                        </td>
                        <td className="px-5 py-4 align-middle text-text-muted">
                          {request.upazila}, {request.district}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 align-middle text-text-muted">
                          {formatNeededBy(request.donationDate, request.donationTime)}
                        </td>
                        <td className="px-5 py-4 align-middle">
                          <span
                            className={[
                              "inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-bold",
                              STATUS_CLASSES[visibleStatus],
                            ].join(" ")}
                          >
                            {STATUS_LABELS[visibleStatus]}
                          </span>
                        </td>
                        <td className="px-5 py-4 align-middle">
                          <div className="flex flex-wrap items-center gap-2">
                            {visibleStatus === "pending" && (
                              <Button
                                onClick={() => startEdit(request)}
                                size="sm"
                                variant="outline"
                              >
                                <LuPencil aria-hidden="true" className="size-3.5" />
                                Edit
                              </Button>
                            )}
                            {visibleStatus === "inprogress" && (
                              <>
                                <Button
                                  disabled={updatingId === request.id}
                                  onClick={() =>
                                    void handleStatusUpdate(request, "done")
                                  }
                                  size="sm"
                                  title="Mark request as done"
                                  variant="outline"
                                >
                                  {updatingId === request.id &&
                                  updatingStatus === "done" ? (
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
                                  {updatingId === request.id &&
                                  updatingStatus === "done"
                                    ? "Saving..."
                                    : "Done"}
                                </Button>
                                <Button
                                  disabled={updatingId === request.id}
                                  onClick={() =>
                                    void handleStatusUpdate(request, "canceled")
                                  }
                                  size="sm"
                                  title="Cancel request"
                                  variant="outline"
                                >
                                  {updatingId === request.id &&
                                  updatingStatus === "canceled" ? (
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
                                  {updatingId === request.id &&
                                  updatingStatus === "canceled"
                                    ? "Saving..."
                                    : "Cancel"}
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && draft && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
          onClick={closeEdit}
          role="presentation"
        >
          <div
            aria-labelledby="edit-request-title"
            aria-modal="true"
            className="max-h-[90vh] w-full max-w-[720px] overflow-y-auto rounded-[22px] border border-border bg-surface p-6 shadow-card"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2
                  className="m-0 text-lg font-bold text-text-primary"
                  id="edit-request-title"
                >
                  Edit request
                </h2>
                <p className="m-0 mt-1 text-[13px] text-text-muted">
                  Update the details for {editing.recipientName}.
                </p>
              </div>
              <Button
                aria-label="Close edit dialog"
                onClick={closeEdit}
                size="sm"
                variant="outline"
              >
                <LuX aria-hidden="true" className="size-4" />
              </Button>
            </div>

            <form className="grid gap-5" onSubmit={handleSave}>
              <div className="grid gap-5 sm:grid-cols-2">
                <Input
                  id="edit-recipientName"
                  label="Recipient name"
                  name="recipientName"
                  onChange={handleDraftChange}
                  required
                  value={draft.recipientName}
                />
                <Select
                  id="edit-bloodGroup"
                  label="Blood group"
                  name="bloodGroup"
                  onChange={handleDraftChange}
                  options={bloodGroupOptions}
                  required
                  value={draft.bloodGroup}
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <Select
                  id="edit-district"
                  label="District"
                  name="district"
                  onChange={handleDraftChange}
                  options={districtOptions}
                  required
                  value={draft.district}
                />
                <Select
                  id="edit-upazila"
                  label="Upazila"
                  name="upazila"
                  onChange={handleDraftChange}
                  options={upazilaOptions}
                  required
                  value={draft.upazila}
                />
              </div>

              <Input
                id="edit-hospitalName"
                label="Hospital name"
                name="hospitalName"
                onChange={handleDraftChange}
                required
                value={draft.hospitalName}
              />
              <Input
                id="edit-fullAddress"
                label="Full address"
                name="fullAddress"
                onChange={handleDraftChange}
                required
                value={draft.fullAddress}
              />

              <div className="grid gap-5 sm:grid-cols-2">
                <Input
                  id="edit-donationDate"
                  label="Donation date"
                  name="donationDate"
                  onChange={handleDraftChange}
                  required
                  type="date"
                  value={draft.donationDate}
                />
                <Input
                  id="edit-donationTime"
                  label="Donation time"
                  name="donationTime"
                  onChange={handleDraftChange}
                  required
                  type="time"
                  value={draft.donationTime}
                />
              </div>

              <Textarea
                className="min-h-[100px]"
                id="edit-requestMessage"
                label="Request message"
                minLength={10}
                name="requestMessage"
                onChange={handleDraftChange}
                required
                rows={4}
                value={draft.requestMessage}
              />

              <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
                <Button
                  disabled={isSaving}
                  onClick={closeEdit}
                  type="button"
                  variant="outline"
                >
                  Cancel
                </Button>
                <Button disabled={isSaving} type="submit">
                  {isSaving ? "Saving..." : "Save changes"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
