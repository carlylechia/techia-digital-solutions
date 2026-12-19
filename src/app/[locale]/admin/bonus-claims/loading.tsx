import { AdminLoadingScreen } from "@/components/admin/admin-loading";

export default function Loading() {
  return (
    <AdminLoadingScreen
      label="Loading bonus claims…"
      description="Collecting buyer proofs and pending deliveries."
      variant="table"
    />
  );
}
