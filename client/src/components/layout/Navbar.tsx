"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Container } from "@/components/ui/Container";
import { BrandLockup } from "./BrandLockup";
import { ThemeToggle } from "./ThemeToggle";

type NavLink = {
  href: string;
  label: string;
};

const loggedOutLinks: NavLink[] = [
  { href: "/donation-requests", label: "Donation requests" },
  { href: "/login", label: "Login" },
];

const loggedInLinks: NavLink[] = [
  { href: "/donation-requests", label: "Donation requests" },
  { href: "/funding", label: "Funding" },
];

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function NavLinks({
  links,
  onNavigate,
}: {
  links: NavLink[];
  onNavigate?: () => void;
}) {
  return (
    <>
      {links.map(({ href, label }) => (
        <Link
          key={href}
          className="rounded-sm text-[13px] font-semibold text-text-muted transition-colors hover:text-primary-text"
          href={href}
          onClick={onNavigate}
        >
          {label}
        </Link>
      ))}
    </>
  );
}

function UserMenu({ name, image }: { name: string; image?: string | null }) {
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
        <span aria-hidden="true" className="text-xs text-text-muted">
          ▾
        </span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute right-0 top-full z-50 mt-2 grid w-48 gap-1 rounded-2xl border border-border bg-surface p-2 shadow-menu"
            exit={{ opacity: 0, y: reduceMotion ? 0 : -4 }}
            initial={{ opacity: 0, y: reduceMotion ? 0 : -4 }}
            role="menu"
            transition={{ duration: reduceMotion ? 0 : 0.16 }}
          >
            <Link
              className="flex min-h-10 items-center rounded-control px-3 text-left text-[13px] font-semibold text-text-muted transition-colors hover:bg-secondary hover:text-text-primary"
              href="/dashboard"
              onClick={() => setIsOpen(false)}
              role="menuitem"
            >
              Dashboard
            </Link>
            <button
              className="flex min-h-10 items-center rounded-control px-3 text-left text-[13px] font-semibold text-primary-text transition-colors hover:bg-primary-soft disabled:opacity-60"
              disabled={isSigningOut}
              onClick={handleSignOut}
              role="menuitem"
              type="button"
            >
              {isSigningOut ? "Logging out..." : "Logout"}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Navbar() {
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;
  const links = user ? loggedInLinks : loggedOutLinks;
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-canvas/85 backdrop-blur-[16px]">
      <Container
        className="flex min-h-[82px] items-center justify-between gap-6"
        size="wide"
      >
        <BrandLockup />

        {isPending ? (
          <div className="h-9 w-32 animate-pulse rounded-full bg-secondary" />
        ) : (
          <>
            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-7 lg:flex"
            >
              <NavLinks links={links} />
              <ThemeToggle />
              {user ? (
                <UserMenu image={user.image} name={user.name} />
              ) : (
                <Link
                  className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-border bg-surface px-5 text-[13px] font-bold text-text-primary transition-colors hover:border-primary-text hover:text-primary-text"
                  href="/login"
                >
                  Login
                </Link>
              )}
            </nav>

            <div className="flex items-center gap-2 lg:hidden">
              <ThemeToggle />
              {user && <UserMenu image={user.image} name={user.name} />}
              <button
                aria-controls="mobile-navigation"
                aria-expanded={isMobileOpen}
                aria-label={isMobileOpen ? "Close menu" : "Open menu"}
                className="grid size-[42px] flex-none place-items-center rounded-[13px] border border-border bg-surface text-text-primary"
                onClick={() => setIsMobileOpen((open) => !open)}
                type="button"
              >
                <span aria-hidden="true" className="grid gap-1.5">
                  <span className="block h-0.5 w-5 rounded-full bg-current" />
                  <span className="block h-0.5 w-5 rounded-full bg-current" />
                  <span className="block h-0.5 w-5 rounded-full bg-current" />
                </span>
              </button>
            </div>
          </>
        )}
      </Container>

      <AnimatePresence>
        {isMobileOpen && !isPending && (
          <motion.nav
            animate={{ opacity: 1, y: 0 }}
            aria-label="Mobile navigation"
            className="overflow-hidden border-t border-border/70 bg-surface/95 backdrop-blur-[16px] lg:hidden"
            exit={{ opacity: 0, y: reduceMotion ? 0 : -6 }}
            id="mobile-navigation"
            initial={{ opacity: 0, y: reduceMotion ? 0 : -6 }}
            transition={{ duration: reduceMotion ? 0 : 0.18 }}
          >
            <Container className="grid gap-1 py-4" size="wide">
              <NavLinks
                links={links}
                onNavigate={() => setIsMobileOpen(false)}
              />
              {!user && (
                <Link
                  className="mt-1 inline-flex min-h-[42px] items-center justify-center rounded-full border border-border bg-surface px-5 text-[13px] font-bold text-text-primary"
                  href="/login"
                  onClick={() => setIsMobileOpen(false)}
                >
                  Login
                </Link>
              )}
              {user && (
                <Link
                  className="mt-1 inline-flex min-h-[42px] items-center justify-center rounded-full border border-border bg-surface px-5 text-[13px] font-bold text-text-primary"
                  href="/dashboard"
                  onClick={() => setIsMobileOpen(false)}
                >
                  Dashboard
                </Link>
              )}
            </Container>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
