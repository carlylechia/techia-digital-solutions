/** Shared outreach vocabulary. Pure data, safe to import from client components. */

export const OUTREACH_CAMPAIGN_STATUSES = [
  "DRAFT",
  "ACTIVE",
  "PAUSED",
  "COMPLETED",
  "ARCHIVED",
] as const;
export type OutreachCampaignStatusValue = (typeof OUTREACH_CAMPAIGN_STATUSES)[number];

export const OUTREACH_CAMPAIGN_MODES = ["MANUAL", "SEMI_AUTOMATIC", "AUTOMATIC"] as const;
export type OutreachCampaignModeValue = (typeof OUTREACH_CAMPAIGN_MODES)[number];

/**
 * Discovery provider selection.
 *
 * AUTO tries Google Places first and falls back to OpenStreetMap only when
 * Google is unusable. The other two pin a single provider and never switch
 * silently. These values live here so the client form and the server-side Zod
 * schema validate against exactly the same list.
 */
export const OUTREACH_DISCOVERY_PROVIDERS = ["GOOGLE_PLACES", "OPENSTREETMAP"] as const;
export type OutreachDiscoveryProviderValue = (typeof OUTREACH_DISCOVERY_PROVIDERS)[number];

export const DISCOVERY_PROVIDER_MODES = ["AUTO", "GOOGLE_PLACES", "OPENSTREETMAP"] as const;
export type DiscoveryProviderModeValue = (typeof DISCOVERY_PROVIDER_MODES)[number];

export const OUTREACH_DISCOVERY_PROVIDER_LABELS: Record<string, string> = {
  GOOGLE_PLACES: "Google Places",
  OPENSTREETMAP: "OpenStreetMap",
};

export const OUTREACH_PROSPECT_STATUSES = [
  "DISCOVERED",
  "ENRICHING",
  "QUALIFIED",
  "DISQUALIFIED",
  "READY_FOR_REVIEW",
  "APPROVED",
  "OUTREACH_ACTIVE",
  "REPLIED",
  "INTERESTED",
  "MEETING_BOOKED",
  "PROPOSAL",
  "WON",
  "LOST",
  "UNSUBSCRIBED",
  "BOUNCED",
  "PAUSED",
] as const;
export type OutreachProspectStatusValue = (typeof OUTREACH_PROSPECT_STATUSES)[number];

export const OUTREACH_MESSAGE_TYPES = ["INITIAL", "FOLLOW_UP_1", "FOLLOW_UP_2", "MANUAL", "REPLY"] as const;
export type OutreachMessageTypeValue = (typeof OUTREACH_MESSAGE_TYPES)[number];

export const OUTREACH_MESSAGE_STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "APPROVED",
  "QUEUED",
  "SENDING",
  "SENT",
  "DELIVERED",
  "OPENED",
  "CLICKED",
  "REPLIED",
  "BOUNCED",
  "FAILED",
  "CANCELLED",
] as const;
export type OutreachMessageStatusValue = (typeof OUTREACH_MESSAGE_STATUSES)[number];

export const OUTREACH_JOB_TYPES = [
  "DISCOVER",
  "ENRICH",
  "ASSESS",
  "GENERATE_EMAIL",
  "SEND_EMAIL",
  "SCHEDULE_FOLLOWUP",
  "PROCESS_REPLY",
  "REFRESH_PLACE",
] as const;
export type OutreachJobTypeValue = (typeof OUTREACH_JOB_TYPES)[number];

export const OUTREACH_JOB_STATUSES = ["PENDING", "PROCESSING", "COMPLETED", "FAILED", "CANCELLED"] as const;
export type OutreachJobStatusValue = (typeof OUTREACH_JOB_STATUSES)[number];

export const OUTREACH_SUPPRESSION_REASONS = [
  "UNSUBSCRIBED",
  "BOUNCED",
  "SPAM_COMPLAINT",
  "MANUAL",
  "DO_NOT_CONTACT",
] as const;
export type OutreachSuppressionReasonValue = (typeof OUTREACH_SUPPRESSION_REASONS)[number];

export const OUTREACH_MEETING_STATUSES = ["SCHEDULED", "COMPLETED", "CANCELLED", "NO_SHOW"] as const;
export type OutreachMeetingStatusValue = (typeof OUTREACH_MEETING_STATUSES)[number];

export const OUTREACH_EVENT_TYPES = [
  "DISCOVERED",
  "ENRICHED",
  "QUALIFIED",
  "DISQUALIFIED",
  "EMAIL_GENERATED",
  "EMAIL_APPROVED",
  "EMAIL_SENT",
  "EMAIL_DELIVERED",
  "EMAIL_OPENED",
  "EMAIL_CLICKED",
  "EMAIL_REPLIED",
  "FOLLOW_UP_SCHEDULED",
  "FOLLOW_UP_SENT",
  "MEETING_BOOKED",
  "UNSUBSCRIBED",
  "BOUNCED",
  "MANUAL_NOTE",
  "STATUS_CHANGED",
] as const;
export type OutreachEventTypeValue = (typeof OUTREACH_EVENT_TYPES)[number];

