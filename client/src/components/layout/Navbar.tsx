"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Container } from "@/components/ui/Container";
import { BrandLockup } from "./BrandLockup";
import { ThemeToggle } from "./ThemeToggle";

const loggedOutLinks = [
  { href: "/donation-requests", label: "Donation requests" },
  { href: "/login", label: "Log in" },
];

const loggedInLinks = [
  { href: "/donation-requests", label: "Donation requests" },
  { href: "/funding", label: "Funding" },
  { href: "/dashboard", label: "Dashboard" },
];

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function BecomeADonorLink({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/register"
      className={`inline-flex items-center justify-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-[13px] font-bold text-primary-foreground transition-colors hover:bg-primary-hover ${className}`}
    >
      Become a donor ↗
    </Link>
  );
}

function NavLinks({
  links,
}: {
  links: { href: string; label: string }[];
}) {
  return (
    <>
      {links.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          className={
            label === "Log in"
              ? "rounded-full px-3 py-2 text-[13px] font-bold text-text-primary transition-colors hover:bg-secondary"
              : "rounded-sm text-[13px] font-semibold text-text-muted transition-colors hover:text-primary-text"
          }
        >
          {label}
        </Link>
      ))}
    </>
  );
}

function UserMenu({ name, image }: { name: string; image?: string | null }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setIsOpen(false);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [isOpen]);

  async function handleSignOut() {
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
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        disabled={isSigningOut}
        onClick={() => setIsOpen((prev) => !prev)}
        className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-border bg-surface py-1.5 pl-1.5 pr-3 text-[13px] font-bold text-text-primary transition-colors hover:bg-secondary"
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
        <span className="text-xs text-text-muted">▾</span>
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 grid w-48 gap-1 rounded-2xl border border-border bg-surface p-2 shadow-menu"
        >
          <button
            type="button"
            disabled
            role="menuitem"
            className="flex min-h-10 items-center rounded-control px-3 text-left text-[13px] font-semibold text-text-muted"
          >
            Profile
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={isSigningOut}
            onClick={handleSignOut}
            className="flex min-h-10 items-center rounded-control px-3 text-left text-[13px] font-semibold text-primary-text transition-colors hover:bg-primary-soft disabled:opacity-60"
          >
            {isSigningOut ? "Logging out..." : "Logout"}
          </button>
        </div>
      )}
    </div>
  );
}

export function Navbar() {
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;
  const links = user ? loggedInLinks : loggedOutLinks;

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-canvas/90 backdrop-blur-[16px]">
      <Container
        className="flex min-h-[82px] items-center justify-between gap-6"
        size="wide"
      >
        <BrandLockup />

        {isPending ? (
          <div className="h-9 w-32 animate-pulse rounded-full bg-secondary" />
        ) : (
          <>
            {/* Desktop */}
            <nav className="hidden items-center gap-6 sm:flex">
              <ThemeToggle />
              <NavLinks links={links} />
              {user ? (
                <UserMenu image={user.image} name={user.name} />
              ) : (
                <BecomeADonorLink />
              )}
            </nav>

            {/* Mobile */}
            <div className="flex items-center gap-3 sm:hidden">
              <ThemeToggle />
              <details className="relative">
                <summary className="grid size-[42px] cursor-pointer list-none place-items-center rounded-[13px] border border-border bg-surface text-text-primary [&::-webkit-details-marker]:hidden">
                  ☰
                </summary>
                <nav className="absolute right-0 top-full z-50 mt-3 grid min-w-56 gap-1 rounded-2xl border border-border bg-surface p-2 shadow-menu">
                  <NavLinks links={links} />
                  {!user && <BecomeADonorLink className="mt-1 w-full px-4" />}
                </nav>
              </details>
              {user && <UserMenu image={user.image} name={user.name} />}
            </div>
          </>
        )}
      </Container>
    </header>
  );
}