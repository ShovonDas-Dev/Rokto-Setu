import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { auth } from "@/lib/auth";
import { SignOutButton } from "@/components/SignOutButton";

const roleLabels: Record<string, string> = {
  admin: "Admin",
  volunteer: "Volunteer",
  donor: "Donor",
  user: "Donor",
};

async function DashboardSession() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  const role = (session.user as { role?: string }).role ?? "donor";
  const status = (session.user as { status?: string }).status ?? "active";

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-[1168px] flex-col justify-center px-6 py-16">
      <p className="auth-eyebrow">Dashboard</p>
      <h1 className="text-[clamp(28px,3vw,40px)]">
        Welcome, {session.user.name}.
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-relaxed text-text-muted">
        You are signed in as{" "}
        <strong className="font-semibold text-text-primary">
          {roleLabels[role] ?? role}
        </strong>{" "}
        with account status{" "}
        <strong className="font-semibold text-text-primary">{status}</strong>.
        Role-specific dashboard screens are coming soon.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          className="inline-flex min-h-[42px] items-center justify-center rounded-button bg-primary px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
          href="/"
        >
          Back to home
        </Link>
        <SignOutButton />
      </div>
    </main>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-[1168px] px-6 py-16 text-sm text-text-muted">
          Loading dashboard...
        </main>
      }
    >
      <DashboardSession />
    </Suspense>
  );
}