export const OUTREACH_TARGET_SERVICES = [
  { value: "WEBSITE", label: "Professional website" },
  { value: "LEAD_CAPTURE", label: "Lead capture and enquiry flow" },
  { value: "SEO_AND_GOOGLE_VISIBILITY", label: "SEO and Google visibility" },
  { value: "BOOKING_AND_QUOTES", label: "Booking and quote system" },
  { value: "ECOMMERCE", label: "E-commerce or online ordering" },
  { value: "CATALOGUE", label: "Online catalogue" },
  { value: "SOCIAL_MEDIA", label: "Social media support" },
  { value: "BRANDING", label: "Branding and digital identity" },
  { value: "WORKFLOW_AUTOMATION", label: "Workflow automation" },
  { value: "AI_ASSISTANT", label: "AI assistant" },
  { value: "BUSINESS_DASHBOARD", label: "Business dashboard" },
  { value: "ANALYTICS", label: "Analytics and reporting" },
] as const;
export type TargetService = (typeof OUTREACH_TARGET_SERVICES)[number]["value"];

export const OUTREACH_SERVICE_LABELS: Record<string, string> = Object.fromEntries(
  OUTREACH_TARGET_SERVICES.map((entry) => [entry.value, entry.label])
);

/**
 * Service playbooks used by the email writer.
 *
 * These are statements about what teChia can build, not claims about results or
 * about the prospect. They give the model concrete, accurate language so an
 * email can explain the relevant service without inventing capabilities,
 * guarantees, prices or client stories.
 */
export type OutreachServicePlaybook = {
  summary: string;
  deliverables: string[];
  /** What the service typically changes for a visitor or an operator. */
  outcome: string;
};

export const OUTREACH_SERVICE_PLAYBOOK: Record<string, OutreachServicePlaybook> = {
  WEBSITE: {
    summary: "a fast, mobile-first business website that makes the company's services and next step obvious",
    deliverables: ["clear service pages", "a mobile-friendly layout", "a visible enquiry path", "performance and SEO foundations"],
    outcome: "visitors can understand the offer quickly and act without hunting for a contact route",
  },
  LEAD_CAPTURE: {
    summary: "a structured enquiry journey that turns website interest into a usable business lead",
    deliverables: ["a short, low-friction enquiry form", "clear confirmation messaging", "lead routing to the right inbox or workspace", "spam and duplicate protection"],
    outcome: "enquiries arrive with the details needed to follow up instead of being lost in an unstructured inbox",
  },
  SEO_AND_GOOGLE_VISIBILITY: {
    summary: "search and Google Business foundations that help the right local customers find the business",
    deliverables: ["page titles and descriptions", "structured local content", "Google Business Profile alignment", "technical and internal-link checks"],
    outcome: "the business is easier to find for the services and areas it already serves",
  },
  BOOKING_AND_QUOTES: {
    summary: "an online booking or quote-request flow that removes manual back-and-forth",
    deliverables: ["a guided request or appointment form", "availability or service selection", "confirmation messages", "a simple operator view"],
    outcome: "customers can choose a time or request a quote at any hour without waiting for a reply",
  },
  ECOMMERCE: {
    summary: "an online ordering or checkout experience built around the way the business actually sells",
    deliverables: ["product or service listings", "a simple cart and checkout", "payment and delivery options", "order notifications"],
    outcome: "customers can complete a purchase without a phone call or a direct message",
  },
  CATALOGUE: {
    summary: "a clear online catalogue that presents the full range without a printed brochure",
    deliverables: ["organised product or service categories", "searchable listings", "useful images and descriptions", "an enquiry action on each item"],
    outcome: "visitors can explore the complete offer and start a conversation from the item that interests them",
  },
  SOCIAL_MEDIA: {
    summary: "a practical social presence connected to the website and the sales process",
    deliverables: ["profile alignment", "content pillars", "a simple publishing rhythm", "links back to the website's enquiry path"],
    outcome: "social interest has a consistent route into the business rather than ending at a post",
  },
  BRANDING: {
    summary: "a coherent visual and verbal identity that makes the business recognisable across every touchpoint",
    deliverables: ["logo and colour direction", "typography and layout rules", "key message guidance", "templates for digital use"],
    outcome: "the business looks consistent and credible wherever a customer meets it",
  },
  WORKFLOW_AUTOMATION: {
    summary: "automation that connects enquiries, follow-ups and internal hand-offs so fewer steps depend on memory",
    deliverables: ["enquiry routing", "automated acknowledgement and reminders", "status tracking", "a clear owner for each next step"],
    outcome: "the team spends less time copying information and more time on the work that needs a person",
  },
  AI_ASSISTANT: {
    summary: "a scoped AI assistant that answers common questions and captures the details a human needs",
    deliverables: ["a knowledge base built from approved content", "guardrails for what it can answer", "lead capture and hand-off", "a reviewable conversation log"],
    outcome: "routine questions are answered quickly while genuine enquiries reach the team with context",
  },
  BUSINESS_DASHBOARD: {
    summary: "a single operational dashboard for the numbers and tasks that currently live across spreadsheets and messages",
    deliverables: ["a focused set of metrics", "role-appropriate views", "data import or integration", "export and review workflows"],
    outcome: "the team can see what needs attention without assembling a report by hand",
  },
  ANALYTICS: {
    summary: "measurement that shows which pages, channels and enquiries actually produce business",
    deliverables: ["event and conversion tracking", "a concise reporting view", "campaign and source attribution", "regular review checkpoints"],
    outcome: "decisions are based on observed behaviour rather than assumptions",
  },
};

