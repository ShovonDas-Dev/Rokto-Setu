"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
} from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import {
  LuArrowRight,
  LuCalendarDays,
  LuChevronLeft,
  LuChevronRight,
  LuDroplet,
  LuHospital,
  LuMapPin,
  LuSearch,
  LuSearchX,
  LuX,
} from "react-icons/lu";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Container } from "@/components/ui/Container";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { ApiRequestError, apiRequest } from "@/lib/api-client";
import {
  bloodGroups,
  districts,
  upazilasByDistrict,
} from "@/lib/bangladesh-locations";
import type { DonationRequest } from "@/types/donation-request";

const PAGE_SIZE = 9;

const districtOptions = [...districts]
  .sort((a, b) => a.localeCompare(b))
  .map((value) => ({ value, label: value }));

const bloodGroupOptions = bloodGroups.map((value) => ({
  value,
  label: value,
}));

const allUpazilaOptions = Array.from(
  new Set(Object.values(upazilasByDistrict).flat()),
)
  .sort((a, b) => a.localeCompare(b))
  .map((value) => ({ value, label: value }));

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

function RequestsSkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          className="h-[236px] animate-pulse rounded-card border border-border bg-surface"
          key={index}
        />
      ))}
    </div>
  );
}

function EmptyState({
  hasActiveFilters,
  onClearFilters,
  requestsCount,
}: {
  hasActiveFilters: boolean;
  onClearFilters: () => void;
  requestsCount: number;
}) {
  const isFiltered = requestsCount > 0 && hasActiveFilters;

  return (
    <div className="rounded-card border border-border bg-surface px-6 py-12 text-center shadow-card">
      <span className="mx-auto grid size-14 place-items-center rounded-full bg-primary-soft text-primary-text">
        {isFiltered ? (
          <LuSearchX aria-hidden="true" className="size-6" />
        ) : (
          <LuDroplet aria-hidden="true" className="size-6" />
        )}
      </span>
      <h2 className="m-0 mt-4 text-xl font-bold text-text-primary">
        {isFiltered ? "No requests match your filters" : "No donation requests yet"}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-text-muted">
        {isFiltered
          ? "Try a different search or clear the filters to see more requests."
          : "When donors post a blood donation request, it will show up here."}
      </p>
      {isFiltered && (
        <Button className="mt-5" onClick={onClearFilters} variant="outline">
          <LuX aria-hidden="true" className="size-4" />
          Clear filters
        </Button>
      )}
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      className="rounded-card border border-border bg-surface px-6 py-12 text-center shadow-card"
      role="alert"
    >
      <span className="mx-auto grid size-14 place-items-center rounded-full bg-primary-soft text-error">
        <LuSearchX aria-hidden="true" className="size-6" />
      </span>
      <h2 className="m-0 mt-4 text-xl font-bold text-text-primary">
        Could not load donation requests
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-text-muted">
        {message}
      </p>
      <Button className="mt-5" onClick={onRetry} variant="outline">
        Try again
      </Button>
    </div>
  );
}

