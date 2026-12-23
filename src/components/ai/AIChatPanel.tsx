"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Send, Sparkles, X } from "lucide-react";
import { AIMessageBubble } from "./AIMessageBubble";
import { AIQuickActions } from "./AIQuickActions";
import { LeadCaptureCard } from "./LeadCaptureCard";
import { RecommendationCard } from "./RecommendationCard";
import { TypingIndicator } from "./TypingIndicator";
import { COURSE_QUICK_ACTIONS } from "@/lib/ai/prompts";
import {
  getModeIntro,
  getModeQuickActions,
  normalizeEngagementMode,
  type AIEngagementMode,
} from "@/lib/ai/modes";
import {
  AI_CHAT_CONTEXT_EVENT,
  readAIChatEntryContext,
  type AIChatEntryContext,
} from "@/lib/ai/open-chat";
import {
  getOrCreateSessionId,
  getOrCreateVisitorKey,
} from "@/lib/engagement/visitor";
import {
  isPurchaseIntent,
  type AcademyRecommendation,
} from "@/lib/ai/recommendation";

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  isError?: boolean;
}

interface AIChatPanelProps {
  onClose: () => void;
}

const MESSAGES_STORAGE_KEY = "techia_ai_messages";
const CONVERSATION_STORAGE_KEY = "techia_ai_conversation";

function generateId() {
  return Math.random().toString(36).substring(2, 10);
}

function loadStoredMessages(): Message[] | null {
  if (typeof window === "undefined") return null;
  try {
    const parsed = JSON.parse(
      window.sessionStorage.getItem(MESSAGES_STORAGE_KEY) || "null",
    );
    if (!Array.isArray(parsed)) return null;
    const valid = parsed.filter(
      (item): item is Message =>
        item &&
        typeof item === "object" &&
        (item.role === "user" || item.role === "assistant") &&
        typeof item.content === "string",
    );
    return valid.length > 0 ? valid.slice(-14) : null;
  } catch {
    return null;
  }
}

function loadStoredConversationId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage.getItem(CONVERSATION_STORAGE_KEY);
  } catch {
    return null;
  }
}

function buildIntroMessage(
  mode: AIEngagementMode,
  locale: "en" | "fr",
  context: AIChatEntryContext | null,
): Message {
  return {
    id: "intro",
    role: "assistant",
    content: getModeIntro(mode, locale, {
      serviceName: context?.serviceName,
      campaignHeadline: context?.campaignHeadline,
    }),
  };
}

interface AgentResponse {
  message?: string;
  error?: string;
  conversationId?: string;
  recommendation?: AcademyRecommendation | null;
}

