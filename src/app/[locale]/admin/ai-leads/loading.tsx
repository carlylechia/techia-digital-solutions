import { AdminLoadingScreen } from "@/components/admin/admin-loading";

export default function Loading() {
  return (
    <AdminLoadingScreen
      label="Loading AI leads…"
      description="Scoring captured leads and preparing the pipeline view."
      variant="table"
    />
  );
}
