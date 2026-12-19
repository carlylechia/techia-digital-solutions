import { ProfessionalLoader } from "@/components/ui/professional-loader";

export default function Loading() {
  return (
    <main className="grid min-h-dvh place-items-center bg-background px-4 pb-28 pt-10 text-primary">
      <ProfessionalLoader
        label="Loading Editorial Studio…"
        description="Fetching drafts, submissions, writers and publishing activity."
        size="lg"
      />
    </main>
  );
}
