# AI Growth Agent & Smart Engagement Engine

Implementation and admin guide for the teChia AI Growth Agent upgrade and the
website-wide engagement system.

- Branch: `feature/ai-growth-engagement-engine`
- Migration: `prisma/migrations/20261223120000_add_smart_engagement_engine`
- Admin routes: `/[locale]/admin/engagement`, `/[locale]/admin/engagement/analytics`
- No new environment variables are required.

---

## 1. Architecture

The system extends the existing AI agent instead of creating a parallel
chatbot:

```
Public pages
  ├─ AIChatWidget ──► AIChatPanel ──► POST/PUT /api/ai/techia-agent
  └─ EngagementCoordinator
        ├─ GET  /api/engagement/campaigns   (eligible campaigns, no AI)
        ├─ POST /api/engagement/events      (anonymous analytics)
        ├─ POST /api/engagement/responses   (deterministic answers)
        └─ CTA ──► same AIChatWidget (entry context, same conversation)
Admin
  └─ /[locale]/admin/engagement ── server actions ──► EngagementCampaign/Setting
                                 └─► /analytics (DB aggregation)
```

Key decisions:

- **One chat backend.** Welcome, exit intent, page assistance, service
  discovery, qualification and Academy all call the existing
  `/api/ai/techia-agent`. The mode changes instructions, history depth and
  output budget only.
- **Deterministic first.** Trigger timing, targeting, frequency, conflict
  resolution and question flows are pure functions. No OpenAI request is made
  on page load, popup impression or question answer.
- **Server authority.** Permissions, campaign status, conversation ownership,
  attribution and lead score are validated/recomputed on the server.
- **Additive only.** Existing AI, Academy, checkout, CRM and blog flows are
  untouched; the migration only adds columns, tables and indexes.

Core files:

| Area | Files |
|---|---|
| Modes and prompts | `src/lib/ai/modes.ts`, `src/lib/ai/prompts.ts` |
| Service knowledge | `src/content/service-knowledge.ts`, `src/lib/ai/service-knowledge.ts` |
| Lead scoring | `src/lib/ai/lead-scoring.ts` |
| Engagement rules | `src/lib/engagement/rules.ts` |
| Validation | `src/lib/engagement/validation.ts` |
| Server service | `src/lib/engagement/service.ts` |
| Analytics | `src/lib/engagement/analytics.ts` |
| Public client | `src/components/engagement/*`, `src/lib/engagement/visitor.ts` |
| Admin | `src/app/[locale]/admin/engagement/**`, `src/components/admin/engagement/**` |

---

## 2. New Prisma models

All changes are additive.

| Model | Purpose |
|---|---|
| `EngagementCampaign` | Campaign configuration: interaction type, copy (EN/FR), trigger, targeting, frequency, dates, priority, status, CTA, chat mode and question flow |
| `EngagementEvent` | Anonymous events: impression, dismissal, CTA click, chat opened, question answered, response completed, lead submitted, conversion attributed. `dedupeKey` is unique |
| `VisitorEngagement` | Lightweight anonymous summary per local visitor key: visits, impressions, dismissals, chats, forms, last path. No IP, no PII |
| `EngagementResponse` | Structured answers from configured question flows |
| `CampaignConversion` | Campaign ↔ lead/conversation conversion record (`LEAD_SUBMITTED`, ...). Unique per campaign + lead + type |
| `EngagementSetting` | Singleton (`id = "default"`) with the five independent feature flags |

Additive columns:

- `AIConversation`: `engagementMode`, `entrySource`, `campaignId`,
  `campaignName`, `triggerType`, `visitorKey`, `serviceSlug`, `pagePath`,
  `pageTitle`.
- `AILead`: `leadScoreEvidence`, `campaignId`, `campaignName`, `entryPoint`,
  `triggerType`, `sourceUrl`, `referrer`, `visitorLocale`, `engagementMode`,
  `visitorKey`, `contactConsent`, `marketingConsent`.
- `AIUsage`: `engagementMode`, `campaignId`.

---

## 3. Migrations

The migration is additive and includes an idempotent permission backfill for
existing `AdminRole` rows.

```bash
# inspect first
pnpm exec prisma validate
pnpm exec prisma migrate status

# development
pnpm prisma migrate dev

# production / preview
pnpm prisma migrate deploy
```

The backfill adds `engagement.view` and `engagement.analytics.view` to every
role, and `engagement.manage` to roles with level ≥ 45 that already had
`ai.leads.view` (plus `super_admin`/`admin`). Permissions remain editable
afterwards.

No database reset is required or permitted.

---

## 4. Admin permissions

