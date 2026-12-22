"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import type { IconType } from "react-icons";
import {
  LuChevronDown,
  LuChevronLeft,
  LuChevronRight,
  LuCircleAlert,
  LuLoaderCircle,
  LuRefreshCw,
  LuSearch,
  LuShieldCheck,
  LuUserRoundCheck,
  LuUserRoundX,
  LuUsersRound,
} from "react-icons/lu";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { ApiRequestError } from "@/lib/api-client";
import {
  getCommunityUsers,
  updateCommunityUserRole,
  updateCommunityUserStatus,
  type CommunityRole,
  type CommunityStatus,
  type CommunityUser,
  type EditableCommunityRole,
} from "./people-api";

type RoleFilter = "all" | CommunityRole;
type StatusFilter = "all" | CommunityStatus;
type PendingAction = "status" | "role";

const PAGE_SIZE = 10;

const ROLE_FILTER_OPTIONS: { value: RoleFilter; label: string }[] = [
  { value: "all", label: "All roles" },
  { value: "donor", label: "Donors" },
  { value: "volunteer", label: "Volunteers" },
  { value: "admin", label: "Admins" },
];

const STATUS_FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All access" },
  { value: "active", label: "Active" },
  { value: "blocked", label: "Blocked" },
];

const ROLE_LABEL: Record<CommunityRole, string> = {
  donor: "Donor",
  volunteer: "Volunteer",
  admin: "Admin",
};

const FILTER_SELECT_CLASSES =
  "min-h-[42px] w-full appearance-none rounded-control border border-input bg-surface px-3 pr-9 text-sm text-text-primary outline-none transition focus:border-primary focus:ring-3 focus:ring-primary/15";

