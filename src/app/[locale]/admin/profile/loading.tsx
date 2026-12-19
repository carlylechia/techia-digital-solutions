import { AdminLoadingScreen } from "@/components/admin/admin-loading";

export default function Loading() {
  return (
    <AdminLoadingScreen
      label="Loading your profile…"
      description="Fetching your account details and security preferences."
      variant="minimal"
    />
  );
}