export function AIChatPanel({ onClose }: AIChatPanelProps) {
  const pathname = usePathname();
  const requestLocale = pathname?.split("/")[1] === "fr" ? "fr" : "en";
  const isCoursesPage = Boolean(pathname?.includes("/courses"));
  const [entryContext, setEntryContext] = useState<AIChatEntryContext | null>(
    () => readAIChatEntryContext(),
  );
  const [mode, setMode] = useState<AIEngagementMode>(() =>
    normalizeEngagementMode(readAIChatEntryContext()?.mode),
  );
  const [messages, setMessages] = useState<Message[]>(() => {
    const stored = loadStoredMessages();
    if (stored) return stored;
    const context = readAIChatEntryContext();
    return [
      buildIntroMessage(
        normalizeEngagementMode(context?.mode),
        requestLocale,
        context,
      ),
    ];
  });
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showLeadCapture, setShowLeadCapture] = useState(false);
  const [leadCaptured, setLeadCaptured] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(() =>
    loadStoredConversationId(),
  );
  const [recommendedCheckout, setRecommendedCheckout] =
    useState<AcademyRecommendation | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [sessionId] = useState(() => getOrCreateSessionId());
  const [visitorKey] = useState(() => getOrCreateVisitorKey());

  // Engagement surfaces communicate the reason for opening the chat through
  // this event. The intro is only replaced while no visitor message exists.
  useEffect(() => {
    const handler = (event: Event) => {
      const context = (event as CustomEvent<AIChatEntryContext>).detail;
      if (!context || typeof context !== "object") return;
      setEntryContext(context);
      const nextMode = normalizeEngagementMode(context.mode);
      setMode(nextMode);
      if (context.openingMessage) setInput(context.openingMessage.slice(0, 1500));
      setMessages((prev) => {
        if (prev.some((message) => message.role === "user")) return prev;
        return [buildIntroMessage(nextMode, requestLocale, context)];
      });
    };
    window.addEventListener(AI_CHAT_CONTEXT_EVENT, handler);
    return () => window.removeEventListener(AI_CHAT_CONTEXT_EVENT, handler);
  }, [requestLocale]);

  // Session-scoped continuity: reopening the assistant (including on
  // /ai-consultant) restores the same conversation instead of starting over.
  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        MESSAGES_STORAGE_KEY,
        JSON.stringify(messages.slice(-14)),
      );
    } catch {
      // Storage is optional.
    }
  }, [messages]);

  useEffect(() => {
    if (!conversationId) return;
    try {
      window.sessionStorage.setItem(CONVERSATION_STORAGE_KEY, conversationId);
    } catch {
      // Storage is optional.
    }
  }, [conversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading, showLeadCapture, recommendedCheckout]);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading) return;

      const userMsg: Message = {
        id: generateId(),
        role: "user",
        content: trimmed,
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput("");
      setIsLoading(true);

      try {
        const history = messages
          .filter((m) => !m.isError && m.id !== "intro")
          .map((m) => ({ role: m.role, content: m.content }));

        const res = await fetch("/api/ai/techia-agent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: trimmed,
            sessionId: sessionId,
            conversationId,
            history,
            pagePath: pathname,
            pageTitle:
              typeof document !== "undefined" ? document.title : undefined,
            locale: requestLocale,
            mode,
            serviceSlug: entryContext?.serviceSlug,
            visitorKey: visitorKey,
            engagement: entryContext
              ? {
                  campaignId: entryContext.campaignId,
                  entrySource: entryContext.entrySource,
                  triggerType: entryContext.triggerType,
                  sourceUrl: entryContext.pagePath ?? pathname ?? undefined,
                  referrer:
                    typeof document !== "undefined" ? document.referrer : undefined,
                  visitorKey: visitorKey,
                }
              : undefined,
            activeRecommendation: recommendedCheckout
              ? {
                  type: recommendedCheckout.type,
                  slug: recommendedCheckout.slug,
                }
              : null,
            leadCaptured,
          }),
        });

        const data = (await res.json()) as AgentResponse;

        if (data.error) {
          setMessages((prev) => [
            ...prev,
            {
              id: generateId(),
              role: "assistant",
              content: data.error!,
              isError: true,
            },
          ]);
        } else if (data.message) {
          setMessages((prev) => [
            ...prev,
            { id: generateId(), role: "assistant", content: data.message! },
          ]);
          if (data.conversationId && !conversationId) {
            setConversationId(data.conversationId);
          }
          // Greeting modes are intentionally short. Once the visitor replies,
          // continue with full consultant depth instead of capping every turn.
          if (mode === "WELCOME" || mode === "EXIT_INTENT") {
            setMode("CONSULTANT");
          }

          const nextRecommendation = data.recommendation ?? recommendedCheckout;
          if (data.recommendation) {
            setRecommendedCheckout(data.recommendation);
          }

          // The recommendation is now structured by the server against the
          // published catalog. Show the secure details form as soon as the
          // visitor agrees to buy instead of waiting for an arbitrary number
          // of messages.
          const totalMsgs = messages.length + 2;
          const lowerContent = data.message.toLowerCase();
          const lowerUser = trimmed.toLowerCase();
          const contactTriggers = [
            "contact",
            "reach me",
            "email",
            "phone",
            "call me",
            "get in touch",
            "follow up",
            "demo",
            "proposal",
            "quote",
            "details",
          ];
          const contactIntent =
            contactTriggers.some((trigger) => lowerUser.includes(trigger)) ||
            contactTriggers.some((trigger) => lowerContent.includes(trigger));
          const sharedContactDetails =
            /[^\s@]+@[^\s@]+\.[^\s@]+/.test(trimmed) ||
            /\b\d{7,}\b/.test(trimmed.replace(/[\s()+-]/g, ""));

          if (!leadCaptured && !showLeadCapture) {
            if (
              nextRecommendation &&
              (isPurchaseIntent(trimmed) || sharedContactDetails)
            ) {
              setShowLeadCapture(true);
            } else if (totalMsgs >= 4 && contactIntent) {
              setShowLeadCapture(true);
            }
          }
        }
      } catch {
        const errMsg =
          "The AI assistant is temporarily unavailable. Please try again later or contact teChia directly.";
        setMessages((prev) => [
          ...prev,
          {
            id: generateId(),
            role: "assistant",
            content: errMsg,
            isError: true,
          },
        ]);
      } finally {
        setIsLoading(false);
      }
    },
    [
      messages,
      isLoading,
      conversationId,
      leadCaptured,
      showLeadCapture,
      recommendedCheckout,
      pathname,
      requestLocale,
      mode,
      entryContext,
      sessionId,
      visitorKey,
    ],
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      void sendMessage(input);
    },
    [input, sendMessage],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        void sendMessage(input);
      }
    },
    [input, sendMessage],
  );

  const showQuickActions = messages.length <= 1;
  const quickActions =
    isCoursesPage && mode === "CONSULTANT"
      ? COURSE_QUICK_ACTIONS
      : getModeQuickActions(mode, requestLocale);
  const placeholder =
    requestLocale === "fr"
      ? "Posez votre question sur les services teChia…"
      : "Ask me anything about teChia's services…";

  return (
    <div className="flex h-[600px] sm:h-[580px] max-h-[90dvh] flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl border border-border bg-surface shadow-xl">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-border bg-surface px-4 py-3 flex-shrink-0">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-accent/10">
          <Sparkles className="h-4 w-4 text-accent" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="truncate text-[13px] font-semibold text-primary leading-none">
            teChia AI Growth Agent
          </p>
          <p className="text-[11px] text-muted mt-0.5">
            Digital Solutions Consultant
          </p>
        </div>
        <button
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:bg-border hover:text-primary transition-colors"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-1 p-4 scroll-smooth">
        {messages.map((msg) => (
          <AIMessageBubble key={msg.id} message={msg} />
        ))}
        {isLoading && <TypingIndicator />}
        {recommendedCheckout && !showLeadCapture ? (
          <RecommendationCard recommendation={recommendedCheckout} />
        ) : null}
        {showLeadCapture && (
          <LeadCaptureCard
            conversationId={conversationId}
            sessionId={sessionId}
            mode={mode}
            engagement={
              entryContext
                ? {
                    campaignId: entryContext.campaignId,
                    entrySource: entryContext.entrySource,
                    triggerType: entryContext.triggerType,
                    sourceUrl: entryContext.pagePath ?? pathname ?? undefined,
                    referrer:
                      typeof document !== "undefined" ? document.referrer : undefined,
                    visitorKey: visitorKey,
                  }
                : undefined
            }
            recommendedItem={recommendedCheckout}
            locale={requestLocale}
            checkoutUrl={recommendedCheckout?.checkoutPath ?? undefined}
            checkoutLabel={
              recommendedCheckout
                ? `Continue to checkout for ${recommendedCheckout.title}`
                : undefined
            }
            onSuccess={(item) => {
              setLeadCaptured(true);
              if (item) setRecommendedCheckout(item);
            }}
          />
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Actions */}
      {showQuickActions && (
        <AIQuickActions
          actions={quickActions as unknown as string[]}
          onSelect={(action) => void sendMessage(action)}
          disabled={isLoading}
        />
      )}

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-border bg-surface p-3 flex-shrink-0"
      >
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            rows={1}
            maxLength={1500}
            disabled={isLoading}
            className="flex-1 resize-none rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-primary placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-accent/30 focus:border-accent disabled:opacity-50 max-h-32 overflow-y-auto"
            style={{ minHeight: "40px" }}
            onInput={(e) => {
              const t = e.target as HTMLTextAreaElement;
              t.style.height = "auto";
              t.style.height = Math.min(t.scrollHeight, 128) + "px";
            }}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-accent text-white transition-all hover:bg-accent/90 disabled:opacity-40 disabled:cursor-not-allowed"
            aria-label="Send message"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-1.5 text-center text-[10px] text-muted/70">
          AI assistant · Powered by teChia Digital Solutions
        </p>
      </form>
    </div>
  );
}
