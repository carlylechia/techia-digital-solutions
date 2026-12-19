import { AdminLoadingScreen } from "@/components/admin/admin-loading";

export default function Loading() {
  return (
    <AdminLoadingScreen
      label="Loading AI usage & cost…"
      description="Aggregating token usage, cost estimates and recovery tasks."
      variant="table"
    />
  );
}
