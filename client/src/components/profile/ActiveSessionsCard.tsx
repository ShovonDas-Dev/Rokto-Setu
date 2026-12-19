"use client";

import { useState } from "react";
import { FiCheckCircle, FiMonitor, FiSmartphone } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export type ActiveSession = {
  id: string;
  device: string;
  location: string;
  lastActive: string;
  isCurrent?: boolean;
  icon?: "desktop" | "mobile";
};

type ActiveSessionsCardProps = {
  sessions?: ActiveSession[];
  onSignOutOtherDevices?: (sessionIds: string[]) => Promise<void> | void;
};

const PLACEHOLDER_SESSIONS: ActiveSession[] = [
  {
    device: "This device",
    icon: "desktop",
    id: "current",
    isCurrent: true,
    lastActive: "Active now",
    location: "Current session",
  },
  {
    device: "Chrome on Android",
    icon: "mobile",
    id: "mobile-1",
    lastActive: "2 hours ago",
    location: "Dhaka, Bangladesh",
  },
];

export function ActiveSessionsCard({
  sessions = PLACEHOLDER_SESSIONS,
  onSignOutOtherDevices,
}: ActiveSessionsCardProps) {
  const [confirming, setConfirming] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const otherSessionIds = sessions
    .filter((session) => !session.isCurrent)
    .map((session) => session.id);

  async function handleSignOutOthers() {
    if (isPending) return;

    if (!confirming) {
      setConfirming(true);
      return;
    }

    setIsPending(true);
    try {
      // TODO: connect session revocation API with otherSessionIds.
      if (onSignOutOtherDevices) {
        await onSignOutOtherDevices(otherSessionIds);
      }
      setNotice(
        onSignOutOtherDevices
          ? "Other sessions signed out."
          : "Session revocation is awaiting API wiring.",
      );
      setConfirming(false);
    } finally {
      setIsPending(false);
    }
  }

  return (
    <section aria-labelledby="sessions-heading">
      <Card className="grid gap-5">
      <div className="grid gap-1">
        <p className="auth-eyebrow">Sessions</p>
        <h2
          className="text-lg font-extrabold tracking-[-0.03em] text-text-primary"
          id="sessions-heading"
        >
          Active devices
        </h2>
        <p className="text-sm text-text-muted">
          {sessions.length} devices currently have access to your account.
        </p>
      </div>

      {notice && (
        <p
          aria-live="polite"
          className="flex items-center gap-2 rounded-control border border-success/30 bg-secondary px-3 py-2.5 text-sm font-medium text-success"
          role="status"
        >
          <FiCheckCircle aria-hidden="true" className="size-4 flex-none" />
          {notice}
        </p>
      )}

      <ul className="grid gap-2">
        {sessions.map((session) => {
          const Icon =
            session.icon === "mobile" ? FiSmartphone : FiMonitor;

          return (
            <li
              className="flex items-center gap-3 rounded-xl border border-border bg-canvas px-3 py-3"
              key={session.id}
            >
              <span
                aria-hidden="true"
                className="grid size-10 flex-none place-items-center rounded-full bg-secondary text-primary-text [&>svg]:size-4"
              >
                <Icon />
              </span>
              <div className="grid min-w-0 flex-1 gap-0.5">
                <strong className="flex flex-wrap items-center gap-2 text-sm font-bold text-text-primary">
                  {session.device}
                  {session.isCurrent && (
                    <span className="inline-flex items-center rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-extrabold text-success">
                      Current
                    </span>
                  )}
                </strong>
                <span className="truncate text-xs text-text-muted">
                  {session.location} · {session.lastActive}
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-text-muted" aria-live="polite">
          {confirming
            ? `Sign out ${otherSessionIds.length} other device(s)? This cannot be undone.`
            : "Review devices before signing them out."}
        </p>
        <Button
          disabled={isPending || otherSessionIds.length === 0}
          onClick={() => void handleSignOutOthers()}
          type="button"
          variant={confirming ? "destructive" : "outline"}
        >
          {isPending
            ? "Signing out..."
            : confirming
              ? "Confirm sign out"
              : "Sign out from other devices"}
        </Button>
      </div>
      </Card>
    </section>
  );
}