function getDisplayName(user: CommunityUser): string {
  return user.name.trim() || user.email.trim() || "Unnamed member";
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatLocation(user: CommunityUser): string {
  return [user.upazila, user.district].filter(Boolean).join(", ");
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

export function PeoplePage() {
  const reduceMotion = useReducedMotion();
  const [users, setUsers] = useState<CommunityUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);
  const [pendingActions, setPendingActions] = useState<
    Record<string, PendingAction>
  >({});

  useEffect(() => {
    let active = true;

    async function loadUsers() {
      setIsLoading(true);
      setLoadError("");

      try {
        const nextUsers = await getCommunityUsers();
        if (!active) return;

        setUsers(nextUsers);
        setPage(1);
      } catch (error) {
        if (!active) return;
        setLoadError(
          getErrorMessage(
            error,
            "Could not load community members. Please try again.",
          ),
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadUsers();
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const filteredUsers = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return users.filter((user) => {
      if (roleFilter !== "all" && user.role !== roleFilter) return false;
      if (statusFilter !== "all" && user.status !== statusFilter) return false;
      if (!normalizedQuery) return true;

      const location = formatLocation(user).toLowerCase();
      return (
        getDisplayName(user).toLowerCase().includes(normalizedQuery) ||
        user.email.toLowerCase().includes(normalizedQuery) ||
        location.includes(normalizedQuery)
      );
    });
  }, [query, roleFilter, statusFilter, users]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredUsers.length / PAGE_SIZE),
  );
  const currentPage = Math.min(page, totalPages);
  const pageItems = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredUsers.slice(start, start + PAGE_SIZE);
  }, [currentPage, filteredUsers]);

  const summaryCards: {
    key: string;
    label: string;
    value: number;
    icon: IconType;
  }[] = [
    {
      key: "total",
      label: "community members",
      value: users.length,
      icon: LuShieldCheck,
    },
    {
      key: "active",
      label: "active members",
      value: users.filter((user) => user.status === "active").length,
      icon: LuUserRoundCheck,
    },
    {
      key: "blocked",
      label: "blocked accounts",
      value: users.filter((user) => user.status === "blocked").length,
      icon: LuUserRoundX,
    },
  ];

  const containerVariants: Variants = {
    hidden: {},
    visible: {
      transition: { staggerChildren: reduceMotion ? 0 : 0.05 },
    },
  };

  const itemVariants: Variants = {
    hidden: { y: reduceMotion ? 0 : 10 },
    visible: {
      y: 0,
      transition: { duration: reduceMotion ? 0 : 0.3, ease: "easeOut" },
    },
  };

  const hoverLift = reduceMotion
    ? undefined
    : { y: -2, transition: { duration: 0.18, ease: "easeOut" as const } };

  function handleQueryChange(value: string) {
    setQuery(value);
    setPage(1);
  }

  function handleRoleFilterChange(value: string) {
    setRoleFilter(value as RoleFilter);
    setPage(1);
  }

  function handleStatusFilterChange(value: string) {
    setStatusFilter(value as StatusFilter);
    setPage(1);
  }

  function clearFilters() {
    setQuery("");
    setRoleFilter("all");
    setStatusFilter("all");
    setPage(1);
  }

  async function handleStatusChange(user: CommunityUser) {
    if (pendingActions[user.id]) return;

    const nextStatus: CommunityStatus =
      user.status === "blocked" ? "active" : "blocked";
    setPendingActions((current) => ({ ...current, [user.id]: "status" }));

    try {
      const updated = await updateCommunityUserStatus(user.id, nextStatus);
      setUsers((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      toast.success(
        nextStatus === "blocked"
          ? `${getDisplayName(user)} has been blocked.`
          : `${getDisplayName(user)} has been unblocked.`,
      );
    } catch (error) {
      toast.error(
        getErrorMessage(
          error,
          "Could not update member access. Please try again.",
        ),
      );
    } finally {
      setPendingActions((current) => {
        const next = { ...current };
        delete next[user.id];
        return next;
      });
    }
  }

  async function handleRoleChange(
    user: CommunityUser,
    nextRole: EditableCommunityRole,
  ) {
    if (pendingActions[user.id] || user.role === nextRole) return;
    if (user.role === "admin") return;

    setPendingActions((current) => ({ ...current, [user.id]: "role" }));

    try {
      const updated = await updateCommunityUserRole(user.id, nextRole);
      setUsers((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      toast.success(
        `${getDisplayName(user)} is now ${ROLE_LABEL[nextRole].toLowerCase()}.`,
      );
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Could not update member role. Please try again."),
      );
    } finally {
      setPendingActions((current) => {
        const next = { ...current };
        delete next[user.id];
        return next;
      });
    }
  }

  return (
    <motion.div
      animate={{ y: 0 }}
      className="grid gap-5 sm:gap-6"
      initial={reduceMotion ? false : { y: 10 }}
      transition={{
        duration: reduceMotion ? 0 : 0.32,
        ease: "easeOut",
      }}
    >
      <header>
        <p className="auth-eyebrow">Community directory</p>
        <h1 className="font-display text-[clamp(1.75rem,3.2vw,2.5rem)] leading-tight">
          People
        </h1>
        <p className="mt-2 max-w-[630px] text-sm leading-relaxed text-text-muted">
          Manage member access and community roles across RoktoSetu.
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
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            {[0, 1, 2].map((card) => (
              <div
                className="flex items-center gap-2.5 rounded-2xl border border-border bg-surface p-3 shadow-card sm:gap-3.5 sm:p-4"
                key={card}
              >
                <div className="size-8 flex-none animate-pulse rounded-xl bg-secondary sm:size-9" />
                <div className="grid min-w-0 flex-1 gap-1.5">
                  <div className="h-4 w-10 animate-pulse rounded bg-secondary" />
                  <div className="h-2.5 w-16 max-w-full animate-pulse rounded-full bg-secondary" />
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="h-[42px] w-full animate-pulse rounded-control bg-secondary md:w-[min(380px,100%)]" />
            <div className="grid grid-cols-2 gap-3 md:flex">
              <div className="h-[42px] animate-pulse rounded-control bg-secondary md:w-40" />
              <div className="h-[42px] animate-pulse rounded-control bg-secondary md:w-40" />
            </div>
          </div>

          <div className="overflow-hidden rounded-card border border-border bg-surface shadow-card">
            <div className="h-11 animate-pulse bg-secondary/70" />
            {[0, 1, 2, 3, 4].map((row) => (
              <div
                className="flex items-center gap-4 border-t border-border px-5 py-4"
                key={row}
              >
                <div className="size-9 flex-none animate-pulse rounded-full bg-secondary" />
                <div className="grid flex-1 gap-2">
                  <div className="h-3 w-32 max-w-full animate-pulse rounded-full bg-secondary" />
                  <div className="h-2.5 w-44 max-w-full animate-pulse rounded-full bg-secondary" />
                </div>
                <div className="h-7 w-20 flex-none animate-pulse rounded-lg bg-secondary" />
              </div>
            ))}
          </div>
          <span className="sr-only">Loading community members...</span>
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
            Could not load community members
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
          animate="visible"
          className="grid gap-4"
          initial="hidden"
          variants={containerVariants}
        >
          <motion.section
            aria-label="Member summary"
            className="grid grid-cols-3 gap-2.5 sm:gap-3"
            variants={itemVariants}
          >
            {summaryCards.map((card) => {
              const Icon = card.icon;
              return (
                <motion.div
                  className="flex items-center gap-2.5 rounded-2xl border border-border bg-surface p-3 shadow-card transition-shadow hover:shadow-lg sm:gap-3.5 sm:p-4"
                  key={card.key}
                  whileHover={hoverLift}
                >
                  <span className="grid size-8 flex-none place-items-center rounded-xl bg-primary-soft text-primary-text sm:size-9">
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <strong className="block font-display text-base font-extrabold leading-tight text-text-primary sm:text-lg">
                      {card.value}
                    </strong>
                    <small className="block text-[10px] leading-snug text-text-muted sm:text-xs">
                      {card.label}
                    </small>
                  </div>
                </motion.div>
              );
            })}
          </motion.section>

          <motion.div
            className="flex flex-col gap-3 md:flex-row md:items-center"
            variants={itemVariants}
          >
            <label className="flex min-h-[42px] w-full items-center gap-2.5 rounded-control border border-input bg-surface px-3 transition focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/15 md:w-[min(380px,100%)]">
              <LuSearch
                aria-hidden="true"
                className="size-4 flex-none text-text-muted"
              />
              <input
                aria-label="Search people"
                className="w-full min-w-0 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted"
                onChange={(event) => handleQueryChange(event.target.value)}
                placeholder="Search by name, email or district"
                type="search"
                value={query}
              />
            </label>

            <div className="grid grid-cols-2 gap-3 md:flex md:flex-none md:items-center">
              <label className="relative block md:w-40">
                <span className="sr-only">Filter by role</span>
                <select
                  className={FILTER_SELECT_CLASSES}
                  onChange={(event) =>
                    handleRoleFilterChange(event.target.value)
                  }
                  value={roleFilter}
                >
                  {ROLE_FILTER_OPTIONS.map((option) => (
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

              <label className="relative block md:w-40">
                <span className="sr-only">Filter by access status</span>
                <select
                  className={FILTER_SELECT_CLASSES}
                  onChange={(event) =>
                    handleStatusFilterChange(event.target.value)
                  }
                  value={statusFilter}
                >
                  {STATUS_FILTER_OPTIONS.map((option) => (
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
            </div>

            <span
              aria-live="polite"
              className="text-xs font-medium text-text-muted md:ml-auto"
            >
              {filteredUsers.length}{" "}
              {filteredUsers.length === 1 ? "member" : "members"}
            </span>
          </motion.div>

          <motion.div
            className="overflow-hidden rounded-card border border-border bg-surface shadow-card"
            variants={itemVariants}
          >
            {users.length === 0 ? (
              <EmptyState
                description="Registered accounts will appear here once people sign up."
                icon={LuUsersRound}
                title="No community members yet"
              />
            ) : filteredUsers.length === 0 ? (
              <EmptyState
                action={
                  <Button
                    onClick={clearFilters}
                    size="sm"
                    variant="outline"
                  >
                    Clear filters
                  </Button>
                }
                description="No members match your current search and filters."
                icon={LuSearch}
                title="No matching members"
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left">
                  <thead>
                    <tr className="bg-surface-muted/70">
                      {[
                        "Member",
                        "Blood group",
                        "District",
                        "Role",
                        "Access",
                        "Actions",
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
                    {pageItems.map((user, index) => {
                      const displayName = getDisplayName(user);
                      const location = formatLocation(user);
                      const isBlocked = user.status === "blocked";
                      const isAdmin = user.role === "admin";
                      const pendingAction = pendingActions[user.id];
                      const isStatusPending = pendingAction === "status";

                      return (
                        <motion.tr
                          animate={{ y: 0 }}
                          aria-busy={pendingAction ? true : undefined}
                          className="border-t border-border transition-colors hover:bg-primary/[0.03]"
                          initial={reduceMotion ? false : { y: 6 }}
                          key={user.id}
                          transition={{
                            duration: reduceMotion ? 0 : 0.22,
                            delay: reduceMotion ? 0 : index * 0.025,
                            ease: "easeOut",
                          }}
                        >
                          <td className="whitespace-nowrap px-4 py-4 align-middle sm:px-5">
                            <span className="flex items-center gap-3">
                              <span className="grid size-9 flex-none place-items-center overflow-hidden rounded-full border border-primary/15 bg-primary-soft text-[11px] font-extrabold text-primary-text">
                                {user.image ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    alt=""
                                    className="size-full object-cover"
                                    src={user.image}
                                  />
                                ) : (
                                  getInitials(displayName)
                                )}
                              </span>
                              <span className="grid gap-0.5">
                                <strong className="text-sm font-semibold text-text-primary">
                                  {displayName}
                                </strong>
                                <small className="text-xs text-text-muted">
                                  {user.email || "No email available"}
                                </small>
                              </span>
                            </span>
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 align-middle sm:px-5">
                            {user.bloodGroup ? (
                              <span className="inline-grid h-7 min-w-9 place-items-center rounded-lg bg-primary-soft px-2 text-xs font-extrabold text-primary-text">
                                {user.bloodGroup}
                              </span>
                            ) : (
                              <span className="text-sm text-text-muted">—</span>
                            )}
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 align-middle text-sm text-text-muted sm:px-5">
                            {location || "—"}
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 align-middle sm:px-5">
                            <select
                              aria-label={`Change role for ${displayName}`}
                              className="min-h-8 max-w-[130px] rounded-control border border-input bg-surface px-2.5 py-1.5 text-xs font-semibold text-text-primary outline-none transition focus:border-primary focus:ring-3 focus:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-70"
                              disabled={Boolean(pendingAction) || isAdmin}
                              onChange={(event) =>
                                void handleRoleChange(
                                  user,
                                  event.target.value as EditableCommunityRole,
                                )
                              }
                              title={
                                isAdmin
                                  ? "Admin role is managed directly in the database"
                                  : undefined
                              }
                              value={user.role}
                            >
                              {isAdmin ? (
                                <option value="admin">Admin</option>
                              ) : (
                                <>
                                  <option value="donor">Donor</option>
                                  <option value="volunteer">Volunteer</option>
                                </>
                              )}
                            </select>
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 align-middle sm:px-5">
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold capitalize text-text-primary">
                              <span
                                aria-hidden="true"
                                className={[
                                  "size-[7px] rounded-full",
                                  isBlocked ? "bg-primary" : "bg-accent",
                                ].join(" ")}
                              />
                              {isBlocked ? "Blocked" : "Active"}
                            </span>
                          </td>

                          <td className="whitespace-nowrap px-4 py-4 align-middle sm:px-5">
                            <Button
                              aria-label={
                                isBlocked
                                  ? `Unblock ${displayName}`
                                  : `Block ${displayName}`
                              }
                              disabled={Boolean(pendingAction)}
                              onClick={() => void handleStatusChange(user)}
                              size="sm"
                              variant={isBlocked ? "outline" : "destructive"}
                            >
                              {isStatusPending ? (
                                <LuLoaderCircle
                                  aria-hidden="true"
                                  className="size-3.5 animate-spin"
                                />
                              ) : null}
                              {isStatusPending
                                ? isBlocked
                                  ? "Unblocking..."
                                  : "Blocking..."
                                : isBlocked
                                  ? "Unblock"
                                  : "Block"}
                            </Button>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>

          {filteredUsers.length > 0 ? (
            <motion.nav
              aria-label="Pagination"
              className="flex items-center justify-end gap-3 pt-0.5 text-xs text-text-muted"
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
                onClick={() => setPage(Math.min(totalPages, currentPage + 1))}
                size="sm"
                variant="outline"
              >
                <LuChevronRight aria-hidden="true" className="size-4" />
              </Button>
            </motion.nav>
          ) : null}
        </motion.div>
      )}
    </motion.div>
  );
}
