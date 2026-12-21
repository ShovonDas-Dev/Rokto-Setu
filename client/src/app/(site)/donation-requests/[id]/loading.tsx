import { Container } from "@/components/ui/Container";

export default function DonationRequestDetailsLoading() {
  return (
    <main className="min-w-0">
      <Container className="py-10 max-[560px]:py-7" size="content">
        <div aria-hidden="true" className="grid gap-6">
          <div className="h-5 w-36 animate-pulse rounded-full bg-secondary" />
          <div className="h-10 w-full max-w-md animate-pulse rounded-control bg-secondary" />
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="h-[440px] animate-pulse rounded-card bg-secondary" />
            <div className="h-[320px] animate-pulse rounded-card bg-secondary" />
          </div>
        </div>
        <span className="sr-only">Loading donation request...</span>
      </Container>
    </main>
  );
}
