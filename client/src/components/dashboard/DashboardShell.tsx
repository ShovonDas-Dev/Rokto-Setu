"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { DashboardSidebar } from "./DashboardSidebar";
import { DashboardTopbar } from "./DashboardTopbar";
import type { DashboardRole } from "@/lib/dashboard";

type DashboardShellProps = {
  role: DashboardRole;
  userName: string;
  userImage?: string | null;
  children: React.ReactNode;
};

export function DashboardShell({
  role,
  userName,
  userImage,
  children,
}: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  return (
    <div className="flex min-h-screen bg-canvas text-text-primary">
      <DashboardSidebar
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        role={role}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardTopbar
          onMenuOpen={() => setMobileOpen(true)}
          role={role}
          userImage={userImage}
          userName={userName}
        />

        <motion.main
          animate={{ opacity: 1, y: 0 }}
          className="flex-1 px-4 py-6 sm:px-6 sm:py-8"
          id="main-content"
          initial={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
          tabIndex={-1}
          transition={{ duration: reduceMotion ? 0 : 0.22, ease: "easeOut" }}
        >
          <div className="mx-auto w-full max-w-[1400px]">{children}</div>
        </motion.main>

        <footer className="border-t border-border px-4 py-4 text-[11px] text-text-muted sm:px-6">
          <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <p>&copy; {new Date().getFullYear()} RoktoSetu. All rights reserved.</p>
            <p>Every donation is a bridge to hope.</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
