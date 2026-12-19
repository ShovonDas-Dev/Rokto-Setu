import { FiCalendar, FiCheckCircle, FiHeart } from "react-icons/fi";
import { Card } from "@/components/ui/Card";

export type DonationStats = {
  lastDonationDate?: string | null;
  eligibilityStatus?: string | null;
  totalDonations?: number | null;
};

type StatItemProps = {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
  emphasized?: boolean;
};

function StatItem({ icon, label, value, hint, emphasized }: StatItemProps) {
  return (
    <Card
      className={`grid gap-3 !p-5 ${emphasized ? "border-primary/20 bg-primary-soft" : ""}`}
    >
      <div className="flex items-center justify-between gap-3">
        <span
          aria-hidden="true"
          className="grid size-9 place-items-center rounded-full bg-secondary text-primary-text [&>svg]:size-4"
        >
          {icon}
        </span>
        <span className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-text-muted">
          {label}
        </span>
      </div>
      <strong
        className={`text-xl font-extrabold tracking-[-0.03em] ${emphasized ? "text-primary-text" : "text-text-primary"}`}
      >
        {value}
      </strong>
      <span className="text-xs text-text-muted">{hint}</span>
    </Card>
  );
}

export function DonationStatsCard({
  lastDonationDate,
  eligibilityStatus,
  totalDonations = 0,
}: DonationStats) {
  const hasLastDonation =
    typeof lastDonationDate === "string" && lastDonationDate.trim().length > 0;
  const hasEligibility =
    typeof eligibilityStatus === "string" && eligibilityStatus.trim().length > 0;
  const safeTotal =
    typeof totalDonations === "number" && Number.isFinite(totalDonations)
      ? Math.max(0, totalDonations)
      : 0;

  return (
    <section aria-labelledby="donation-stats-heading" className="grid gap-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="auth-eyebrow">Your impact</p>
          <h2
            className="text-lg font-extrabold tracking-[-0.03em] text-text-primary"
            id="donation-stats-heading"
          >
            Donation overview
          </h2>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatItem
          hint={hasLastDonation ? "Most recent contribution" : "No donation recorded yet"}
          icon={<FiCalendar />}
          label="Last donation"
          value={hasLastDonation ? lastDonationDate : "Not recorded yet"}
        />
        <StatItem
          emphasized
          hint={hasEligibility ? "Based on your history" : "Pending history"}
          icon={<FiCheckCircle />}
          label="Eligibility"
          value={hasEligibility ? eligibilityStatus : "Unknown"}
        />
        <StatItem
          hint={safeTotal === 0 ? "Start your donation journey" : "Lifetime donations"}
          icon={<FiHeart />}
          label="Total donations"
          value={String(safeTotal)}
        />
      </div>
    </section>
  );
}
