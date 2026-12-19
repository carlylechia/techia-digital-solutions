import { AdminLoadingScreen } from "@/components/admin/admin-loading";

export default function Loading() {
  return (
    <AdminLoadingScreen
      label="Loading lead details…"
      description="Fetching contact information, scoring and outreach history."
      variant="minimal"
    />
  );
}
