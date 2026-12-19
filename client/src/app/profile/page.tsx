"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { authClient } from "@/lib/auth-client";
import type { ProfileUser } from "@/lib/profile-api";
import { Navbar } from "@/components/layout/Navbar";
import { ChangePasswordCard } from "@/components/profile/ChangePasswordCard";
import { DangerZoneCard } from "@/components/profile/DangerZoneCard";
import { DonationStatsCard } from "@/components/profile/DonationStatsCard";
import { EditProfileForm } from "@/components/profile/EditProfileForm";
import type { ProfileFormValues } from "@/components/profile/EditProfileForm";
import { ProfileHeader } from "@/components/profile/ProfileHeader";

type SessionUserExtras = {
  bloodGroup?: string | null;
  district?: string | null;
  upazila?: string | null;
  role?: string | null;
  status?: string | null;
};

function ProfileSkeleton() {
  return (
    <main
      className="mx-auto w-full max-w-[1168px] px-6 py-10"
      id="main-content"
    >
      <div className="grid gap-6">
        <div className="h-44 animate-pulse rounded-card bg-secondary" />
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div
              className="h-36 animate-pulse rounded-card bg-secondary"
              key={item}
            />
          ))}
        </div>
        <div className="grid h-80 animate-pulse rounded-card bg-secondary" />
      </div>
    </main>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { data: session, isPending, refetch } = authClient.useSession();
  const user = session?.user;
  const [savedProfile, setSavedProfile] = useState<ProfileUser | null>(null);

  useEffect(() => {
    if (!isPending && !user) {
      router.replace("/login");
    }
  }, [isPending, router, user]);

  const extras = (user ?? {}) as SessionUserExtras;

  const initialValues = useMemo<ProfileFormValues>(
    () => ({
      name: user?.name ?? "",
      bloodGroup: extras.bloodGroup ?? "",
      district: extras.district ?? "",
      upazila: extras.upazila ?? "",
    }),
    [extras.bloodGroup, extras.district, extras.upazila, user?.name],
  );

  async function handleProfileSaved(updatedUser: ProfileUser) {
    setSavedProfile(updatedUser);

    try {
      await refetch({ query: { disableCookieCache: true } });
      router.refresh();
    } catch {
      // The PATCH response is already shown; keep it visible if refresh fails.
    }
  }

  if (isPending) {
    return (
      <>
        <Navbar />
        <ProfileSkeleton />
      </>
    );
  }

  if (!user) {
    return (
      <>
        <Navbar />
        <main
          className="mx-auto grid min-h-[60vh] w-full max-w-[1168px] place-items-center px-6 py-16 text-center"
          id="main-content"
        >
          <div className="grid gap-3">
            <h1 className="text-2xl font-extrabold text-text-primary">
              Sign in to view your profile
            </h1>
            <p className="text-sm text-text-muted">
              You need an active session to access this page. Redirecting to
              login...
            </p>
            <Link
              className="inline-flex min-h-[42px] items-center justify-center rounded-button bg-primary px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary-hover"
              href="/login"
            >
              Go to login
            </Link>
          </div>
        </main>
      </>
    );
  }

  const profile = savedProfile ?? user;
  const profileExtras = profile as SessionUserExtras;

  return (
    <>
      <Navbar />
      <main
        className="mx-auto w-full max-w-[1168px] px-6 py-10"
        id="main-content"
      >
        <div className="grid gap-8">
          <ProfileHeader
            bloodGroup={profileExtras.bloodGroup}
            email={profile.email}
            image={profile.image}
            name={profile.name}
            role={profileExtras.role}
            status={profileExtras.status}
          />

          {/* // TODO: fetch donation stats from backend and pass them as props. */ }
          <DonationStatsCard
            eligibilityStatus={null}
            lastDonationDate={null}
            totalDonations={0}
          />

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <div className="grid content-start gap-8">
              <EditProfileForm
                currentImageUrl={profile.image}
                initialValues={initialValues}
                key={user.id}
                onSaved={(updatedUser) => void handleProfileSaved(updatedUser)}
              />
              <DangerZoneCard />
            </div>
            <div className="grid content-start gap-8">
              <ChangePasswordCard />
              {/* TODO: implement active sessions card and uncomment it. */}
              {/* <ActiveSessionsCard /> */}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
