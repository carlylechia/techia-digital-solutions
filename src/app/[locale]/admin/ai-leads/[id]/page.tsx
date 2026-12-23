import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { notFound, redirect } from "next/navigation";
import {
  AILeadConvertForm,
  AILeadEmailForm,
  AILeadStatusForm,
} from "@/components/admin/ai-lead-detail-forms";
import { UserPlus } from "lucide-react";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { AdminSubpageHeader } from "@/components/admin/admin-subpage-header";
import { Logo } from "@/components/brand/Logo";
import { isLocale, type Locale } from "@/content/site";
import { authOptions } from "@/lib/auth";
import { getPrisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin/session";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale } = await params;
  const locale = isLocale(rawLocale) ? rawLocale : "en";
  return {
    title: locale === "fr" ? "Détail Lead IA · Admin · teChia" : "AI Lead Detail · Admin · teChia",
    robots: { index: false, follow: false },
  };
}

const SCORE_COLORS: Record<string, string> = {
  HOT: "bg-red-500/10 text-red-400 border-red-500/20",
  WARM: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  COLD: "bg-slate-500/10 text-slate-400 border-slate-500/20",
};

const STATUS_COLORS: Record<string, string> = {
  NEW: "bg-accent/10 text-accent border-accent/20",
  CONTACTED: "bg-green-500/10 text-green-400 border-green-500/20",
  QUALIFIED: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  CLOSED: "bg-slate-500/10 text-slate-400 border-slate-500/20",
  CONVERTED: "bg-blue-500/10 text-blue-400 border-blue-500/20",
};

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
      <span className="w-36 shrink-0 text-xs font-semibold uppercase tracking-wider text-muted">
        {label}
      </span>
      <span className="min-w-0 break-words text-sm text-primary">{value}</span>
    </div>
  );
}

function readScoreEvidence(
  value: unknown,
): { points?: number; signals: Array<{ signal: string; points?: number; detail?: string }> } | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as Record<string, unknown>;
  const signals: Array<{ signal: string; points?: number; detail?: string }> = [];
  if (Array.isArray(raw.signals)) {
    for (const item of raw.signals) {
      if (!item || typeof item !== "object") continue;
      const signal = item as Record<string, unknown>;
      if (typeof signal.signal !== "string") continue;
      signals.push({
        signal: signal.signal,
        points: typeof signal.points === "number" ? signal.points : undefined,
        detail: typeof signal.detail === "string" ? signal.detail : undefined,
      });
    }
  }
  return {
    points: typeof raw.points === "number" ? raw.points : undefined,
    signals,
  };
}

function readAnswers(
  value: unknown,
): Array<{ stepId: string; question?: string; answer: string }> {
  if (!Array.isArray(value)) return [];
  const answers: Array<{ stepId: string; question?: string; answer: string }> = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const raw = item as Record<string, unknown>;
    if (typeof raw.stepId !== "string") continue;
    const answer = Array.isArray(raw.answer)
      ? raw.answer.filter((part): part is string => typeof part === "string").join(", ")
      : typeof raw.answer === "string"
        ? raw.answer
        : "";
    answers.push({
      stepId: raw.stepId,
      question: typeof raw.question === "string" ? raw.question : undefined,
      answer,
    });
  }
  return answers;
}

