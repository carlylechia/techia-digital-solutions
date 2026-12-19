import { AdminLoadingScreen } from "@/components/admin/admin-loading";

export default function Loading() {
  return (
    <AdminLoadingScreen
      label="Loading prospect details…"
      description="Fetching contact signals, evidence and outreach history."
      variant="minimal"
    />
  );
}
