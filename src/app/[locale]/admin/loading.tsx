import { ProfessionalLoader } from "@/components/ui/professional-loader";

export default function Loading() {
  return (
    <ProfessionalLoader
      label="Loading the admin workspace…"
      description="Syncing clients, projects, permissions and audit activity."
      size="lg"
      variant="fullScreen"
    />
  );
}
