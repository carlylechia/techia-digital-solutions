import type { AIEngagementMode } from "@/lib/ai/modes";

const AI_CHAT_TRIGGER_SELECTOR = '[data-ai-chat-trigger="true"]';
const ENTRY_CONTEXT_KEY = "techia_ai_entry_context";

/** Fired when an engagement surface asks the widget to open with context. */
export const AI_CHAT_OPEN_EVENT = "techia:ai-chat-open";
/** Fired by the widget whenever it opens or closes. */
export const AI_CHAT_STATE_EVENT = "techia:ai-chat-state";
/** Fired when a new entry context is stored. */
export const AI_CHAT_CONTEXT_EVENT = "techia:ai-chat-context";
/** Fired when the engagement settings (feature flags) are loaded. */
export const ENGAGEMENT_SETTINGS_EVENT = "techia:engagement-settings";

export type EngagementSettingsDetail = {
  growthAgentEnabled?: boolean;
};

export type AIChatEntryContext = {
  mode: AIEngagementMode;
  entrySource?: string;
  campaignId?: string;
  campaignName?: string;
  campaignHeadline?: string;
  triggerType?: string;
  pagePath?: string;
  pageTitle?: string;
  serviceSlug?: string;
  serviceName?: string;
  openingMessage?: string;
};

export type AIChatStateDetail = { open: boolean };

function safeSessionStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function readAIChatEntryContext(): AIChatEntryContext | null {
  const storage = safeSessionStorage();
  if (!storage) return null;
  try {
    const parsed = JSON.parse(storage.getItem(ENTRY_CONTEXT_KEY) || "null");
    if (!parsed || typeof parsed !== "object") return null;
    return parsed as AIChatEntryContext;
  } catch {
    return null;
  }
}

export function setAIChatEntryContext(context: AIChatEntryContext) {
  if (typeof window === "undefined") return;
  const storage = safeSessionStorage();
  try {
    storage?.setItem(ENTRY_CONTEXT_KEY, JSON.stringify(context));
  } catch {
    // Context is an enhancement; the widget still works without storage.
  }
  window.dispatchEvent(
    new CustomEvent<AIChatEntryContext>(AI_CHAT_CONTEXT_EVENT, {
      detail: context,
    }),
  );
}

export function clearAIChatEntryContext() {
  const storage = safeSessionStorage();
  try {
    storage?.removeItem(ENTRY_CONTEXT_KEY);
  } catch {
    // ignore
  }
}

/** Opens the single Growth Agent widget, optionally with conversation context. */
export function openAIChatWithContext(
  context: AIChatEntryContext,
  fallbackHref = "/ai-consultant",
) {
  if (typeof window === "undefined") return;
  setAIChatEntryContext(context);
  openAIChatWidget(fallbackHref);
}

export function openAIChatWidget(fallbackHref = "/ai-consultant") {
  if (typeof window === "undefined") return;

  const trigger = document.querySelector<HTMLButtonElement>(AI_CHAT_TRIGGER_SELECTOR);
  if (trigger) {
    // The widget listens for this event and opens instead of toggling, so an
    // already-open chat never closes when an engagement CTA is clicked.
    window.dispatchEvent(new CustomEvent(AI_CHAT_OPEN_EVENT));
    return;
  }

  window.location.assign(fallbackHref);
}

export function dispatchAIChatState(open: boolean) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<AIChatStateDetail>(AI_CHAT_STATE_EVENT, {
      detail: { open },
    }),
  );
}

export function subscribeAIChatState(
  handler: (open: boolean) => void,
): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = (event: Event) => {
    handler((event as CustomEvent<AIChatStateDetail>).detail?.open === true);
  };
  window.addEventListener(AI_CHAT_STATE_EVENT, listener);
  return () => window.removeEventListener(AI_CHAT_STATE_EVENT, listener);
}