export function getOutreachServicePlaybook(service: string | null | undefined): OutreachServicePlaybook {
  if (!service) return OUTREACH_SERVICE_PLAYBOOK.WEBSITE;
  return OUTREACH_SERVICE_PLAYBOOK[service] ?? OUTREACH_SERVICE_PLAYBOOK.WEBSITE;
}

/**
 * Extra growth context used by the email writer.
 *
 * `customerValue` describes what changes for the prospect's customer or team
 * (never a promised metric). `related` lists services that naturally reinforce
 * the same business outcome so an email can show range without turning into a
 * catalogue dump.
 */
export const OUTREACH_SERVICE_GROWTH_CONTEXT: Record<
  string,
  { customerValue: string; related: TargetService[] }
> = {
  WEBSITE: {
    customerValue:
      "a visitor can understand the offer and take the next step without guessing where to look",
    related: ["SEO_AND_GOOGLE_VISIBILITY", "LEAD_CAPTURE", "BRANDING"],
  },
  LEAD_CAPTURE: {
    customerValue:
      "an interested visitor can send the right details in one step, and the team receives them in a usable form",
    related: ["WORKFLOW_AUTOMATION", "ANALYTICS", "WEBSITE"],
  },
  SEO_AND_GOOGLE_VISIBILITY: {
    customerValue:
      "someone searching for the service can recognise the business as relevant and local",
    related: ["WEBSITE", "BRANDING", "SOCIAL_MEDIA"],
  },
  BOOKING_AND_QUOTES: {
    customerValue:
      "a customer can choose a time or describe a project at any hour without waiting for a reply",
    related: ["WORKFLOW_AUTOMATION", "LEAD_CAPTURE", "ANALYTICS"],
  },
  ECOMMERCE: {
    customerValue:
      "a buyer can see what is available and complete an order without a phone call",
    related: ["CATALOGUE", "ANALYTICS", "WORKFLOW_AUTOMATION"],
  },
  CATALOGUE: {
    customerValue:
      "a visitor can compare the full range and ask about the exact item that fits",
    related: ["ECOMMERCE", "WEBSITE", "LEAD_CAPTURE"],
  },
  SOCIAL_MEDIA: {
    customerValue:
      "someone who discovers the business socially has a clear path to its services and to a conversation",
    related: ["BRANDING", "WEBSITE", "ANALYTICS"],
  },
  BRANDING: {
    customerValue:
      "the business is recognisable and credible at every touchpoint, from a post to an invoice",
    related: ["WEBSITE", "SOCIAL_MEDIA", "CATALOGUE"],
  },
  WORKFLOW_AUTOMATION: {
    customerValue:
      "an enquiry is acknowledged and routed without depending on someone remembering to do it",
    related: ["LEAD_CAPTURE", "BOOKING_AND_QUOTES", "AI_ASSISTANT"],
  },
  AI_ASSISTANT: {
    customerValue:
      "a routine question gets an immediate answer while a real enquiry reaches a person with context",
    related: ["WORKFLOW_AUTOMATION", "LEAD_CAPTURE", "ANALYTICS"],
  },
  BUSINESS_DASHBOARD: {
    customerValue:
      "the team can see what needs attention without rebuilding a report by hand",
    related: ["ANALYTICS", "WORKFLOW_AUTOMATION", "AI_ASSISTANT"],
  },
  ANALYTICS: {
    customerValue:
      "the business can see which pages and channels actually lead to enquiries",
    related: ["LEAD_CAPTURE", "SEO_AND_GOOGLE_VISIBILITY", "BUSINESS_DASHBOARD"],
  },
};

