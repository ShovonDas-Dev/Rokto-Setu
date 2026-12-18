import { BackendHealthCheck } from "@/components/BackendHealthCheck";

export default function Home() {
  return (
    <main className="mx-auto max-w-xl space-y-4 p-8">
      <h1 className="text-2xl font-semibold">Rokto Setu</h1>
      <BackendHealthCheck />
    </main>
  );
}