export function DonationRequestsList() {
  const reduceMotion = useReducedMotion();

  const [requests, setRequests] = useState<DonationRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [search, setSearch] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [district, setDistrict] = useState("");
  const [upazila, setUpazila] = useState("");
  const [page, setPage] = useState(1);

  const fetchRequests = useCallback(
    () =>
      apiRequest<{ requests: DonationRequest[] }>("/api/donation-requests/open"),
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
        setLoadError(
          getErrorMessage(
            error,
            "Could not load donation requests. Please try again.",
          ),
        );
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
        setLoadError(
          getErrorMessage(
            error,
            "Could not load donation requests. Please try again.",
          ),
        );
      })
      .finally(() => setIsLoading(false));
  }

  const upazilaOptions = useMemo(() => {
    const source = district
      ? (upazilasByDistrict[district] ?? [])
      : allUpazilaOptions.map((option) => option.value);

    return [...source]
      .sort((a, b) => a.localeCompare(b))
      .map((value) => ({ value, label: value }));
  }, [district]);

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase();

    return requests.filter((request) => {
      const matchesSearch =
        !query ||
        [request.recipientName, request.hospitalName, request.district, request.upazila].some(
          (field) => field.toLowerCase().includes(query),
        );
      const matchesBloodGroup = !bloodGroup || request.bloodGroup === bloodGroup;
      const matchesDistrict = !district || request.district === district;
      const matchesUpazila = !upazila || request.upazila === upazila;

      return matchesSearch && matchesBloodGroup && matchesDistrict && matchesUpazila;
    });
  }, [bloodGroup, district, requests, search, upazila]);

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRequests = filteredRequests.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  const hasActiveFilters = Boolean(
    search.trim() || bloodGroup || district || upazila,
  );

  function clearFilters() {
    setSearch("");
    setBloodGroup("");
    setDistrict("");
    setUpazila("");
    setPage(1);
  }

  function handleSearchChange(event: ChangeEvent<HTMLInputElement>) {
    setSearch(event.target.value);
    setPage(1);
  }

  function handleBloodGroupChange(event: ChangeEvent<HTMLSelectElement>) {
    setBloodGroup(event.target.value);
    setPage(1);
  }

  function handleDistrictChange(event: ChangeEvent<HTMLSelectElement>) {
    setDistrict(event.target.value);
    setUpazila("");
    setPage(1);
  }

  function handleUpazilaChange(event: ChangeEvent<HTMLSelectElement>) {
    setUpazila(event.target.value);
    setPage(1);
  }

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
      y: reduceMotion ? 0 : 20,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: reduceMotion ? 0 : 0.45, ease: "easeOut" },
    },
  };

  const gridVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        delayChildren: reduceMotion ? 0 : 0.05,
        staggerChildren: reduceMotion ? 0 : 0.08,
      },
    },
  };

  return (
    <main className="min-w-0">
      <Container className="py-12 max-[560px]:py-8" size="content">
        <motion.div
          animate="visible"
          className="max-w-2xl"
          initial="hidden"
          variants={headerVariants}
        >
          <motion.p
            className="m-0 mb-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary-text"
            variants={itemVariants}
          >
            Open requests
          </motion.p>
          <motion.h1
            className="m-0 font-display text-[clamp(1.875rem,3.5vw,2.75rem)]"
            variants={itemVariants}
          >
            Donation requests
          </motion.h1>
          <motion.p
            className="m-0 mt-3 text-sm leading-relaxed text-text-muted"
            variants={itemVariants}
          >
            Find a blood donation request you can help with. Search and filter
            the list to quickly find a match near you.
          </motion.p>
        </motion.div>

        <motion.div
          animate="visible"
          className="mt-7 rounded-card border border-border bg-surface p-5 shadow-card"
          initial="hidden"
          variants={headerVariants}
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <motion.div variants={itemVariants}>
              <Input
                icon={<LuSearch aria-hidden="true" />}
                label="Search"
                onChange={handleSearchChange}
                placeholder="Recipient or hospital"
                type="search"
                value={search}
              />
            </motion.div>
            <motion.div variants={itemVariants}>
              <Select
                label="Blood group"
                onChange={handleBloodGroupChange}
                options={bloodGroupOptions}
                placeholder="All blood groups"
                value={bloodGroup}
              />
            </motion.div>
            <motion.div variants={itemVariants}>
              <Select
                label="District"
                onChange={handleDistrictChange}
                options={districtOptions}
                placeholder="All districts"
                value={district}
              />
            </motion.div>
            <motion.div variants={itemVariants}>
              <Select
                label="Upazila"
                onChange={handleUpazilaChange}
                options={upazilaOptions}
                placeholder="All upazilas"
                value={upazila}
              />
            </motion.div>
          </div>
        </motion.div>

        <div className="mt-6 mb-4 flex flex-wrap items-center justify-between gap-3">
          <p
            aria-live="polite"
            className="m-0 text-sm text-text-muted"
          >
            {isLoading
              ? "Loading requests..."
              : `${filteredRequests.length} ${filteredRequests.length === 1 ? "request" : "requests"} found`}
          </p>
          {hasActiveFilters && !isLoading && (
            <button
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-semibold text-text-muted transition-colors hover:bg-secondary hover:text-text-primary"
              onClick={clearFilters}
              type="button"
            >
              <LuX aria-hidden="true" className="size-3.5" />
              Clear filters
            </button>
          )}
        </div>

        {isLoading ? (
          <>
            <RequestsSkeleton />
            <span className="sr-only">Loading donation requests...</span>
          </>
        ) : loadError ? (
          <ErrorState message={loadError} onRetry={handleRetry} />
        ) : filteredRequests.length === 0 ? (
          <EmptyState
            hasActiveFilters={hasActiveFilters}
            onClearFilters={clearFilters}
            requestsCount={requests.length}
          />
        ) : (
          <motion.div
            animate="visible"
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            initial="hidden"
            key={currentPage}
            variants={gridVariants}
          >
            {pageRequests.map((request) => (
              <motion.article className="h-full" key={request.id} variants={cardVariants}>
                <Card className="flex h-full flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex min-w-12 justify-center rounded-md border border-primary/30 bg-primary-soft px-2.5 py-1.5 font-display text-sm font-extrabold text-primary-text">
                      {request.bloodGroup}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 py-1 text-[11px] font-semibold text-text-muted">
                      <LuCalendarDays aria-hidden="true" className="size-3.5" />
                      {formatNeededBy(request.donationDate, request.donationTime)}
                    </span>
                  </div>

                  <h2 className="m-0 mt-4 text-lg font-bold text-text-primary">
                    {request.recipientName}
                  </h2>

                  <p className="m-0 mt-2 flex items-start gap-2 text-sm text-text-muted">
                    <LuHospital aria-hidden="true" className="mt-0.5 size-4 flex-none" />
                    {request.hospitalName}
                  </p>
                  <p className="m-0 mt-1.5 flex items-start gap-2 text-sm text-text-muted">
                    <LuMapPin aria-hidden="true" className="mt-0.5 size-4 flex-none" />
                    {request.upazila}, {request.district}
                  </p>

                  <div className="mt-auto pt-5">
                    <Link
                      className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-button bg-primary px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
                      href={`/donation-requests/${request.id}`}
                    >
                      View details
                      <LuArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  </div>
                </Card>
              </motion.article>
            ))}
          </motion.div>
        )}

        {!isLoading && !loadError && totalPages > 1 && (
          <nav
            aria-label="Donation request pages"
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            <Button
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
              size="sm"
              variant="outline"
            >
              <LuChevronLeft aria-hidden="true" className="size-4" />
              Previous
            </Button>
            <span className="text-sm font-semibold text-text-muted">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              disabled={currentPage === totalPages}
              onClick={() => setPage(currentPage + 1)}
              size="sm"
              variant="outline"
            >
              Next
              <LuChevronRight aria-hidden="true" className="size-4" />
            </Button>
          </nav>
        )}
      </Container>
    </main>
  );
}
