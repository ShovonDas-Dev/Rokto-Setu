"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { IconType } from "react-icons";
import {
  LuClipboardList,
  LuHandCoins,
  LuHeart,
  LuHeartHandshake,
  LuHeartPulse,
  LuHouse,
  LuLayoutDashboard,
  LuLoaderCircle,
  LuLogOut,
  LuPanelLeftClose,
  LuPanelLeftOpen,
  LuSearch,
  LuUserRound,
  LuUsers,
  LuX,
} from "react-icons/lu";
import { authClient } from "@/lib/auth-client";

type AdminSidebarProps = {
  mobileOpen: boolean;
  onMobileClose: () => void;
};

type AdminNavItem = {
  label: string;
  href: string;
  icon: IconType;
  exact?: boolean;
};

type AdminNavSection = {
  title: string;
  items: AdminNavItem[];
};

const adminNavSections: AdminNavSection[] = [
  {
    title: "Workspace",
    items: [
      {
        label: "Overview",
        href: "/dashboard/admin/dashboard",
        icon: LuLayoutDashboard,
        exact: true,
      },
      {
        label: "All Requests",
        href: "/dashboard/admin/all-requests",
        icon: LuClipboardList,
      },
      {
        label: "People",
        href: "/dashboard/admin/all-users",
        icon: LuUsers,
      },
      {
        label: "Funding",
        href: "/dashboard/admin/funding",
        icon: LuHandCoins,
      },
      {
        label: "My Profile",
        href: "/profile",
        icon: LuUserRound,
      },
    ],
  },
  {
    title: "Discover",
    items: [
      {
        label: "Find a Donor",
        href: "/search",
        icon: LuSearch,
      },
      {
        label: "Open Requests",
        href: "/donation-requests",
        icon: LuHeart,
      },
    ],
  },
];

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "AD";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function isActive(pathname: string, item: AdminNavItem) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function AdminNavLink({
  item,
  active,
  collapsed,
  onNavigate,
}: {
  item: AdminNavItem;
  active: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;

  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={[
        "group relative flex min-h-11 items-center rounded-xl text-[13px] transition-colors",
        collapsed ? "justify-center px-0" : "gap-3 px-3",
        active
          ? "bg-primary-soft font-bold text-primary-text"
          : "font-semibold text-text-muted hover:bg-secondary hover:text-text-primary",
      ].join(" ")}
      href={item.href}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
    >
      <Icon
        aria-hidden="true"
        className={[
          "size-[18px] flex-none transition-colors",
          active
            ? "text-primary-text"
            : "text-text-muted group-hover:text-text-primary",
        ].join(" ")}
      />
      <span className={collapsed ? "sr-only" : "truncate"}>{item.label}</span>
    </Link>
  );
}

