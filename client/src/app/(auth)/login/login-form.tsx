"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import heroImage from "@/image/donor-hero.png";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

type FieldErrors = {
  email?: string;
  password?: string;
};

type DemoRole = "admin" | "donor" | "volunteer";

const demoEmails: Record<DemoRole, string> = {
  admin: "admin@example.com",
  donor: "donor@example.com",
  volunteer: "volunteer@example.com",
};

const quickRoles: {
  role: DemoRole;
  title: string;
  description: string;
  icon: React.ReactNode;
}[] = [
  {
    role: "admin",
    title: "Login as Admin",
    description: "Review the whole network",
    icon: (
      <svg
        aria-hidden="true"
        fill="none"
        viewBox="0 0 24 24"
      >
        <path
          d="M12 3 4.5 6v5.5c0 4.4 3.1 8.4 7.5 9.5 4.4-1.1 7.5-5.1 7.5-9.5V6L12 3Z"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
        <path
          d="m9 12 2 2 4-4"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
      </svg>
    ),
  },
  {
    role: "donor",
    title: "Login as Donor",
    description: "Find ways to help",
    icon: (
      <svg
        aria-hidden="true"
        fill="none"
        viewBox="0 0 24 24"
      >
        <path
          d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"
          stroke="currentColor"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
      </svg>
    ),
  },
  {
    role: "volunteer",
    title: "Login as Volunteer",
    description: "Coordinate locally",
    icon: (
      <svg
        aria-hidden="true"
        fill="none"
        viewBox="0 0 24 24"
      >
        <path
          d="M16 19v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 17.5V19M10 10.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM17 10.5a2.5 2.5 0 1 0 0-5M20 19v-1.5a3.5 3.5 0 0 0-2.5-3.35"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
      </svg>
    ),
  },
];

function dashboardPathForRole(role: string | undefined): string {
  switch (role) {
    case "admin":
    case "volunteer":
    case "donor":
    case "user":
      return "/dashboard";
    default:
      return "/dashboard";
  }
}

function validateFields(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {};

  if (!email.trim()) {
    errors.email = "Email is required.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = "Enter a valid email address.";
  }

  if (!password) {
    errors.password = "Password is required.";
  }

  return errors;
}

function mapSignInError(code: string | undefined, message: string | null): string {
  switch (code) {
    case "invalid_email_or_password":
    case "invalid_email":
    case "invalid_password":
    case "user_not_found":
      return "Incorrect email or password.";
    case "rate_limit_exceeded":
      return "Too many attempts. Please wait a moment and try again.";
    case "email_not_verified":
      return "This email is not verified.";
    default:
      return message || "Sign-in failed. Please try again.";
  }
}

function mailIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d="M4 6.5h16v11H4v-11Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <path
        d="m4.5 7 7.5 6 7.5-6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function lockIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      viewBox="0 0 24 24"
    >
      <rect
        height="9"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.8"
        width="12"
        x="6"
        y="11"
      />
      <path
        d="M9 11V8a3 3 0 0 1 6 0v3"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function eyeIcon(open: boolean) {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      fill="none"
      viewBox="0 0 24 24"
    >
      {open ? (
        <>
          <path
            d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"
            stroke="currentColor"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
          <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
        </>
      ) : (
        <path
          d="M3 3l18 18M10.6 10.7a3 3 0 0 0 4.2 4.2M9.9 5.7A9.5 9.5 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3.2 4M6.3 6.4A17.4 17.4 0 0 0 2.5 12S6 18.5 12 18.5c1.3 0 2.5-.3 3.5-.7"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
      )}
    </svg>
  );
}

function arrowIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      fill="none"
      viewBox="0 0 20 20"
    >
      <path
        d="M4 10h12m-5-5 5 5-5 5"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function spinnerIcon() {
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
      <path
        className="opacity-75"
        d="M12 2a10 10 0 0 1 10 10"
        fill="currentColor"
      />
    </svg>
  );
}

function backIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      viewBox="0 0 20 20"
    >
      <path
        d="M16 10H4m5-5-5 5 5 5"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function heartIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-3.5"
      fill="currentColor"
      viewBox="0 0 24 24"
    >
      <path d="M12 21s-7.5-4.7-7.5-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 3.4C19.5 16.3 12 21 12 21Z" />
    </svg>
  );
}

function shieldIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d="M12 3 4.5 6v5.5c0 4.4 3.1 8.4 7.5 9.5 4.4-1.1 7.5-5.1 7.5-9.5V6L12 3Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    setFormError(null);
    const errors = validateFields(email, password);
    setFieldErrors(errors);
    if (errors.email || errors.password) return;

    setIsPending(true);

    try {
      const { error } = await authClient.signIn.email({
        email: email.trim(),
        password,
        rememberMe,
      });

      if (error) {
        setFormError(
          mapSignInError(error.code ?? undefined, error.message ?? null),
        );
        return;
      }

      const { data: session } = await authClient.getSession();
      const role = session?.user.role ?? undefined;
      router.push(dashboardPathForRole(role));
      router.refresh();
    } catch {
      setFormError(
        "Could not reach the sign-in service. Check your connection and try again.",
      );
    } finally {
      setIsPending(false);
    }
  }

  function prefillDemoRole(role: DemoRole) {
    setFormError(null);
    setFieldErrors({});
    setEmail(demoEmails[role]);
  }

  return (
    <main className="grid min-h-[100dvh] flex-1 grid-cols-1 bg-canvas sm:grid-cols-[0.75fr_1.25fr] lg:grid-cols-[0.88fr_1.12fr]">
      <section className="relative flex min-h-[230px] flex-col justify-between overflow-hidden bg-footer px-[21px] py-[19px] text-white sm:min-h-0 sm:px-[clamp(28px,5vw,68px)] sm:py-[34px] dark:bg-[#171b24]">
        <div
          aria-label="A donor and volunteer sharing a moment at a blood donation clinic"
          className="auth-hero-image absolute inset-0"
          role="img"
          style={
            {
              "--auth-hero": `url(${heroImage.src})`,
            } as React.CSSProperties
          }
        />

        <Link
          aria-label="RoktoSetu home"
          className="relative z-[2] inline-flex w-fit items-center gap-2.5 font-display text-lg font-extrabold leading-tight tracking-[-0.045em] text-white"
          href="/"
        >
          <span className="grid size-[38px] flex-none place-items-center rounded-[14px] bg-primary text-primary-foreground shadow-[0_8px_18px_rgb(179_18_45_/_19%)]">
            <svg
              aria-hidden="true"
              className="size-[19px]"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                d="M2 12h4.5l2.7-7.5L13.5 20l2.7-8H22"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.8"
              />
            </svg>
          </span>
          <span>
            Rokto
            <span className="text-white/85">Setu</span>
          </span>
        </Link>

        <div className="relative z-[2] max-w-[460px] py-[25px] sm:py-[50px]">
          <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.08em] text-[color-mix(in_srgb,white_76%,var(--color-accent))]">
            {heartIcon()}
            A little can mean everything
          </span>
          <h1 className="mb-1.5 mt-[11px] max-w-[400px] text-[26px] sm:mt-[18px] sm:mb-[13px] sm:max-w-none sm:text-[clamp(34px,4vw,52px)]">
            Be the bridge between a donor and a life.
          </h1>
          <p className="m-0 max-w-[380px] text-[10px] leading-normal text-white/70 sm:text-[13px] sm:leading-[1.7]">
            Every connection is a chance to make care feel closer, kinder and
            more human.
          </p>
          <div className="mt-7 hidden items-center gap-[11px] sm:flex">
            <span className="grid size-[34px] flex-none place-items-center rounded-xl bg-white/10 p-2 text-[var(--color-accent)]">
              {shieldIcon()}
            </span>
            <span>
              <strong className="block text-[11px] font-bold">
                Built around people
              </strong>
              <small className="mt-0.5 block text-[9px] text-white/65">
                Connecting communities across Bangladesh
              </small>
            </span>
          </div>
        </div>
        <div aria-hidden="true" />
      </section>

      <section className="flex min-h-auto flex-col px-5 pb-[18px] pt-5 sm:min-h-0 sm:px-[clamp(24px,5vw,70px)] sm:pb-5 sm:pt-7">
        <div className="flex items-center justify-between gap-3">
          <Link
            className="inline-flex w-fit items-center gap-2 text-[11px] font-bold text-text-muted transition-colors hover:text-primary-text"
            href="/"
          >
            {backIcon()}
            Back to home
          </Link>
          <ThemeToggle />
        </div>

        <div className="mx-auto flex w-full max-w-[480px] flex-1 flex-col justify-center py-[23px] sm:py-[30px]">
          <header className="mb-5 sm:mb-[25px]">
            <p className="auth-eyebrow">Welcome back</p>
            <h2 className="m-0 text-[clamp(25px,3vw,32px)]">
              Sign in to your community.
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

            <Input
              autoComplete="email"
              disabled={isPending}
              error={fieldErrors.email}
              icon={mailIcon()}
              label="Email address"
              name="email"
              onChange={(event) => {
                setEmail(event.target.value);
                if (fieldErrors.email) {
                  setFieldErrors((current) => ({
                    ...current,
                    email: undefined,
                  }));
                }
              }}
              placeholder="you@example.com"
              required
              type="email"
              value={email}
            />

            <Input
              autoComplete="current-password"
              disabled={isPending}
              error={fieldErrors.password}
              icon={lockIcon()}
              label="Password"
              name="password"
              onChange={(event) => {
                setPassword(event.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((current) => ({
                    ...current,
                    password: undefined,
                  }));
                }
              }}
              placeholder="Enter your password"
              required
              trailing={
                <button
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  className="grid size-8 place-items-center rounded-full text-text-muted transition-colors hover:text-text-primary"
                  disabled={isPending}
                  onClick={() => setShowPassword((value) => !value)}
                  type="button"
                >
                  {eyeIcon(showPassword)}
                </button>
              }
              type={showPassword ? "text" : "password"}
              value={password}
            />

            <div className="-mt-[3px] flex flex-wrap items-center justify-between gap-2.5">
              <label className="flex cursor-pointer items-center gap-[7px] text-[10px] text-text-muted">
                <input
                  checked={rememberMe}
                  className="size-3.5 accent-[var(--color-primary-text)]"
                  disabled={isPending}
                  name="rememberMe"
                  onChange={(event) => setRememberMe(event.target.checked)}
                  type="checkbox"
                />
                Remember me
              </label>
            </div>

            <Button
              className="mt-2 w-full min-h-[46px] gap-1.5 text-sm font-extrabold"
              disabled={isPending}
              size="lg"
              type="submit"
            >
              {isPending ? (
                <>
                  {spinnerIcon()}
                  Signing in...
                </>
              ) : (
                <>
                  Log in
                  {arrowIcon()}
                </>
              )}
            </Button>
          </form>

          <div
            aria-hidden="true"
            className="my-[22px] mb-[13px] flex items-center gap-3 text-[9px] text-text-muted before:h-px before:flex-1 before:bg-border before:content-[''] after:h-px after:flex-1 after:bg-border after:content-['']"
          >
            <span>or explore a role</span>
          </div>

          <div className="grid gap-2">
            {quickRoles.map((item) => (
              <button
                className="flex items-center gap-2.5 rounded-xl border border-border bg-surface px-3 py-2.5 text-left transition-all hover:-translate-y-px hover:border-[var(--color-primary-text)]"
                disabled={isPending}
                key={item.role}
                onClick={() => prefillDemoRole(item.role)}
                type="button"
              >
                <span className="grid size-[34px] flex-none place-items-center rounded-[11px] bg-[color-mix(in_srgb,var(--color-primary)_8%,var(--color-surface))] text-[var(--color-primary-text)] [&>svg]:size-4">
                  {item.icon}
                </span>
                <span className="grid gap-0.5">
                  <strong className="text-[10px] font-bold">
                    {item.title}
                  </strong>
                  <small className="text-[9px] text-text-muted">
                    {item.description}
                  </small>
                </span>
                <svg
                  aria-hidden="true"
                  className="ml-auto size-[15px] text-text-muted"
                  fill="none"
                  viewBox="0 0 20 20"
                >
                  <path
                    d="M4 10h12m-5-5 5 5-5 5"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.8"
                  />
                </svg>
              </button>
            ))}
          </div>

          <p className="mt-[19px] text-center text-[10px] text-text-muted">
            New to RoktoSetu?{" "}
            <Link
              className="font-bold text-[var(--color-primary-text)] no-underline"
              href="/register"
            >
              Create an account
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
