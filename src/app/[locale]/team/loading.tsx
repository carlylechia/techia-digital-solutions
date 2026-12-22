import {
  TeamMemberCardSkeleton,
} from "@/components/team/team-member-card";

export default function Loading() {
  return (
    <main
      className="container grid gap-6 py-8"
      aria-busy="true"
      aria-label="Loading the team directory"
    >
      <div className="h-64 rounded-[2.1rem] border border-border bg-surface-strong/60 sm:h-80" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <TeamMemberCardSkeleton key={index} />
        ))}
      </div>
    </main>
  );
}