| Permission | Capability |
|---|---|
| `engagement.view` | Open the campaign list and preview campaigns |
| `engagement.manage` | Feature flags, create/edit/duplicate/activate/pause/archive campaigns |
| `engagement.analytics.view` | Open the engagement analytics dashboard |

Default role seeds:

- `super_admin`, `admin`: all three (through the full permission list).
- `operations_manager`, `content_manager`, `sales_manager`: all three.
- `viewer`: view + analytics only.
- `editor`, `writer`: none (they keep the AI dashboards they already had).

All mutations run through server actions that call `requireAdmin(...)`; the UI
hiding is never the only protection.

---

## 5. Campaign configuration

Fields in the editor:

- Internal name, interaction type (`WELCOME`, `EXIT_INTENT`,
  `CONTEXTUAL_PROMPT`, `ACTIVE_DIRECTIVE`), status
  (`DRAFT`/`ACTIVE`/`PAUSED`/`ARCHIVED`), priority (higher wins).
- Public headline and description in EN and FR. French falls back to English.
- Page include/exclude patterns (`/services/*`, `/courses`, absolute URLs).
  Exclusions always win. Empty include = every public page.
- Device targeting (`desktop`, `tablet`, `mobile`), language targeting
  (`en`, `fr`) and audience (`ALL`, `NEW`, `RETURNING`). Empty = everyone.
- Trigger and timing: delay, scroll %, minimum pages viewed, time on page.
- Frequency: days between displays and maximum per session.
- Optional start/end dates.
- CTA: action (`NONE`, `OPEN_CHAT`, `OPEN_CONSULTANT`, `NAVIGATE`,
  `START_QUESTION_FLOW`), label, destination and chat mode.
- Optional question flow (1–8 steps): question/description EN/FR, answer type
  (single choice, multiple choice, short text), options EN/FR, required,
  free-text, next step and optional CTA.

The editor shows a live desktop/mobile EN/FR preview. Preview mode records
nothing.

---

## 6. Engagement triggers

| Trigger | Condition |
|---|---|
| `DELAY` | Time on page ≥ delay |
| `SCROLL` | Scroll depth ≥ configured % |
| `EXIT_INTENT` | Desktop pointer leaves through the top of the viewport, after the configured delay/time-on-page. On mobile (only if the campaign targets mobile) a 45 s + 25 % scroll fallback is used because mouse-out does not exist |
| `PAGE_VIEW` | Immediately after targeting checks |
| `PAGES_VIEWED` | Pages in the session ≥ minimum |
| `TIME_ON_PAGE` | Active seconds on page ≥ threshold |
| `RETURNING_VISITOR` | Visitor key seen more than 30 minutes ago |

No browser navigation is hijacked. Exit intent is never armed on checkout,
admin, writer or client-portal routes, and is suppressed while a form field or
the AI chat is active.

---

## 7. Frequency and conflict rules

- Server: a campaign is returned only if its last impression for this visitor
  is older than `frequencyDays` and the session impression count is below
  `maxPerSession` (DB-backed, survives new tabs).
- Browser: the same rules are mirrored in `localStorage`/`sessionStorage` so
  navigation between pages cannot re-show a campaign before the server round
  trip.
- Dismissal also updates the last-shown timestamp.
- Conflict resolution: eligible intrusive campaigns are ordered by priority
  then stable id. Only the first is shown. An active directive is shown only
  when no intrusive campaign is eligible.
- Suppression: chat open, form field focused, checkout route, internal route,
  or another surface already open.
- Defaults: welcome 8 s delay, once every 14 days; exit intent once every
  7 days; contextual prompts once per session/page; directives independently
  frequency-limited.

---

## 8. AI context modes

| Mode | Output cap | History | Behaviour |
|---|---|---|---|
| `CONSULTANT` | 500 | 6 | Full diagnosis and recommendation |
| `WELCOME` | 220 | 2 | Short first greeting, no personal data request |
| `EXIT_INTENT` | 220 | 4 | Under 80 words, low pressure |
| `PAGE_ASSIST` | 320 | 4 | Answers about the current page/service |
| `SERVICE_DISCOVERY` | 400 | 6 | Problem → at most two services |
| `LEAD_QUALIFICATION` | 350 | 6 | Progressive project scope |
| `ACADEMY` | 500 | 6 | Existing course/pack advisor and checkout handoff |

The effective output cap is `min(AI_PUBLIC_MAX_OUTPUT_TOKENS, mode cap)`.
Modes are normalised server-side; an unknown value becomes `CONSULTANT` and no
mode grants access to anything.

The full Academy catalogue is only injected when the conversation is
academy-related (courses path, academy mode or learning keywords), which keeps
non-Academy requests smaller.