export default async function AILeadDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale: rawLocale, id } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale as Locale;

  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return (
      <main className="min-h-dvh bg-background px-3 py-8 text-primary sm:px-4 sm:py-12">
        <section className="mx-auto mb-8 max-w-3xl text-center">
          <div className="mb-6 flex justify-center sm:mb-8">
            <Logo locale={locale} variant="horizontal" size="md" theme="auto" />
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Secure admin</p>
          <h1 className="mt-4 text-3xl font-semibold sm:text-4xl md:text-6xl">AI Lead Detail</h1>
        </section>
        <AdminLoginForm locale={locale} />
      </main>
    );
  }

  try {
    await requireAdmin("ai.leads.view");
  } catch {
    redirect("/admin");
  }

  const prisma = getPrisma();
  if (!prisma) {
    return (
      <main className="grid min-h-dvh place-items-center bg-background p-4 text-primary">
        <p className="text-muted">Database unavailable.</p>
      </main>
    );
  }

  const lead = await prisma.aILead.findUnique({ where: { id } }).catch(() => null);
  if (!lead) notFound();

  // Load the linked AI conversation and its messages if present
  const conversation =
    lead.conversationId
      ? await prisma.aIConversation
          .findUnique({
            where: { id: lead.conversationId },
            include: { messages: { orderBy: { createdAt: "asc" } } },
          })
          .catch(() => null)
      : null;

  // Attribution extras are best-effort: an older database without the
  // engagement tables must still render the lead itself.
  const [engagementResponses, campaignConversions] = await Promise.all([
    (lead.conversationId
      ? prisma.engagementResponse.findMany({
          where: { conversationId: lead.conversationId },
          orderBy: { createdAt: "desc" },
          take: 10,
        })
      : lead.visitorKey
        ? prisma.engagementResponse.findMany({
            where: { visitorKey: lead.visitorKey },
            orderBy: { createdAt: "desc" },
            take: 10,
          })
        : Promise.resolve([])
    ).catch(() => []),
    prisma.campaignConversion
      .findMany({
        where: { leadId: lead.id },
        orderBy: { createdAt: "desc" },
      })
      .catch(() => []),
  ]);

  const scoreEvidence = readScoreEvidence(lead.leadScoreEvidence);

  return (
    <main className="min-h-dvh bg-background px-3 pb-28 pt-5 text-primary sm:px-4 sm:pb-12 sm:pt-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <AdminSubpageHeader
          locale={locale}
          eyebrow="AI tools"
          title={lead.name || "Unnamed Lead"}
          description={`Captured ${lead.createdAt.toLocaleString()} · Updated ${lead.updatedAt.toLocaleString()}`}
          icon={UserPlus}
          backHref={`/${locale}/admin/ai-leads`}
          backLabel="AI Leads"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={[
                "inline-flex rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase",
                SCORE_COLORS[lead.leadScore] ?? "bg-muted/10 text-muted border-muted/20",
              ].join(" ")}
            >
              {lead.leadScore}
            </span>
            <span
              className={[
                "inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium",
                STATUS_COLORS[lead.status] ?? "bg-muted/10 text-muted border-muted/20",
              ].join(" ")}
            >
              {lead.status}
            </span>
          </div>
        </AdminSubpageHeader>

        <div className="admin-fade-in grid min-w-0 gap-6 lg:grid-cols-3">
          {/* Left column: lead info + actions */}
          <div className="space-y-6 lg:col-span-2">

            {/* Lead Details */}
            <section className="rounded-2xl border border-border bg-surface p-5">
              <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-accent">
                Lead Information
              </h2>
              <div className="space-y-3">
                <InfoRow label="Name" value={lead.name} />
                <InfoRow label="Email" value={lead.email} />
                <InfoRow label="Phone" value={lead.phone} />
                <InfoRow label="Company" value={lead.companyName} />
                <InfoRow label="Industry" value={lead.industry} />
                <InfoRow label="Service" value={lead.serviceInterest} />
                <InfoRow label="Budget" value={lead.budgetRange} />
                <InfoRow label="Timeline" value={lead.timeline} />
                <InfoRow label="Source" value={lead.source} />
                <InfoRow label="Campaign" value={lead.campaignName} />
                <InfoRow label="Entry point" value={lead.entryPoint} />
                <InfoRow label="Trigger" value={lead.triggerType} />
                <InfoRow label="Engagement mode" value={lead.engagementMode} />
                <InfoRow label="Visitor locale" value={lead.visitorLocale} />
                <InfoRow
                  label="Contact consent"
                  value={
                    lead.contactConsent
                      ? "Granted for this request"
                      : "Not granted"
                  }
                />
                <InfoRow
                  label="Marketing consent"
                  value={lead.marketingConsent ? "Opted in (optional)" : "Not opted in"}
                />
                {lead.visitorKey && (
                  <InfoRow
                    label="Visitor key"
                    value={`${lead.visitorKey.slice(0, 12)}… (anonymous)`}
                  />
                )}
                {lead.referrer && <InfoRow label="Referrer" value={lead.referrer} />}
                {lead.sourceUrl && (
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-4">
                    <span className="w-36 shrink-0 text-xs font-semibold uppercase tracking-wider text-muted">
                      Source URL
                    </span>
                    <a
                      href={lead.sourceUrl}
                      className="min-w-0 break-words text-sm text-accent hover:underline"
                    >
                      {lead.sourceUrl}
                    </a>
                  </div>
                )}
                {lead.conversationId && (
                  <InfoRow label="Conversation ID" value={lead.conversationId} />
                )}
              </div>

              {lead.projectSummary && (
                <div className="mt-4 rounded-xl border border-border bg-background p-4">
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                    AI Project Summary
                  </p>
                  <p className="text-sm leading-relaxed text-primary">{lead.projectSummary}</p>
                </div>
              )}
            </section>

            {/* Deterministic score evidence */}
            {scoreEvidence && scoreEvidence.signals.length > 0 && (
              <section className="rounded-2xl border border-border bg-surface p-5">
                <h2 className="mb-1 text-sm font-bold uppercase tracking-wider text-accent">
                  Lead Score Evidence
                </h2>
                <p className="mb-4 text-xs text-muted">
                  {lead.leadScore} · {scoreEvidence.points ?? 0} points · computed
                  server-side, never from the client score.
                </p>
                <div className="grid gap-2">
                  {scoreEvidence.signals.map((signal) => (
                    <div
                      key={`${signal.signal}-${signal.points ?? 0}`}
                      className="flex items-start justify-between gap-3 rounded-xl border border-border bg-background px-3 py-2"
                    >
                      <div>
                        <p className="text-xs font-semibold text-primary">
                          {signal.signal.replaceAll("_", " ")}
                        </p>
                        {signal.detail && (
                          <p className="text-[11px] text-muted">{signal.detail}</p>
                        )}
                      </div>
                      <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-bold text-accent">
                        +{signal.points ?? 0}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Structured engagement responses */}
            {engagementResponses.length > 0 && (
              <section className="rounded-2xl border border-border bg-surface p-5">
                <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-accent">
                  Engagement Responses
                </h2>
                <div className="grid gap-3">
                  {engagementResponses.map((response) => {
                    const answers = readAnswers(response.answers);
                    return (
                      <div
                        key={response.id}
                        className="rounded-xl border border-border bg-background p-3"
                      >
                        <p className="mb-2 text-[10px] uppercase tracking-wider text-muted">
                          {response.createdAt.toLocaleString()} ·{" "}
                          {response.locale?.toUpperCase() || "EN"} ·{" "}
                          {response.completed ? "completed" : "partial"}
                        </p>
                        <div className="grid gap-1.5">
                          {answers.length === 0 ? (
                            <p className="text-xs text-muted">No readable answers.</p>
                          ) : (
                            answers.map((answer) => (
                              <div key={answer.stepId} className="text-xs">
                                <span className="font-semibold text-primary">
                                  {answer.question || answer.stepId}:
                                </span>{" "}
                                <span className="text-muted">{answer.answer}</span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Campaign conversions */}
            {campaignConversions.length > 0 && (
              <section className="rounded-2xl border border-border bg-surface p-5">
                <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-accent">
                  Campaign Conversions
                </h2>
                <div className="grid gap-2">
                  {campaignConversions.map((conversion) => (
                    <div
                      key={conversion.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-primary">
                        {conversion.conversionType.replaceAll("_", " ")}
                      </span>
                      <span className="text-muted">
                        {conversion.campaignId.slice(0, 10)}… ·{" "}
                        {conversion.verified ? "verified" : "unverified"} ·{" "}
                        {conversion.createdAt.toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Conversation Transcript */}
            {conversation && conversation.messages.length > 0 && (
              <section className="rounded-2xl border border-border bg-surface p-5">
                <h2 className="mb-1 text-sm font-bold uppercase tracking-wider text-accent">
                  AI Chat Transcript
                </h2>
                <p className="mb-4 text-xs text-muted">
                  {conversation.messageCount} messages ·{" "}
                  {conversation.totalTokens.toLocaleString()} tokens ·{" "}
                  Session {conversation.sessionId.slice(0, 12)}…
                </p>

                {conversation.summary && (
                  <div className="mb-4 rounded-xl border border-border bg-background p-3">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">
                      Conversation Summary
                    </p>
                    <p className="text-sm leading-relaxed text-primary">{conversation.summary}</p>
                  </div>
                )}

                <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                  {conversation.messages.map((msg) => {
                    const isUser = msg.role === "user";
                    return (
                      <div
                        key={msg.id}
                        className={["flex gap-3", isUser ? "flex-row-reverse" : "flex-row"].join(" ")}
                      >
                        <div
                          className={[
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                            isUser
                              ? "bg-accent/20 text-accent"
                              : "bg-purple-500/20 text-purple-400",
                          ].join(" ")}
                        >
                          {isUser ? "U" : "AI"}
                        </div>
                        <div
                          className={[
                            "max-w-[75%] rounded-2xl px-4 py-2.5",
                            isUser
                              ? "rounded-tr-sm bg-accent/10 text-primary"
                              : "rounded-tl-sm bg-surface-strong text-primary border border-border",
                          ].join(" ")}
                        >
                          <p className="whitespace-pre-wrap text-sm leading-relaxed">
                            {msg.content}
                          </p>
                          <p className="mt-1 text-[10px] text-muted">
                            {msg.createdAt.toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {!conversation && lead.conversationId && (
              <section className="rounded-2xl border border-border bg-surface p-5">
                <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-accent">
                  AI Chat Transcript
                </h2>
                <p className="text-sm text-muted">
                  Conversation record not found (ID: {lead.conversationId}).
                </p>
              </section>
            )}

            {!lead.conversationId && (
              <section className="rounded-2xl border border-border/50 bg-surface/50 p-5">
                <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-muted">
                  AI Chat Transcript
                </h2>
                <p className="text-sm text-muted">No linked conversation for this lead.</p>
              </section>
            )}
          </div>

          {/* Right column: actions */}
          <div className="space-y-5">

            {/* Update Status */}
            <section className="rounded-2xl border border-border bg-surface p-5">
              <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-accent">
                Update Status
              </h2>
              <AILeadStatusForm
                leadId={lead.id}
                currentStatus={lead.status}
                locale={locale}
              />
            </section>

            {/* Send Email */}
            {lead.email ? (
              <section className="rounded-2xl border border-border bg-surface p-5">
                <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-accent">
                  Send Email
                </h2>
                <AILeadEmailForm
                  leadId={lead.id}
                  toEmail={lead.email}
                  leadName={lead.name}
                  locale={locale}
                />
              </section>
            ) : (
              <section className="rounded-2xl border border-border/50 bg-surface/50 p-5">
                <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-muted">
                  Send Email
                </h2>
                <p className="text-sm text-muted">No email address on record for this lead.</p>
              </section>
            )}

            {/* Convert to Client */}
            <section className="rounded-2xl border border-border bg-surface p-5">
              <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-accent">
                Convert to Client
              </h2>
              <AILeadConvertForm
                lead={{
                  id: lead.id,
                  name: lead.name,
                  email: lead.email,
                  phone: lead.phone,
                  companyName: lead.companyName,
                  status: lead.status,
                }}
                locale={locale}
              />
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
