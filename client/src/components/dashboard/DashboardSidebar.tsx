"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { LuX } from "react-icons/lu";
import { BrandLockup } from "@/components/layout/BrandLockup";
import { AdminSidebar } from "./AdminSidebar";
import {
  getNavForRole,
  roleMeta,
  type DashboardNavItem,
} from "./dashboard-nav";
import type { DashboardRole } from "@/lib/dashboard";

type DashboardSidebarProps = {
  role: DashboardRole;
  mobileOpen: boolean;
  onMobileClose: () => void;
};

function isActive(pathname: string, href: string) {
  if (href === "/profile" || href === "/dashboard") {
    return pathname === href;
  }
  // exact match for role home, prefix match for sub-pages
  if (href === `/dashboard/${href.split("/")[2]}` && href.split("/").length === 3) {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLink({
  item,
  active,
  onNavigate,
}: {
  item: DashboardNavItem;
  active: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;
  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={[
        "group flex min-h-[44px] items-center gap-3 rounded-button px-3 text-[13px] font-semibold transition-colors",
        active
          ? "bg-primary text-primary-foreground shadow-[0_8px_18px_rgb(179_18_45_/_22%)]"
          : "text-text-muted hover:bg-primary-soft hover:text-primary-text",
      ].join(" ")}
      href={item.href}
      onClick={onNavigate}
    >
      <Icon
        aria-hidden="true"
        className={[
          "size-[18px] flex-none",
          active ? "text-primary-foreground" : "text-text-muted group-hover:text-primary-text",
        ].join(" ")}
      />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function SidebarContent({
  role,
  onNavigate,
}: {
  role: DashboardRole;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const sections = getNavForRole(role);
  const meta = roleMeta[role];
  const RoleIcon = meta.icon;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-3 px-5 py-5">
        <BrandLockup />
        {onNavigate ? (
          <button
            aria-label="Close menu"
            className="inline-flex size-10 items-center justify-center rounded-control border border-border bg-surface text-text-muted transition-colors hover:text-text-primary lg:hidden"
            onClick={onNavigate}
            type="button"
          >
            <LuX aria-hidden="true" className="size-5" />
          </button>
        ) : null}
      </div>

      <div className="mx-4 mb-4 rounded-card border border-border bg-surface-muted px-4 py-3">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-text-muted">
          Workspace
        </p>
        <div className="mt-2 flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-full bg-primary-soft text-primary-text">
            <RoleIcon aria-hidden="true" className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-text-primary">
              {meta.label} Dashboard
            </p>
            <p className="truncate text-[11px] text-text-muted">
              {meta.description}
            </p>
          </div>
        </div>
      </div>

      <nav aria-label="Dashboard navigation" className="flex-1 overflow-y-auto px-3 pb-6">
        <div className="grid gap-5">
          {sections.map((section) => (
            <div key={section.title}>
              <p className="px-3 pb-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-text-muted">
                {section.title}
              </p>
              <ul className="grid gap-1">
                {section.items.map((item) => (
                  <li key={item.href}>
                    <NavLink
                      active={isActive(pathname, item.href)}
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

      <div className="border-t border-border px-5 py-4">
        <p className="text-[11px] leading-relaxed text-text-muted">
          RoktoSetu &middot; Connecting donors across Bangladesh.
        </p>
      </div>
    </div>
  );
}

export function DashboardSidebar({
  role,
  mobileOpen,
  onMobileClose,
}: DashboardSidebarProps) {
  if (role === "admin") {
    return (
      <AdminSidebar
        mobileOpen={mobileOpen}
        onMobileClose={onMobileClose}
      />
    );
  }

  return (
    <DefaultDashboardSidebar
      mobileOpen={mobileOpen}
      onMobileClose={onMobileClose}
      role={role}
    />
  );
}

function DefaultDashboardSidebar({
  role,
  mobileOpen,
  onMobileClose,
}: DashboardSidebarProps) {
  const reduceMotion = useReducedMotion();

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden w-[280px] flex-none border-r border-border bg-surface lg:flex lg:flex-col">
        <SidebarContent role={role} />
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Dashboard menu">
            <motion.button
              aria-label="Close menu overlay"
              className="absolute inset-0 bg-black/45"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.18 }}
              onClick={onMobileClose}
              type="button"
            />
            <motion.aside
              className="absolute inset-y-0 left-0 flex w-[min(300px,85vw)] flex-col border-r border-border bg-surface shadow-menu"
              initial={{ x: reduceMotion ? 0 : "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: reduceMotion ? 0 : "-100%" }}
              transition={{ duration: reduceMotion ? 0 : 0.2, ease: "easeOut" }}
            >
              <SidebarContent role={role} onNavigate={onMobileClose} />
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
