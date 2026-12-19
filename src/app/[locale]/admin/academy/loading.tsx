import { AdminLoadingScreen } from "@/components/admin/admin-loading";

export default function Loading() {
  return (
    <AdminLoadingScreen
      label="Loading the academy catalog…"
      description="Fetching courses, packs, pricing and order data."
    />
  );
}
