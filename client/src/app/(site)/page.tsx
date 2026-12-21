import { BloodGroupGuide } from "@/components/home/BloodGroupGuide";
import { ContactSection } from "@/components/home/ContactSection";
import { FaqSection } from "@/components/home/FaqSection";
import { HeroBanner } from "@/components/home/HeroBanner";
import { HowItWorks } from "@/components/home/HowItWorks";
import { MoreThanDonation } from "@/components/home/MoreThanDonation";
import { StatsStrip } from "@/components/home/StatsStrip";
import { Testimonials } from "@/components/home/Testimonials";
import { UrgentRequests } from "@/components/home/UrgentRequests";

export default function Home() {
  return (
    <main className="min-w-0">
      <HeroBanner />
      <StatsStrip />
      <UrgentRequests />
      <HowItWorks />
      <MoreThanDonation />
      <BloodGroupGuide />
      <Testimonials />
      <FaqSection />
      <ContactSection />
    </main>
  );
}