function SidebarContent({
  collapsed,
  onNavigate,
  onToggleCollapse,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
  onToggleCollapse?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const user = session?.user as
    | { name?: string | null; image?: string | null; role?: string | null }
    | undefined;
  const displayName = user?.name?.trim() || "Admin";
  const displayRole = user?.role
    ? `${user.role.charAt(0).toUpperCase()}${user.role.slice(1)}`
    : "Admin";

  async function handleSignOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await authClient.signOut();
      onNavigate?.();
      router.push("/login");
      router.refresh();
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface text-text-primary">
      <div
        className={[
          "flex shrink-0 items-center justify-between py-5",
          collapsed ? "px-2.5" : "gap-3 px-5",
        ].join(" ")}
      >
        <Link
          aria-label="RoktoSetu admin dashboard"
          className="inline-flex min-w-0 items-center gap-2.5"
          href="/dashboard/admin/dashboard"
          onClick={onNavigate}
        >
          <span className="grid size-9 flex-none place-items-center rounded-[12px] bg-primary text-primary-foreground shadow-[0_8px_18px_rgb(179_18_45_/_22%)]">
            <LuHeartPulse aria-hidden="true" className="size-5" />
          </span>
          {!collapsed ? (
            <span className="min-w-0 leading-none">
              <span className="block truncate font-display text-[17px] font-extrabold tracking-[-0.04em] text-text-primary">
                Rokto<span className="text-primary-text">Setu</span>
              </span>
              <span className="mt-1 block text-[8px] font-extrabold uppercase tracking-[0.18em] text-text-muted">
                Admin Panel
              </span>
            </span>
          ) : null}
        </Link>

        {onNavigate ? (
          <button
            aria-label="Close menu"
            className="inline-flex size-8 flex-none items-center justify-center rounded-lg border border-border bg-surface text-text-muted transition-colors hover:bg-secondary hover:text-text-primary lg:hidden"
            onClick={onNavigate}
            type="button"
          >
            <LuX aria-hidden="true" className="size-[18px]" />
          </button>
        ) : onToggleCollapse ? (
          <button
            aria-controls="admin-sidebar-panel"
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="inline-flex size-8 flex-none items-center justify-center rounded-lg border border-border bg-surface text-text-muted transition-colors hover:border-input hover:bg-secondary hover:text-text-primary"
            onClick={onToggleCollapse}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            type="button"
          >
            {collapsed ? (
              <LuPanelLeftOpen aria-hidden="true" className="size-[17px]" />
            ) : (
              <LuPanelLeftClose aria-hidden="true" className="size-[17px]" />
            )}
          </button>
        ) : null}
      </div>

      <div className={collapsed ? "mb-4 shrink-0" : "mb-5 shrink-0 px-4"}>
        <Link
          aria-label={`${displayName}, ${displayRole}`}
          className={[
            "flex items-center border border-border bg-surface-muted transition-colors hover:border-primary/25 hover:bg-primary-soft",
            collapsed
              ? "mx-auto size-12 justify-center rounded-2xl"
              : "gap-3 rounded-2xl p-3",
          ].join(" ")}
          href="/profile"
          onClick={onNavigate}
          title={collapsed ? `${displayName} · ${displayRole}` : undefined}
        >
          <span className="grid size-10 flex-none place-items-center overflow-hidden rounded-full bg-primary-soft text-xs font-extrabold text-primary-text ring-2 ring-surface">
            {user?.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img alt="" className="size-full object-cover" src={user.image} />
            ) : (
              getInitials(displayName)
            )}
          </span>
          {!collapsed ? (
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-bold text-text-primary">
                {displayName}
              </span>
              <span className="mt-0.5 block truncate text-[11px] font-medium text-text-muted">
                {displayRole}
              </span>
            </span>
          ) : null}
        </Link>
      </div>

      <nav
        aria-label="Admin navigation"
        className={[
          "min-h-0 flex-1 overflow-y-auto pb-4 [scrollbar-width:thin]",
          collapsed ? "px-3" : "px-4",
        ].join(" ")}
      >
        <div className="grid gap-5">
          {adminNavSections.map((section, sectionIndex) => (
            <div key={section.title}>
              {collapsed && sectionIndex > 0 ? (
                <div
                  aria-hidden="true"
                  className="mx-auto mb-2 h-px w-8 bg-border"
                />
              ) : null}
              <p
                className={
                  collapsed
                    ? "sr-only"
                    : "px-3 pb-2 text-[10px] font-extrabold uppercase tracking-[0.16em] text-text-muted"
                }
              >
                {section.title}
              </p>
              <ul className="grid gap-1">
                {section.items.map((item) => (
                  <li key={item.href}>
                    <AdminNavLink
                      active={isActive(pathname, item)}
                      collapsed={collapsed}
                      item={item}
                      onNavigate={onNavigate}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      <div className="shrink-0 border-t border-border pb-4 pt-4">
        {collapsed ? (
          <div
            className="mx-auto grid size-11 place-items-center rounded-2xl border border-primary/20 bg-gradient-to-br from-primary-soft via-primary-soft to-surface text-primary-text"
            title="Care starts here"
          >
            <LuHeartHandshake aria-hidden="true" className="size-5" />
            <span className="sr-only">Care starts here</span>
          </div>
        ) : (
          <div className="relative mx-4 overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary-soft via-primary-soft to-surface p-4">
            <span
              aria-hidden="true"
              className="absolute -right-5 -top-5 size-16 rounded-full bg-primary/10"
            />
            <span className="relative grid size-9 place-items-center rounded-xl bg-surface text-primary-text shadow-[0_6px_16px_rgb(179_18_45_/_14%)]">
              <LuHeartHandshake aria-hidden="true" className="size-[18px]" />
            </span>
            <p className="relative mt-3 text-[13px] font-extrabold tracking-[-0.01em] text-text-primary">
              Care starts here
            </p>
            <p className="relative mt-1 text-[11.5px] leading-[1.55] text-text-muted">
              Every donation keeps the bridge between donors and patients
              strong.
            </p>
          </div>
        )}

        <div
          className={[
            "mt-3 grid gap-1",
            collapsed ? "justify-center px-3" : "px-3",
          ].join(" ")}
        >
          <Link
            className={[
              "transition-colors hover:bg-secondary hover:text-text-primary",
              collapsed
                ? "mx-auto flex size-11 items-center justify-center rounded-xl text-text-muted"
                : "flex min-h-11 items-center gap-3 rounded-xl px-3 text-[13px] font-semibold text-text-muted",
            ].join(" ")}
            href="/"
            onClick={onNavigate}
            title={collapsed ? "Visit Home" : undefined}
          >
            <LuHouse aria-hidden="true" className="size-[18px] flex-none" />
            <span className={collapsed ? "sr-only" : "truncate"}>
              Visit Home
            </span>
          </Link>

          <button
            aria-label={isSigningOut ? "Logging out" : "Log out"}
            className={[
              "transition-colors hover:bg-primary-soft disabled:cursor-not-allowed disabled:opacity-60",
              collapsed
                ? "mx-auto flex size-11 items-center justify-center rounded-xl text-primary-text"
                : "flex min-h-11 items-center gap-3 rounded-xl px-3 text-left text-[13px] font-semibold text-primary-text",
            ].join(" ")}
            disabled={isSigningOut}
            onClick={handleSignOut}
            title={collapsed ? "Log out" : undefined}
            type="button"
          >
            {isSigningOut ? (
              <LuLoaderCircle
                aria-hidden="true"
                className="size-[18px] flex-none animate-spin"
              />
            ) : (
              <LuLogOut aria-hidden="true" className="size-[18px] flex-none" />
            )}
            <span className={collapsed ? "sr-only" : "truncate"}>
              {isSigningOut ? "Logging out..." : "Log Out"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function AdminSidebar({
  mobileOpen,
  onMobileClose,
}: AdminSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const reduceMotion = useReducedMotion();

  return (
    <>
      <aside
        className={[
          "sticky top-0 hidden h-screen flex-none border-r border-border bg-surface text-text-primary transition-[width] duration-200 ease-out motion-reduce:transition-none lg:flex lg:flex-col",
          collapsed ? "w-[88px]" : "w-[280px]",
        ].join(" ")}
        id="admin-sidebar-panel"
      >
        <SidebarContent
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((value) => !value)}
        />
      </aside>

      <AnimatePresence>
        {mobileOpen ? (
          <div
            aria-label="Admin dashboard menu"
            aria-modal="true"
            className="fixed inset-0 z-50 lg:hidden"
            role="dialog"
          >
            <motion.button
              aria-label="Close menu overlay"
              className="absolute inset-0 bg-black/45"
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              initial={{ opacity: 0 }}
              onClick={onMobileClose}
              transition={{ duration: reduceMotion ? 0 : 0.18 }}
              type="button"
            />
            <motion.aside
              animate={{ x: 0 }}
              className="absolute inset-y-0 left-0 flex w-[min(300px,85vw)] flex-col border-r border-border bg-surface text-text-primary shadow-menu"
              exit={{ x: reduceMotion ? 0 : "-100%" }}
              initial={{ x: reduceMotion ? 0 : "-100%" }}
              transition={{
                duration: reduceMotion ? 0 : 0.2,
                ease: "easeOut",
              }}
            >
              <SidebarContent
                collapsed={false}
                onNavigate={onMobileClose}
              />
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
