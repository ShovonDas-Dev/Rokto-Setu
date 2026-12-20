import { BloodGroupGuide } from "@/components/home/BloodGroupGuide";
import { HeroBanner } from "@/components/home/HeroBanner";
import { HowItWorks } from "@/components/home/HowItWorks";
import { MoreThanDonation } from "@/components/home/MoreThanDonation";
import { StatsStrip } from "@/components/home/StatsStrip";
import { Testimonials } from "@/components/home/Testimonials";

export default function Home() {
  return (
    <main className="min-w-0">
      <HeroBanner />
      <StatsStrip />
      <HowItWorks />
      <MoreThanDonation />
      <BloodGroupGuide />
      <Testimonials />
    </main>
  );
}
