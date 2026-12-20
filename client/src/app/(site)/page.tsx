import { HeroBanner } from "@/components/home/HeroBanner";
import { HowItWorks } from "@/components/home/HowItWorks";
import { StatsStrip } from "@/components/home/StatsStrip";

export default function Home() {
  return (
    <main className="min-w-0">
      <HeroBanner />
      <StatsStrip />
      <HowItWorks />
    </main>
  );
}
