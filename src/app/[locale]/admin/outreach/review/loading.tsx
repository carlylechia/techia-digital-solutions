import { AdminLoadingScreen } from "@/components/admin/admin-loading";

export default function Loading() {
  return (
    <AdminLoadingScreen
      label="Loading the review queue…"
      description="Collecting messages that need approval before sending."
      variant="table"
    />
  );
}
