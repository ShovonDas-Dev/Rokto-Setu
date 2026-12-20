"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  LuMenu,
  LuBell,
  LuChevronDown,
  LuLogOut,
  LuUser,
  LuHouse,
} from "react-icons/lu";
import { authClient } from "@/lib/auth-client";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { getNavForRole } from "./dashboard-nav";
import type { DashboardRole } from "@/lib/dashboard";

type DashboardTopbarProps = {
  role: DashboardRole;
  userName: string;
  userImage?: string | null;
  onMenuOpen: () => void;
};

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function resolvePageTitle(role: DashboardRole, pathname: string): string {
  const sections = getNavForRole(role);
  for (const section of sections) {
    for (const item of section.items) {
      if (item.href === "/profile") continue;
      if (item.href === `/dashboard/${role}`) {
        if (pathname === item.href) return item.label;
      } else if (pathname === item.href || pathname.startsWith(`${item.href}/`)) {
        return item.label;
      }
    }
  }
  if (pathname === "/profile") return "Profile";
  return "Dashboard";
}

function UserMenu({
  name,
  image,
}: {
  name: string;
  image?: string | null;
}) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  async function handleSignOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await authClient.signOut();
      setIsOpen(false);
      router.push("/");
      router.refresh();
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-border bg-surface py-1.5 pl-1.5 pr-3 text-[13px] font-bold text-text-primary transition-colors hover:bg-secondary"
        disabled={isSigningOut}
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        <span className="grid size-8 flex-none place-items-center overflow-hidden rounded-full bg-primary-soft text-[11px] font-extrabold text-primary-text">
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img alt="" className="size-full object-cover" src={image} />
          ) : (
            getInitials(name)
          )}
        </span>
        <span className="hidden max-w-28 truncate sm:inline">{name}</span>
        <LuChevronDown
          aria-hidden="true"
          className={[
            "size-4 text-text-muted transition-transform",
            isOpen ? "rotate-180" : "",
          ].join(" ")}
        />
      </button>

      <AnimatePresence>
        {isOpen ? (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute right-0 top-full z-50 mt-2 grid w-52 gap-1 rounded-2xl border border-border bg-surface p-2 shadow-menu"
            exit={{ opacity: 0, y: reduceMotion ? 0 : -4 }}
            initial={{ opacity: 0, y: reduceMotion ? 0 : -4 }}
            role="menu"
            transition={{ duration: reduceMotion ? 0 : 0.16 }}
          >
            <Link
              className="flex min-h-10 items-center gap-2 rounded-control px-3 text-[13px] font-semibold text-text-muted transition-colors hover:bg-secondary hover:text-text-primary"
              href="/profile"
              onClick={() => setIsOpen(false)}
              role="menuitem"
            >
              <LuUser aria-hidden="true" className="size-4" />
              Profile
            </Link>
            <Link
              className="flex min-h-10 items-center gap-2 rounded-control px-3 text-[13px] font-semibold text-text-muted transition-colors hover:bg-secondary hover:text-text-primary"
              href="/"
              onClick={() => setIsOpen(false)}
              role="menuitem"
            >
              <LuHouse aria-hidden="true" className="size-4" />
              Home
            </Link>
            <div className="my-1 h-px bg-border" role="separator" />
            <button
              className="flex min-h-10 items-center gap-2 rounded-control px-3 text-left text-[13px] font-semibold text-primary-text transition-colors hover:bg-primary-soft disabled:opacity-60"
              disabled={isSigningOut}
              onClick={handleSignOut}
              role="menuitem"
              type="button"
            >
              <LuLogOut aria-hidden="true" className="size-4" />
              {isSigningOut ? "Logging out..." : "Logout"}
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function DashboardTopbar({
  role,
  userName,
  userImage,
  onMenuOpen,
}: DashboardTopbarProps) {
  const pathname = usePathname();
  const title = resolvePageTitle(role, pathname);

  return (
    <header className="sticky top-0 z-30 flex min-h-[72px] items-center justify-between gap-4 border-b border-border/70 bg-canvas/85 px-4 backdrop-blur-[16px] sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          aria-label="Open menu"
          className="inline-flex size-10 flex-none items-center justify-center rounded-control border border-border bg-surface text-text-primary transition-colors hover:bg-secondary lg:hidden"
          onClick={onMenuOpen}
          type="button"
        >
          <LuMenu aria-hidden="true" className="size-5" />
        </button>
        <div className="min-w-0">
          <p className="truncate font-display text-lg font-extrabold tracking-[-0.03em] text-text-primary sm:text-xl">
            {title}
          </p>
          <p className="hidden text-[11px] text-text-muted sm:block">
            Manage your RoktoSetu activity
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <button
          aria-label="Notifications (coming soon)"
          className="relative inline-flex size-10 flex-none items-center justify-center rounded-full border border-border bg-surface text-text-muted transition-colors hover:bg-secondary hover:text-text-primary"
          type="button"
        >
          <LuBell aria-hidden="true" className="size-[18px]" />
          <span className="absolute right-2 top-2 size-2 rounded-full bg-primary ring-2 ring-surface" />
        </button>
        <ThemeToggle />
        <UserMenu image={userImage} name={userName} />
      </div>
    </header>
  );
}
