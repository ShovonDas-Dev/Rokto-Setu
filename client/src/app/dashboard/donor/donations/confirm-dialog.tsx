"use client";

import { LuLoaderCircle, LuX } from "react-icons/lu";
import { Button } from "@/components/ui/Button";

type ConfirmDialogProps = {
  title: string;
  description: string;
  confirmLabel: string;
  dismissLabel: string;
  isBusy: boolean;
  errorMessage?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

// Small confirm dialog used before complete / cancel actions.
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  dismissLabel,
  isBusy,
  errorMessage,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  function handleCancel() {
    if (isBusy) return;
    onCancel();
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
      onClick={handleCancel}
      role="presentation"
    >
      <div
        aria-labelledby="confirm-dialog-title"
        aria-modal="true"
        className="w-full max-w-[440px] rounded-[22px] border border-border bg-surface p-6 shadow-card"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2
            className="m-0 text-lg font-bold text-text-primary"
            id="confirm-dialog-title"
          >
            {title}
          </h2>
          <Button
            aria-label="Close dialog"
            disabled={isBusy}
            onClick={handleCancel}
            size="sm"
            variant="outline"
          >
            <LuX aria-hidden="true" className="size-4" />
          </Button>
        </div>

        <p className="m-0 text-sm leading-relaxed text-text-muted">
          {description}
        </p>

        {errorMessage ? (
          <p className="m-0 mt-3 text-sm text-error" role="alert">
            {errorMessage}
          </p>
        ) : null}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button disabled={isBusy} onClick={handleCancel} variant="outline">
            {dismissLabel}
          </Button>
          <Button disabled={isBusy} onClick={onConfirm}>
            {isBusy ? (
              <>
                <LuLoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin"
                />
                Working...
              </>
            ) : (
              confirmLabel
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
