"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/content/site";
import {
  duplicateEngagementCampaignAction,
  setEngagementCampaignStatusAction,
} from "@/app/[locale]/admin/engagement/actions";

export function EngagementCampaignActions({
  campaignId,
  status,
  locale,
  canManage,
}: {
  campaignId: string;
  status: string;
  locale: Locale;
  canManage: boolean;
}) {
  const router = useRouter();
  const [statusState, statusAction, statusPending] = useActionState(
    setEngagementCampaignStatusAction,
    null,
  );
  const [duplicateState, duplicateAction, duplicatePending] = useActionState(
    duplicateEngagementCampaignAction,
    null,
  );

  // Server actions revalidate the route, but the already-rendered list keeps
  // its old data until refreshed. Refresh on success so the status badge and
  // the new draft appear immediately.
  useEffect(() => {
    if (statusState?.success || duplicateState?.success) router.refresh();
  }, [statusState, duplicateState, router]);

  if (!canManage) return null;

  const nextStatus =
    status === "ACTIVE" ? "PAUSED" : status === "ARCHIVED" ? null : "ACTIVE";

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {nextStatus ? (
        <form action={statusAction}>
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="id" value={campaignId} />
          <input type="hidden" name="status" value={nextStatus} />
          <button
            type="submit"
            disabled={statusPending}
            className="rounded-full border border-border px-2.5 py-1 text-[10px] font-semibold text-muted hover:border-accent hover:text-accent disabled:opacity-50"
          >
            {statusPending ? "…" : status === "ACTIVE" ? "Pause" : "Activate"}
          </button>
        </form>
      ) : null}

      <form action={duplicateAction}>
        <input type="hidden" name="locale" value={locale} />
        <input type="hidden" name="id" value={campaignId} />
        <button
          type="submit"
          disabled={duplicatePending}
          className="rounded-full border border-border px-2.5 py-1 text-[10px] font-semibold text-muted hover:border-accent hover:text-accent disabled:opacity-50"
        >
          {duplicatePending ? "…" : "Duplicate"}
        </button>
      </form>

      {status !== "ARCHIVED" ? (
        <form action={statusAction}>
          <input type="hidden" name="locale" value={locale} />
          <input type="hidden" name="id" value={campaignId} />
          <input type="hidden" name="status" value="ARCHIVED" />
          <button
            type="submit"
            disabled={statusPending}
            className="rounded-full border border-border px-2.5 py-1 text-[10px] font-semibold text-muted hover:border-red-400 hover:text-red-400 disabled:opacity-50"
          >
            Archive
          </button>
        </form>
      ) : null}

      {statusState?.success === false ? (
        <span className="text-[10px] text-red-400">{statusState.error}</span>
      ) : null}
      {duplicateState?.success === false ? (
        <span className="text-[10px] text-red-400">{duplicateState.error}</span>
      ) : null}
      {duplicateState?.success ? (
        <span className="text-[10px] text-green-500">Draft created</span>
      ) : null}
    </div>
  );
}
