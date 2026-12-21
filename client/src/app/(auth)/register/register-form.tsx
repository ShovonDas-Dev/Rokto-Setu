"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  FiArrowRight,
  FiCamera,
  FiCheckCircle,
  FiEye,
  FiEyeOff,
  FiLock,
  FiMail,
  FiUser,
} from "react-icons/fi";
import { authClient } from "@/lib/auth-client";
import {
  bloodGroups,
  districts,
  upazilasByDistrict,
} from "@/lib/bangladesh-locations";
import { AuthTopBar } from "@/components/auth/AuthTopBar";
import { AuthVisualPanel } from "@/components/auth/AuthVisualPanel";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";

type FormValues = {
  name: string;
  email: string;
  bloodGroup: string;
  district: string;
  upazila: string;
  password: string;
  confirmPassword: string;
  

};

type FieldErrors = Partial<Record<keyof FormValues | "photo", string>>;

const INITIAL_VALUES: FormValues = {
  name: "",
  email: "",
  bloodGroup: "",
  district: "",
  upazila: "",
  password: "",
  confirmPassword: "",
};

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const MIN_PASSWORD_LENGTH = 8;

const bloodGroupOptions = bloodGroups.map((value) => ({
  value,
  label: value,
}));

const districtOptions = [...districts]
  .sort((a, b) => a.localeCompare(b))
  .map((value) => ({ value, label: value }));

function validateFields(values: FormValues): FieldErrors {
  const errors: FieldErrors = {};

  if (!values.name.trim()) {
    errors.name = "Full name is required.";
  }

  if (!values.email.trim()) {
    errors.email = "Email is required.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "Enter a valid email address.";
  }

  if (!values.bloodGroup) {
    errors.bloodGroup = "Choose a blood group.";
  }

  if (!values.district) {
    errors.district = "Choose a district.";
    errors.upazila = "Choose a district first.";
  } else if (!values.upazila) {
    errors.upazila = "Choose an upazila / area.";
  }

  if (!values.password) {
    errors.password = "Password is required.";
  } else if (values.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Confirm your password.";
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}

function mapSignUpError(
  code: string | undefined,
  message: string | null,
): string {
  switch (code) {
    case "email_already_exists":
      return "An account with this email already exists.";
    case "weak_password":
      return "Password is too weak. Use at least 8 characters.";
    case "invalid_email":
      return "Enter a valid email address.";
    case "rate_limit_exceeded":
      return "Too many attempts. Please wait a moment and try again.";
    default:
      return message || "Registration failed. Please try again.";
  }
}

function SpinnerIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4 animate-spin"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path className="opacity-75" d="M12 2a10 10 0 0 1 10 10" fill="currentColor" />
    </svg>
  );
}

