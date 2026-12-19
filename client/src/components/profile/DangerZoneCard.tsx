"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FiAlertTriangle, FiLogOut, FiX } from "react-icons/fi";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

type DangerAction = "deactivate" | "delete";

const CONFIRMATION_TEXT: Record<DangerAction, string> = {
  deactivate: "DEACTIVATE",
  delete: "DELETE",
};

export function DangerZoneCard() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDivElement>(null);
  const confirmInputRef = useRef<HTMLInputElement>(null);

  const [isSigningOut, setIsSigningOut] = useState(false);
  const [action, setAction] = useState<DangerAction | null>(null);
  const [confirmation, setConfirmation] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!action) return;
    confirmInputRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeModal();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [action]);

  async function handleLogout() {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await authClient.signOut();
      router.push("/");
      router.refresh();
    } finally {
      setIsSigningOut(false);
    }
  }

  function openModal(nextAction: DangerAction) {
    setAction(nextAction);
    setConfirmation("");
    setNotice(null);
  }

  function closeModal() {
    setAction(null);
    setConfirmation("");
  }

  async function handleConfirm() {
    if (!action || confirmation.trim() !== CONFIRMATION_TEXT[action]) return;

    setIsSubmitting(true);
    try {
      // TODO: connect deactivate/delete account API with Better Auth + MongoDB.
      setNotice(
        `${action === "delete" ? "Delete" : "Deactivate"} account request is awaiting API wiring. Your account is unchanged.`,
      );
      closeModal();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card
      aria-labelledby="danger-zone-heading"
      className="grid gap-5 border-error/30 bg-[color-mix(in_srgb,var(--color-error)_4%,var(--color-surface))]"
    >
      <div className="grid gap-1">
        <p className="auth-eyebrow !text-error">Account actions</p>
        <h2
          className="text-lg font-extrabold tracking-[-0.03em] text-text-primary"
          id="danger-zone-heading"
        >
          Danger zone
        </h2>
        <p className="text-sm text-text-muted">
          Manage your sessions and account availability.
        </p>
      </div>

      {notice && (
        <p
          aria-live="polite"
          className="rounded-control border border-border bg-surface px-3 py-2.5 text-sm font-medium text-text-primary"
          role="status"
        >
          {notice}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <Button
          onClick={() => void handleLogout()}
          type="button"
          variant="outline"
          disabled={isSigningOut}
        >
          <FiLogOut aria-hidden="true" className="size-4" />
          {isSigningOut ? "Logging out..." : "Logout"}
        </Button>
        <Button
          onClick={() => openModal("deactivate")}
          type="button"
          variant="secondary"
        >
          Deactivate account
        </Button>
        <Button
          onClick={() => openModal("delete")}
          type="button"
          variant="destructive"
        >
          Delete account
        </Button>
      </div>

      {action && (
        <div
          aria-labelledby="danger-modal-title"
          aria-modal="true"
          className="fixed inset-0 z-[100] grid place-items-center bg-black/50 px-4 py-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
          ref={dialogRef}
          role="dialog"
        >
          <div className="grid w-full max-w-md gap-4 rounded-card border border-border bg-surface p-6 shadow-menu">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="grid size-10 flex-none place-items-center rounded-full bg-primary-soft text-error [&>svg]:size-5"
                >
                  <FiAlertTriangle />
                </span>
                <div className="grid gap-1">
                  <h3
                    className="text-lg font-extrabold tracking-[-0.03em] text-text-primary"
                    id="danger-modal-title"
                  >
                    {action === "delete" ? "Delete account" : "Deactivate account"}
                  </h3>
                  <p className="text-sm text-text-muted">
                    Type{" "}
                    <strong className="font-bold text-text-primary">
                      {CONFIRMATION_TEXT[action]}
                    </strong>{" "}
                    to confirm. This demo will not change your account yet.
                  </p>
                </div>
              </div>
              <button
                aria-label="Close dialog"
                className="grid size-8 flex-none place-items-center rounded-full text-text-muted transition-colors hover:text-text-primary"
                onClick={closeModal}
                type="button"
              >
                <FiX aria-hidden="true" className="size-4" />
              </button>
            </div>

            <label className="grid gap-1.5">
              <span className="text-sm font-medium text-text-primary">
                Confirmation text
              </span>
              <input
                aria-describedby="danger-confirmation-hint"
                autoComplete="off"
                className="min-h-[42px] w-full rounded-control border border-input bg-surface px-3 text-sm text-text-primary outline-none transition focus:border-primary focus:ring-3 focus:ring-primary/15"
                onChange={(event) => setConfirmation(event.target.value)}
                ref={confirmInputRef}
                type="text"
                value={confirmation}
              />
              <small className="text-xs text-text-muted" id="danger-confirmation-hint">
                Exact uppercase text is required.
              </small>
            </label>

            <div className="flex flex-wrap justify-end gap-2">
              <Button onClick={closeModal} type="button" variant="secondary">
                Cancel
              </Button>
              <Button
                disabled={confirmation.trim() !== CONFIRMATION_TEXT[action] || isSubmitting}
                onClick={() => void handleConfirm()}
                type="button"
                variant="destructive"
              >
                {isSubmitting ? "Working..." : "Confirm"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
