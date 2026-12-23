# SME Outreach Email Intelligence

How the admin outreach engine writes more varied, more human, more commercially
useful emails without inventing facts.

## What changed

| Area | Before | Now |
|---|---|---|
| Email intent | Describe teChia and the one service | Lead with the prospect's customer moment and what changes for them |
| Range | One primary service | One primary service plus an evidence-backed "growth stack" of up to three adjacent capabilities |
| Creative direction | Same structure every time | A deterministic marketing angle rotates with a stable seed (and on regeneration) |
| Industry context | Industry name only | A general customer-decision lens derived from the industry label |
| Service understanding | Label list in prompts | Each service described with its real playbook, customer value and natural complements |
| Assessment | Recommend services | Build one coherent 2–4 service stack around the biggest constraint |
| Regeneration | Reused a thin prompt | Rebuilds the evidence brief, rotates the angle, and passes the same quality gate |
| Guardrail | No catalogue-dump check | `service_dump` rejects emails naming four or more services |

## The mental model

The writer is asked to think in this order:

1. What does this business sell, and who decides to buy?
2. What does that customer need before they act (clarity, trust, convenience,
   a fast answer, a way to compare)?
3. Which single verified gap makes that harder today?
4. What becomes possible for the business if the friction disappears? Phrase
   it as an operational outcome, never a promised metric.
5. Which adjacent capability reinforces the same outcome? Mention it as a wider
   path, never as a second pitch.

That is why the email should read as "here is what this means for you and your
customer" rather than "here are our services".

## Where the intelligence lives

- `src/lib/outreach/opportunity-brief.ts`
  - `EMAIL_ANGLES`: nine marketing angles with priority, value and guardrail.
  - `GAP_TO_ANGLE_IDS` / `SERVICE_TO_ANGLE_IDS`: deterministic matching.
  - `selectEmailAngle`: stable hash rotation (a new seed on regeneration).
  - `buildIndustryLens`: general decision lens per sector, never a claim.
  - `growthStack`: supporting evidence + natural service complements, unique,
    capped at three, primary service excluded.
- `src/lib/outreach/constants.ts`
  - `OUTREACH_SERVICE_GROWTH_CONTEXT`: what the customer gets and which services
    naturally reinforce each playbook.
- `src/lib/outreach/prompts.ts`
  - Rewritten `EMAIL_SYSTEM_PROMPT` and `buildEmailUserPrompt` (angle, industry
    lens, customer value, wider capabilities, previous draft).
  - Assessment prompt now asks for a coherent service stack and names the
    business outcome.
- `src/lib/outreach/ai-services.ts`
  - `runEmailRegeneration` now takes the rebuilt brief and previous draft.
- `src/app/[locale]/admin/outreach/actions.ts`
  - Regeneration rebuilds the same deterministic brief the pipeline used and
    runs `finalizeEmailDraft`, so unsafe output falls back instead of being
    stored.

Prompt versions are bumped (`OUTREACH_ASSESS_V4`, `OUTREACH_EMAIL_V3`) and are
stored on every message so a draft can be traced to the instructions that
produced it.

## Invariants kept

- Only evidence supplied in the brief may be referenced.
- No invented numbers, reviews, clients, results, prices, guarantees, deadlines
  or familiarity.
- One primary gap per email.
- Low-pressure CTA, no fake urgency.
- Plain text, one permitted link (techiadigital.com), exact signature.
- Raw model output is schema-validated and then quality-gated.

## How to tune it

- Add or refine a service's customer value or complements in
  `OUTREACH_SERVICE_GROWTH_CONTEXT`.
- Add a new angle in `EMAIL_ANGLES` and map it to the relevant gaps/services.
- Add an industry lens branch in `buildIndustryLens`.
- Change email stage length or structure in `buildEmailUserPrompt`.
- Bump `OUTREACH_PROMPTS.email` / `assessment` after any prompt change.
- Run `pnpm exec vitest run tests/outreach-email-intelligence.test.ts
  tests/outreach-opportunity-brief.test.ts tests/outreach-ai-safety.test.ts`.

## What is deliberately not done

- No fabricated case studies or metrics to make emails sound stronger.
- No multi-service catalogue dump: range is context, not a pitch list.
- No AI call per question or per popup in the engagement system.
- No change to sending gates, suppression, approval or payment flows.
