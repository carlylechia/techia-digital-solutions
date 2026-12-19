import { AdminLoadingScreen } from "@/components/admin/admin-loading";

export default function Loading() {
  return (
    <AdminLoadingScreen
      label="Loading CRM contacts…"
      description="Opening contact threads and email history."
      variant="table"
    />
  );
}
