import { AdminLoadingScreen } from "@/components/admin/admin-loading";

export default function Loading() {
  return (
    <AdminLoadingScreen
      label="Loading the outreach console…"
      description="Gathering campaigns, prospects and delivery queue status."
    />
  );
}
