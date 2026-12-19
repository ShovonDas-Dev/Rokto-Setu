"use client";

import Link from "next/link";
import { FiArrowLeft } from "react-icons/fi";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

export function AuthTopBar() {
  return (
    <div className="flex items-center justify-between gap-3">
      <Link
        className="inline-flex w-fit items-center gap-2 text-[11px] font-bold text-text-muted transition-colors hover:text-primary-text"
        href="/"
      >
        <FiArrowLeft aria-hidden="true" />
        Back to home
      </Link>
      <ThemeToggle />
    </div>
  );
}