---

## 9. Service knowledge management

`src/content/service-knowledge.ts` is the structured, verified bilingual
catalogue. Each entry mirrors the public service in `src/content/site.ts` and
adds problems addressed, target customers, use cases, deliverables, benefits,
complements, related solutions, requirements, pricing guidance, FAQs,
limitations, URL, CTA, priority, keywords and capability areas.

Rules:

- Only include capabilities that are genuinely offered.
- Never add prices, guarantees, certifications, clients or timelines that are
  not approved.
- Bump `SERVICE_KNOWLEDGE_VERSION` whenever facts change; server-side prompt
  caches are versioned by it.
- Academy courses remain DB-backed: the live published catalogue is the only
  source for course names, prices and checkout URLs.

The resolver (`src/lib/ai/service-knowledge.ts`) deterministically matches the
message and current page, boosts the page's service, and sends full details only
for the top 2–3 services plus the compact index of all ten.

---

## 10. Lead attribution and scoring

Attribution stored on `AILead`:

- `campaignId` / `campaignName` (validated against the campaign table; first
  touch comes from the owned conversation when available)
- `entryPoint`, `triggerType`, `sourceUrl`, `referrer`
- `visitorLocale`, `engagementMode`, `visitorKey`
- `conversationId`
- `contactConsent` (form submission = consent to be contacted about this
  request) and `marketingConsent` (separate, optional checkbox)

`src/lib/ai/lead-scoring.ts` recomputes HOT/WARM/COLD on the server:

- Valid email, phone, name, service identified, concrete need, business
  context, budget tier, timeline, consultation/proposal/purchase intent,
  urgency, course purchase selection.
- HOT requires a contact channel. Enthusiasm alone cannot make a lead HOT.
- Evidence (signal + points) is stored in `leadScoreEvidence` and shown in the
  lead detail page. The client-supplied score is validated for shape but never
  stored.

---

## 11. Analytics definitions

`/[locale]/admin/engagement/analytics` aggregates in PostgreSQL via Prisma
`groupBy`/`count` (no event rows loaded into memory).

| Metric | Definition |
|---|---|
| Impressions | `IMPRESSION` events |
| Engagement rate | max(chat opens, CTA clicks) / impressions |
| Dismissal rate | dismissals / impressions |
| Chat open rate | `CHAT_OPENED` / impressions |
| Response rate | `RESPONSE_COMPLETED` / impressions |
| Lead conversion rate | attributed leads / impressions |
| Attributed leads | `AILead` rows with a campaign in the period |
| Conversions | `CampaignConversion` rows (not revenue) |

Breakdowns: campaign, page, device, locale, AI usage by mode (tokens and
estimated cost from `AIUsage`), attributed lead scores.

**Revenue is never inferred from a checkout redirect.** Academy purchases are
only verified by the existing payment webhooks. Service enquiries are leads,
not signed contracts.

---

## 12. Privacy behaviour

- Anonymous visitor key is random and stored in `localStorage`; the chat
  session id is stored in `sessionStorage`. No fingerprinting.
- No raw IP is stored or sent to the AI model. The AI route keeps the existing
  salted SHA-256 IP hash for rate limiting.
- No personal information is required to dismiss a prompt or answer a question
  flow.
- Contact details are only collected in the existing secure lead form.
- Contact consent and marketing consent are distinct; marketing defaults to
  off.
- Event payloads are Zod-validated, size-capped and rate-limited.
- Conversation ownership is checked (`conversation.sessionId` must match the
  client session); a mismatch silently starts a new conversation.
- Client attribution and lead scores are never trusted without validation.
- Anonymous engagement data should be pruned periodically; the admin service
  exposes the timestamps needed for a retention job (recommended: 12 months for
  events, 24 months for visitor summaries).

---

## 13. Feature flags

`EngagementSetting` (admin → Website Engagement → Feature flags):

- AI Growth Agent
- Welcome engagement
- Exit-intent engagement
- Contextual prompts
- Active directives

The existing `AI_AGENT_ENABLED` environment kill switch still disables the
whole AI agent. `/ai-consultant` never depends on the engagement campaign
system. Campaign status is an independent second switch per campaign.

---

## 14. Environment variables

**No new variables are required.** Existing AI variables continue to apply
(`OPENAI_API_KEY`, `AI_AGENT_ENABLED`, `AI_PUBLIC_*`, `AI_DAILY_TOKEN_BUDGET`,
`AI_IP_HASH_SALT`). Settings and campaigns live in the database.

---

## 15. Testing

