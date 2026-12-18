import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { BrandLockup } from "./BrandLockup";

export function Footer() {
  return (
    <footer className="bg-text-primary px-6 pb-[18px] pt-12 text-white">
      <Container className="p-0" size="content">
        <div className="grid gap-8 border-b border-white/35 pb-[38px] md:grid-cols-[1.4fr_0.7fr_0.8fr_0.9fr] md:gap-10">
          <div>
            <BrandLockup inverse />
            <p className="mt-4 max-w-[270px] text-[11px] leading-[1.7] text-white/75">
              Connecting communities with volunteer blood donors across
              Bangladesh.
            </p>
          </div>

          <nav aria-label="Explore">
            <h2 className="mb-4 mt-1 font-sans text-[10px] font-bold uppercase tracking-[0.08em] text-white/90">
              Explore
            </h2>
            <div className="flex flex-col items-start gap-[11px]">
              <Link
                className="text-[10px] leading-[1.6] text-white/90 hover:text-white"
                href="/donation-requests"
              >
                Donation requests
              </Link>
              <Link
                className="text-[10px] leading-[1.6] text-white/90 hover:text-white"
                href="/search"
              >
                Find a donor
              </Link>
              <Link
                className="text-[10px] leading-[1.6] text-white/90 hover:text-white"
                href="/funding"
              >
                Funding
              </Link>
            </div>
          </nav>

          <nav aria-label="Get involved">
            <h2 className="mb-4 mt-1 font-sans text-[10px] font-bold uppercase tracking-[0.08em] text-white/90">
              Get involved
            </h2>
            <div className="flex flex-col items-start gap-[11px]">
              <Link
                className="text-[10px] leading-[1.6] text-white/90 hover:text-white"
                href="/register"
              >
                Become a donor
              </Link>
              <Link
                className="text-[10px] leading-[1.6] text-white/90 hover:text-white"
                href="/login"
              >
                Log in
              </Link>
              <Link
                className="text-[10px] leading-[1.6] text-white/90 hover:text-white"
                href="/dashboard"
              >
                Dashboard
              </Link>
            </div>
          </nav>

          <div>
            <h2 className="mb-4 mt-1 font-sans text-[10px] font-bold uppercase tracking-[0.08em] text-white/90">
              Reach us
            </h2>
            <address className="not-italic">
              <p className="text-[10px] leading-[1.7] text-white/75">
                Road 8, Dhanmondi
                <br />
                Dhaka 1205, Bangladesh
              </p>
              <a
                className="mt-3 block text-[10px] leading-[1.7] text-white/90 hover:text-white"
                href="tel:+8809612345678"
              >
                +880 9612-345678
              </a>
              <a
                className="mt-1 block text-[10px] leading-[1.7] text-white/90 hover:text-white"
                href="mailto:hello@roktosetu.org"
              >
                hello@roktosetu.org
              </a>
            </address>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-3 pt-4 text-[9px] text-white/75 sm:flex-row sm:items-center">
          <p>&copy; RoktoSetu. Made with care in Bangladesh.</p>
          <p>Every donation is a bridge to hope.</p>
        </div>
      </Container>
    </footer>
  );
}
