import { AdminLoadingScreen } from "@/components/admin/admin-loading";

export default function Loading() {
  return (
    <AdminLoadingScreen
      label="Loading AI conversations…"
      description="Fetching chat sessions, message counts and token usage."
      variant="table"
    />
  );
}