function PasswordToggle({
  show,
  onToggle,
  disabled,
}: {
  show: boolean;
  onToggle: () => void;
  disabled: boolean;
}) {
  return (
    <button
      aria-label={show ? "Hide password" : "Show password"}
      className="grid size-8 place-items-center rounded-full text-text-muted transition-colors hover:text-text-primary"
      disabled={disabled}
      onClick={onToggle}
      type="button"
    >
      {show ? (
        <FiEyeOff aria-hidden="true" className="size-4" />
      ) : (
        <FiEye aria-hidden="true" className="size-4" />
      )}
    </button>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoPreviewRef = useRef<string | null>(null);

  const [formData, setFormData] = useState<FormValues>(INITIAL_VALUES);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [formWarning, setFormWarning] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [accountCreated, setAccountCreated] = useState(false);

  const upazilaOptions = (upazilasByDistrict[formData.district] ?? []).map(
    (value) => ({
      value,
      label: value,
    }),
  );

  useEffect(() => {
    photoPreviewRef.current = photoPreview;
  }, [photoPreview]);

  useEffect(() => {
    return () => {
      if (photoPreviewRef.current) {
        URL.revokeObjectURL(photoPreviewRef.current);
      }
    };
  }, []);

  function clearFieldError(key: keyof FieldErrors) {
    setFieldErrors((current) => {
      if (!current[key]) return current;
      return { ...current, [key]: undefined };
    });
  }

  function updateField<K extends keyof FormValues>(
    key: K,
    value: FormValues[K],
  ) {
    setFormData((current) => ({
      ...current,
      [key]: value,
      ...(key === "district" ? { upazila: "" } : {}),
    }));

    clearFieldError(key);
    if (key === "district") {
      clearFieldError("upazila");
    }
  }

  function replacePhotoPreview(next: string | null) {
    setPhotoPreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return next;
    });
  }

  function handlePhotoChange(file: File | undefined) {
    clearFieldError("photo");
    setFormWarning(null);

    if (!file) {
      setPhotoFile(null);
      replacePhotoPreview(null);
      return;
    }

    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setFieldErrors((current) => ({
        ...current,
        photo: "Choose a JPG or PNG image.",
      }));
      return;
    }

    if (file.size > MAX_PHOTO_BYTES) {
      setFieldErrors((current) => ({
        ...current,
        photo: "Photo must be 2 MB or smaller.",
      }));
      return;
    }

    setPhotoFile(file);
    replacePhotoPreview(URL.createObjectURL(file));
  }

  async function uploadAvatar(file: File): Promise<string> {
    const body = new FormData();
    body.set("file", file);

    const response = await fetch("/api/uploads/avatar", {
      method: "POST",
      body,
    });

    let payload: { url?: string; error?: { message?: string } } | null = null;
    try {
      payload = (await response.json()) as {
        url?: string;
        error?: { message?: string };
      };
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const message =
        typeof payload?.error?.message === "string" && payload.error.message.trim()
          ? payload.error.message
          : "Could not upload the profile photo.";
      throw new Error(message);
    }

    if (!payload?.url || typeof payload.url !== "string") {
      throw new Error("The photo upload did not return a usable image URL.");
    }

    return payload.url;
  }

  async function persistAvatar(file: File): Promise<void> {
    const imageUrl = await uploadAvatar(file);
    const { error } = await authClient.updateUser({ image: imageUrl });
    if (error) {
      throw new Error(
        error.message || "Could not save the profile photo to your account.",
      );
    }
  }

  function goToDashboard() {
    router.push("/dashboard");
    router.refresh();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    setFormError(null);
    setFormWarning(null);
    setFormSuccess(null);

    // If account was already created but avatar upload failed, allow retry/upload-only.
    if (accountCreated) {
      if (!photoFile) {
        goToDashboard();
        return;
      }
      setIsPending(true);
      try {
        await persistAvatar(photoFile);
        setFormSuccess("Profile photo saved. Taking you to your dashboard...");
        goToDashboard();
      } catch (error) {
        const message =
          error instanceof Error && error.message
            ? error.message
            : "Could not upload the profile photo.";
        setFormWarning(
          `${message} Your account was created. You can retry the upload or continue to your dashboard.`,
        );
      } finally {
        setIsPending(false);
      }
      return;
    }

    const errors = validateFields(formData);
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) return;

    setIsPending(true);

    try {
      const { error } = await authClient.signUp.email({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        bloodGroup: formData.bloodGroup,
        district: formData.district,
        upazila: formData.upazila,
       
      });

      if (error) {
        setFormError( 
          mapSignUpError(error.code ?? undefined, error.message ?? null),
        );
        return;
      }

      if (photoFile) {
        try {
          await persistAvatar(photoFile);
        } catch (uploadError) {
          setAccountCreated(true);
          const message =
            uploadError instanceof Error && uploadError.message
              ? uploadError.message
              : "Could not upload the profile photo.";
          setFormWarning(
            `${message} Your account was created. You can retry the upload or continue to your dashboard.`,
          );
          return;
        }
      }

      setFormSuccess("Account created. Taking you to your dashboard...");
      goToDashboard();
    } catch {
      setFormError(
        "Could not reach the registration service. Check your connection and try again.",
      );
    } finally {
      setIsPending(false);
    }
  }

  return (
    <main className="grid min-h-[100dvh] flex-1 grid-cols-1 bg-canvas sm:grid-cols-[0.75fr_1.25fr] lg:grid-cols-[0.88fr_1.12fr]">
      <AuthVisualPanel />

      <section className="flex min-h-auto flex-col px-5 pb-[18px] pt-5 sm:min-h-0 sm:px-[clamp(24px,5vw,70px)] sm:pb-5 sm:pt-7">
        <AuthTopBar />

        <div className="mx-auto flex w-full max-w-[520px] flex-1 flex-col justify-center py-[23px] sm:py-[30px]">
          <header className="mb-5 sm:mb-[25px]">
            <p className="auth-eyebrow">Make a difference</p>
            <h2 className="m-0 text-[clamp(25px,3vw,32px)]">
              Create your donor profile.
            </h2>
          </header>

          <form className="grid gap-[15px]" noValidate onSubmit={handleSubmit}>
            {formError && (
              <p
                aria-live="polite"
                className="rounded-control border border-error/30 bg-primary-soft px-3 py-2.5 text-sm font-medium text-error"
                role="alert"
              >
                {formError}
              </p>
            )}

            {formWarning && (
              <div
                aria-live="polite"
                className="grid gap-2 rounded-control border border-[color-mix(in_srgb,#d97706_35%,transparent)] bg-[color-mix(in_srgb,#d97706_10%,var(--color-surface))] px-3 py-2.5 text-sm font-medium text-[color-mix(in_srgb,#b45309_80%,var(--color-text-primary))]"
                role="status"
              >
                <p>{formWarning}</p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    className="min-h-9 px-3 text-xs"
                    disabled={isPending}
                    onClick={() => {
                      void handleSubmit({
                        preventDefault: () => {},
                      } as FormEvent<HTMLFormElement>);
                    }}
                    type="button"
                    variant="secondary"
                  >
                    {isPending ? "Uploading..." : "Retry photo upload"}
                  </Button>
                  <Button
                    className="min-h-9 px-3 text-xs"
                    disabled={isPending}
                    onClick={goToDashboard}
                    type="button"
                  >
                    Continue to dashboard
                  </Button>
                </div>
              </div>
            )}

            {formSuccess && (
              <p
                aria-live="polite"
                className="flex items-center gap-2 rounded-control border border-success/30 bg-secondary px-3 py-2.5 text-sm font-medium text-success"
                role="status"
              >
                <FiCheckCircle aria-hidden="true" className="size-4 flex-none" />
                {formSuccess}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface px-3 py-3">
              <span
                aria-hidden="true"
                className="grid size-14 flex-none place-items-center overflow-hidden rounded-full bg-secondary text-text-muted"
              >
                {photoPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    alt=""
                    className="size-full object-cover"
                    src={photoPreview}
                  />
                ) : (
                  <FiUser className="size-6" />
                )}
              </span>
              <div className="grid gap-1">
                <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-button border border-border bg-canvas px-3 py-2 text-xs font-bold text-text-primary transition-colors hover:bg-secondary">
                  <FiCamera aria-hidden="true" className="size-4" />
                  {photoFile ? "Change profile photo" : "Add a profile photo"}
                  <input
                    accept="image/png,image/jpeg"
                    aria-label="Upload profile photo"
                    className="sr-only"
                    disabled={isPending}
                    onChange={(event) =>
                      handlePhotoChange(event.target.files?.[0])
                    }
                    ref={fileInputRef}
                    type="file"
                  />
                </label>
                <small className="text-[11px] text-text-muted">
                  Optional - JPG, PNG - max 2 MB
                </small>
                {fieldErrors.photo && (
                  <small className="text-[11px] font-medium text-error">
                    {fieldErrors.photo}
                  </small>
                )}
              </div>
            </div>

            <div className="grid gap-[15px] sm:grid-cols-2">
              <Input
                autoComplete="name"
                disabled={isPending}
                error={fieldErrors.name}
                icon={<FiUser aria-hidden="true" />}
                label="Full name"
                name="name"
                onChange={(event) => updateField("name", event.target.value)}
                placeholder="Your full name"
                required
                type="text"
                value={formData.name}
              />
              <Input
                autoComplete="email"
                disabled={isPending}
                error={fieldErrors.email}
                icon={<FiMail aria-hidden="true" />}
                label="Email address"
                name="email"
                onChange={(event) => updateField("email", event.target.value)}
                placeholder="you@example.com"
                required
                type="email"
                value={formData.email}
              />
            </div>

            <div className="grid gap-[15px] sm:grid-cols-2">
              <Select
                disabled={isPending}
                error={fieldErrors.bloodGroup}
                label="Blood group"
                name="bloodGroup"
                onChange={(event) =>
                  updateField("bloodGroup", event.target.value)
                }
                options={bloodGroupOptions}
                placeholder="Choose blood group"
                required
                value={formData.bloodGroup}
              />
              <Select
                disabled={isPending}
                error={fieldErrors.district}
                label="District"
                name="district"
                onChange={(event) => updateField("district", event.target.value)}
                options={districtOptions}
                placeholder="Choose district"
                required
                value={formData.district}
              />
            </div>

            <Select
              disabled={isPending || !formData.district}
              error={fieldErrors.upazila}
              hint={
                formData.district
                  ? undefined
                  : "Choose a district to enable upazila options."
              }
              label="Upazila / area"
              name="upazila"
              onChange={(event) => updateField("upazila", event.target.value)}
              options={upazilaOptions}
              placeholder="Choose upazila / area"
              required
              value={formData.upazila}
            />

            <div className="grid gap-[15px] sm:grid-cols-2">
              <Input
                autoComplete="new-password"
                disabled={isPending}
                error={fieldErrors.password}
                icon={<FiLock aria-hidden="true" />}
                label="Password"
                name="password"
                onChange={(event) => updateField("password", event.target.value)}
                placeholder="Create a password"
                required
                trailing={
                  <PasswordToggle
                    disabled={isPending}
                    onToggle={() => setShowPassword((value) => !value)}
                    show={showPassword}
                  />
                }
                type={showPassword ? "text" : "password"}
                value={formData.password}
              />
              <Input
                autoComplete="new-password"
                disabled={isPending}
                error={fieldErrors.confirmPassword}
                icon={<FiLock aria-hidden="true" />}
                label="Confirm password"
                name="confirmPassword"
                onChange={(event) =>
                  updateField("confirmPassword", event.target.value)
                }
                placeholder="Repeat your password"
                required
                trailing={
                  <PasswordToggle
                    disabled={isPending}
                    onToggle={() => setShowConfirmPassword((value) => !value)}
                    show={showConfirmPassword}
                  />
                }
                type={showConfirmPassword ? "text" : "password"}
                value={formData.confirmPassword}
              />
            </div>

            <Button
              className="mt-2 w-full min-h-[46px] gap-1.5 text-sm font-extrabold"
              disabled={isPending}
              size="lg"
              type="submit"
            >
              {isPending ? (
                <>
                  <SpinnerIcon />
                  {accountCreated ? "Saving photo..." : "Creating account..."}
                </>
              ) : accountCreated ? (
                <>
                  Continue to dashboard
                  <FiArrowRight aria-hidden="true" className="size-4" />
                </>
              ) : (
                <>
                  Create donor account
                  <FiArrowRight aria-hidden="true" className="size-4" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-[19px] text-center text-[10px] text-text-muted">
            Already a member?{" "}
            <Link
              className="font-bold text-[var(--color-primary-text)] no-underline"
              href="/login"
            >
              Log in
            </Link>
          </p>
        </div>

        <p className="mx-auto w-full max-w-[490px] text-center text-[9px] leading-[1.6] text-text-muted">
          By continuing, you agree to use this demo respectfully. This is a
          frontend prototype; no real medical or payment services are provided.
        </p>
      </section>
    </main>
  );
}