```bash
pnpm typecheck
pnpm lint
pnpm exec prisma validate
pnpm exec vitest run \
  tests/ai-modes.test.ts \
  tests/lead-scoring.test.ts \
  tests/service-knowledge.test.ts \
  tests/engagement-rules.test.ts \
  tests/engagement-validation.test.ts \
  tests/engagement-ui.test.tsx \
  tests/ai-chat-checkout-flow.test.tsx \
  tests/ai-checkout-components.test.tsx \
  tests/ai-academy-recommendation.test.ts \
  tests/ai-recommendation.test.ts \
  tests/ai-agent.test.ts \
  tests/admin-permissions.test.ts
pnpm build
```

Some pre-existing integration tests need a live PostgreSQL database
(`DATABASE_URL`) and fail in an environment without it; that is unrelated to
this feature.

---

## 16. Deployment

1. Review the additive migration and take a database backup/snapshot.
2. Deploy the code and run `pnpm prisma migrate deploy` (the migration only
   adds columns, tables, indexes and the permission backfill).
3. `pnpm prisma generate` happens automatically during the build.
4. Sign in as an admin with `engagement.manage`.
5. Open `/[locale]/admin/engagement` and confirm the five flags.
6. Create campaigns from templates and keep them `DRAFT`.
7. Preview EN/FR desktop/mobile.
8. Activate one campaign at a time, starting with a low-priority directive.
9. Watch analytics impressions, dismissals and chat opens before widening.
10. Do not deploy directly to production from a local machine.

---

## 17. Rollback

The feature can be rolled back without reverting data:

1. Turn off the five feature flags in the admin (immediate, no deploy).
2. Or set every campaign to `PAUSED`/`ARCHIVED`.
3. Or set `AI_AGENT_ENABLED=false` to stop the AI agent entirely.
4. The code can be reverted safely: the new columns/tables are unused by older
   code, so no destructive down-migration is needed. If a schema rollback is
   required, drop the new tables and columns manually after a backup.

Existing AI conversations, leads, Academy orders and payments are never
modified by the migration.

---

## 18. Admin usage guide

### Create a campaign

1. Go to `/[locale]/admin/engagement` → **New campaign**.
2. Pick a template or start blank.
3. Write EN copy (required) and FR copy (recommended).
4. Choose the interaction type: welcome dialog, exit intent, contextual
   prompt or non-modal directive.
5. Set page patterns (`/` for home, `/services/*` for all services,
   `/services/social-media-management` for one page).
6. Configure delay/scroll/time and frequency (start cautious: 7–14 days,
   1 per session).
7. Choose the CTA: open the existing AI chat (with a mode), navigate, or run a
   short question flow.
8. Check the live preview in both languages and both devices.
9. Save as draft, preview again, then activate.

### Operational tips

- Keep directives short; they are not modals.
- Never target checkout or payment pages.
- Use `NEW` audience for welcome, `RETURNING` for deeper prompts.
- Prefer one question flow of 2–3 steps; long surveys are dismissed.
- Put the highest-priority campaign on the most specific page.
- Pause a campaign instantly from the list if it feels noisy.
- Review dismissals weekly; high dismissal + low chat opens means the copy or
  trigger is wrong.

### Sample campaign configurations

All seven templates ship in `src/lib/engagement/default-campaigns.ts` and are
selectable in the editor:

1. **Homepage welcome** — `WELCOME`, `DELAY` 8 s, `/`, new visitors, 14 days,
   CTA opens chat in `WELCOME` mode.
2. **Services-page contextual prompt** — `CONTEXTUAL_PROMPT`, `TIME_ON_PAGE`
   25 s + 30 % scroll, `/services`, `/solutions`, 3 days, `SERVICE_DISCOVERY`.
3. **Website development exit intent** — `EXIT_INTENT`, desktop/tablet,
   `/services/*`, min 1 page + 15 s, 7 days, `EXIT_INTENT`.
4. **Social media services engagement** — `ACTIVE_DIRECTIVE`, `SCROLL` 40 %,
   `/services/social-media-management`, 5 days, `PAGE_ASSIST`.
5. **Academy engagement** — `CONTEXTUAL_PROMPT`, `DELAY` 12 s,
   `/courses`, `/cours`, 7 days, `ACADEMY` (live catalogue and secure
   checkout handoff preserved).
6. **General business enquiry** — `CONTEXTUAL_PROMPT`, `PAGES_VIEWED` 3,
   returning visitors, 14 days, three-step deterministic flow ending in chat
   (`LEAD_QUALIFICATION`).
7. **Contact-page assistance** — `ACTIVE_DIRECTIVE`, `DELAY` 10 s, `/contact`,
   2 days, `PAGE_ASSIST`.

Templates are always created as `DRAFT`.
