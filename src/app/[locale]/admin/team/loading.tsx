import { AdminLoadingScreen } from "@/components/admin/admin-loading";

export default function Loading() {
  return (
    <AdminLoadingScreen
      label="Loading the team directory…"
      description="Fetching professional profiles, departments and publishing status."
    />
  );
}
