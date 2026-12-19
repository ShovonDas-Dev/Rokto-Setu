"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { FiCheckCircle, FiEye, FiEyeOff, FiLock } from "react-icons/fi";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { authClient } from "@/lib/auth-client";

export type ChangePasswordValues = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

type FieldErrors = Partial<Record<keyof ChangePasswordValues, string>>;

type ChangePasswordCardProps = {
  onSubmitPassword?: (values: ChangePasswordValues) => Promise<void> | void;
};

const MIN_PASSWORD_LENGTH = 8;

function validate(values: ChangePasswordValues): FieldErrors {
  const errors: FieldErrors = {};

  if (!values.currentPassword) {
    errors.currentPassword = "Enter your current password.";
  }

  if (!values.newPassword) {
    errors.newPassword = "Enter a new password.";
  } else if (values.newPassword.length < MIN_PASSWORD_LENGTH) {
    errors.newPassword = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Confirm your new password.";
  } else if (values.newPassword !== values.confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}

function PasswordToggle({
  shown,
  onToggle,
  label,
}: {
  shown: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      aria-label={label}
      className="grid size-8 place-items-center rounded-full text-text-muted transition-colors hover:text-text-primary"
      onClick={onToggle}
      type="button"
    >
      {shown ? (
        <FiEyeOff aria-hidden="true" className="size-4" />
      ) : (
        <FiEye aria-hidden="true" className="size-4" />
      )}
    </button>
  );
}

export function ChangePasswordCard({ onSubmitPassword }: ChangePasswordCardProps) {
  const [formData, setFormData] = useState<ChangePasswordValues>({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  function updateField(key: keyof ChangePasswordValues, value: string) {
    setFormData((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: undefined }));
    setNotice(null);
    setError(null);
  }

async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    setNotice(null);
    setError(null);

    const errors = validate(formData);
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) return;

    setIsPending(true);
    try {
      if (onSubmitPassword) {
        await onSubmitPassword(formData);
      } else {
        const { error: authError } = await authClient.changePassword({
          currentPassword: formData.currentPassword,
          newPassword: formData.newPassword,
          revokeOtherSessions: false, 
        });

        if (authError) {
          throw new Error(authError.message || "Could not change your password.");
        }
      }

      setNotice("Password updated.");
      setFormData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (submitError) {
      setError(
        submitError instanceof Error && submitError.message
          ? submitError.message
          : "Could not change your password. Please try again.",
      );
    } finally {
      setIsPending(false);
    }
  }

  return (
    <section aria-labelledby="change-password-heading">
      <Card className="grid gap-5">
      <div className="grid gap-1">
        <p className="auth-eyebrow">Security</p>
        <h2
          className="text-lg font-extrabold tracking-[-0.03em] text-text-primary"
          id="change-password-heading"
        >
          Change password
        </h2>
        <p className="text-sm text-text-muted">
          Use at least {MIN_PASSWORD_LENGTH} characters for a new password.
        </p>
      </div>

      <form className="grid gap-5" noValidate onSubmit={handleSubmit}>
        {error && (
          <p
            aria-live="polite"
            className="rounded-control border border-error/30 bg-primary-soft px-3 py-2.5 text-sm font-medium text-error"
            role="alert"
          >
            {error}
          </p>
        )}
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

        <Input
          autoComplete="current-password"
          disabled={isPending}
          error={fieldErrors.currentPassword}
          icon={<FiLock aria-hidden="true" />}
          label="Current password"
          name="currentPassword"
          onChange={(event) => updateField("currentPassword", event.target.value)}
          required
          trailing={
            <PasswordToggle
              label={showCurrent ? "Hide current password" : "Show current password"}
              onToggle={() => setShowCurrent((value) => !value)}
              shown={showCurrent}
            />
          }
          type={showCurrent ? "text" : "password"}
          value={formData.currentPassword}
        />
        <Input
          autoComplete="new-password"
          disabled={isPending}
          error={fieldErrors.newPassword}
          icon={<FiLock aria-hidden="true" />}
          label="New password"
          name="newPassword"
          onChange={(event) => updateField("newPassword", event.target.value)}
          required
          trailing={
            <PasswordToggle
              label={showNew ? "Hide new password" : "Show new password"}
              onToggle={() => setShowNew((value) => !value)}
              shown={showNew}
            />
          }
          type={showNew ? "text" : "password"}
          value={formData.newPassword}
        />
        <Input
          autoComplete="new-password"
          disabled={isPending}
          error={fieldErrors.confirmPassword}
          icon={<FiLock aria-hidden="true" />}
          label="Confirm new password"
          name="confirmPassword"
          onChange={(event) => updateField("confirmPassword", event.target.value)}
          required
          trailing={
            <PasswordToggle
              label={
                showConfirm ? "Hide confirmed password" : "Show confirmed password"
              }
              onToggle={() => setShowConfirm((value) => !value)}
              shown={showConfirm}
            />
          }
          type={showConfirm ? "text" : "password"}
          value={formData.confirmPassword}
        />

        <div className="flex justify-end">
          <Button disabled={isPending} type="submit">
            {isPending ? "Updating..." : "Update password"}
          </Button>
        </div>
      </form>
      </Card>
    </section>
  );
}
