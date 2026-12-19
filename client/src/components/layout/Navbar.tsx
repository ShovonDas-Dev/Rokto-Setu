import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { BrandLockup } from "./BrandLockup";
import { ThemeToggle } from "./ThemeToggle";

const navigationLinks = [
  { href: "/donation-requests", label: "Donation requests" },
  { href: "/login", label: "Log in" },
];

function BecomeADonorLink({ className = "" }: { className?: string }) {
  return (
    <Link
      className={[
        "inline-flex items-center justify-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-[13px] font-bold text-primary-foreground transition-colors hover:bg-primary-hover",
        className,
      ].join(" ")}
      href="/register"
    >
      Become a donor
      <svg
        aria-hidden="true"
        className="size-4"
        fill="none"
        viewBox="0 0 20 20"
      >
        <path
          d="M5.5 14.5 14.5 5.5M7 5.5h7.5V13"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
      </svg>
    </Link>
  );
}

function NavigationLinks() {
  return (
    <>
      {navigationLinks.map(({ href, label }) => (
        <Link
          className={
            label === "Log in"
              ? "rounded-full px-3 py-2 text-[13px] font-bold text-text-primary transition-colors hover:bg-secondary"
              : "rounded-sm text-[13px] font-semibold text-text-muted transition-colors hover:text-primary-text"
          }
          href={href}
          key={href}
        >
          {label}
        </Link>
      ))}
    </>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-canvas/90 backdrop-blur-[16px]">
      <Container
        className="flex min-h-[82px] items-center justify-between gap-6"
        size="wide"
      >
        <BrandLockup />

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 sm:flex"
        >
          <ThemeToggle />
          <NavigationLinks />
          <BecomeADonorLink />
        </nav>

        <div className="flex items-center gap-3 sm:hidden">
          <ThemeToggle />
          <details className="group relative">
            <summary
              aria-label="Navigation menu"
              className="grid size-[42px] cursor-pointer list-none place-items-center rounded-[13px] border border-border bg-surface text-text-primary [&::-webkit-details-marker]:hidden"
            >
              <span className="sr-only">Navigation menu</span>
              <svg
                aria-hidden="true"
                className="size-6"
                fill="none"
                viewBox="0 0 24 24"
              >
                <path
                  d="M4 5h16M4 12h16M4 19h16"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="1.8"
                />
              </svg>
            </summary>
            <nav
              aria-label="Mobile navigation"
              className="absolute right-0 top-full z-50 mt-3 grid min-w-56 gap-1 rounded-2xl border border-border bg-surface p-2 shadow-menu"
            >
              <NavigationLinks />
              <BecomeADonorLink className="mt-1 w-full px-4 py-2.5" />
            </nav>
          </details>
        </div>
      </Container>
    </header>
  );
}