export function getOutreachServiceGrowthContext(service: string | null | undefined) {
  return (
    OUTREACH_SERVICE_GROWTH_CONTEXT[service ?? ""] ??
    OUTREACH_SERVICE_GROWTH_CONTEXT.WEBSITE
  );
}

export const OUTREACH_QUALIFICATION_STATUSES = ["QUALIFIED", "REVIEW", "DISQUALIFIED"] as const;
export type OutreachQualificationStatusValue = (typeof OUTREACH_QUALIFICATION_STATUSES)[number];

export const OUTREACH_QUALIFICATION_LABELS: Record<string, string> = {
  QUALIFIED: "Qualified",
  REVIEW: "Review",
  DISQUALIFIED: "Disqualified",
};

export const OUTREACH_REPLY_CATEGORIES = [
  "INTERESTED",
  "QUESTION",
  "MEETING_REQUEST",
  "PRICE_REQUEST",
  "NOT_INTERESTED",
  "ALREADY_HAS_PROVIDER",
  "LATER",
  "WRONG_CONTACT",
  "UNSUBSCRIBE",
  "BOUNCE",
  "OTHER",
] as const;
export type ReplyCategory = (typeof OUTREACH_REPLY_CATEGORIES)[number];

/**
 * Reply categories that always require a human. The AI never negotiates, never
 * promises and never decides pricing.
 */
export const OUTREACH_ESCALATION_CATEGORIES: readonly ReplyCategory[] = [
  "INTERESTED",
  "MEETING_REQUEST",
  "PRICE_REQUEST",
  "QUESTION",
];

export const OUTREACH_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  ACTIVE: "Active",
  PAUSED: "Paused",
  COMPLETED: "Completed",
  ARCHIVED: "Archived",
  DISCOVERED: "Discovered",
  ENRICHING: "Enriching",
  QUALIFIED: "Qualified",
  DISQUALIFIED: "Disqualified",
  READY_FOR_REVIEW: "Ready for review",
  APPROVED: "Approved",
  OUTREACH_ACTIVE: "Outreach active",
  REPLIED: "Replied",
  INTERESTED: "Interested",
  MEETING_BOOKED: "Meeting booked",
  PROPOSAL: "Proposal",
  WON: "Won",
  LOST: "Lost",
  UNSUBSCRIBED: "Unsubscribed",
  BOUNCED: "Bounced",
  PENDING_APPROVAL: "Pending approval",
  QUEUED: "Queued",
  SENDING: "Sending",
  SENT: "Sent",
  DELIVERED: "Delivered",
  OPENED: "Opened",
  CLICKED: "Clicked",
  REPLIED_MESSAGE: "Replied",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No show",
  INITIAL: "Initial",
  FOLLOW_UP_1: "Follow-up 1",
  FOLLOW_UP_2: "Follow-up 2",
  MANUAL: "Manual",
  REPLY: "Reply",
  PENDING: "Pending",
  PROCESSING: "Processing",
};

export type Tone = "default" | "good" | "warn" | "danger" | "quiet";

export function prospectStatusTone(status: string): Tone {
  if (["WON", "INTERESTED", "MEETING_BOOKED", "PROPOSAL", "QUALIFIED", "APPROVED"].includes(status)) return "good";
  if (["LOST", "DISQUALIFIED", "UNSUBSCRIBED", "BOUNCED"].includes(status)) return "danger";
  if (["PAUSED", "REPLIED", "OUTREACH_ACTIVE", "READY_FOR_REVIEW"].includes(status)) return "warn";
  if (["DISCOVERED", "ENRICHING"].includes(status)) return "quiet";
  return "default";
}

export function messageStatusTone(status: string): Tone {
  if (["SENT", "DELIVERED", "OPENED", "CLICKED", "REPLIED"].includes(status)) return "good";
  if (["BOUNCED", "FAILED"].includes(status)) return "danger";
  if (["PENDING_APPROVAL", "QUEUED", "SENDING", "APPROVED"].includes(status)) return "warn";
  if (["DRAFT", "CANCELLED"].includes(status)) return "quiet";
  return "default";
}

export function jobStatusTone(status: string): Tone {
  if (status === "COMPLETED") return "good";
  if (status === "FAILED") return "danger";
  if (status === "PROCESSING") return "warn";
  return "quiet";
}

/**
 * Run outcome tone. PARTIAL is distinct from FAILED: some work completed and some
 * did not, which an operator needs to see differently from a run that never
 * started or died outright.
 */
export function runStatusTone(status: string): Tone {
  if (status === "COMPLETED") return "good";
  if (status === "FAILED") return "danger";
  if (status === "PARTIAL" || status === "RUNNING") return "warn";
  return "quiet";
}
