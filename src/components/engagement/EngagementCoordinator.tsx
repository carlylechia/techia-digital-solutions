"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { SERVICE_KNOWLEDGE } from "@/content/service-knowledge";
import {
  isCheckoutRoute,
  isInternalRoute,
  isSafeNavigationHref,
  resolveCampaignSelection,
  type RuleCampaign,
} from "@/lib/engagement/rules";
import type {
  PublicEngagementCampaign,
  PublicEngagementConfig,
} from "@/lib/engagement/types";
import {
  getDeviceType,
  getOrCreateSessionId,
  getOrCreateVisitorKey,
  getStoredFrequency,
  isReturningVisitor,
  markCampaignDismissed,
  markCampaignShown,
  readCachedEngagementConfig,
  touchSession,
  writeCachedEngagementConfig,
} from "@/lib/engagement/visitor";
import { normalizeEngagementMode } from "@/lib/ai/modes";
import {
  openAIChatWithContext,
  subscribeAIChatState,
  ENGAGEMENT_SETTINGS_EVENT,
} from "@/lib/ai/open-chat";
import { EngagementCard } from "./EngagementCard";
import type { EngagementAnswer } from "./EngagementQuestionFlow";

/** Removes the locale prefix so targeting patterns stay locale-neutral. */
function normalizePath(path: string): string {
  const clean = (path || "/").split(/[?#]/)[0] || "/";
  const stripped = clean.replace(/^\/(en|fr)(?=\/|$)/, "");
  return stripped || "/";
}

function inferServiceFromPath(path: string) {
  const match = (path || "").match(/(?:^|\/)services\/([a-z0-9-]+)/i);
  if (!match) return null;
  return SERVICE_KNOWLEDGE.find((entry) => entry.slug === match[1]) ?? null;
}

function toRuleCampaign(campaign: PublicEngagementCampaign): RuleCampaign {
  return {
    id: campaign.id,
    interactionType: campaign.interactionType,
    triggerType: campaign.triggerType,
    pageIncludePatterns: [],
    pageExcludePatterns: [],
    deviceTargeting: [],
    localeTargeting: [],
    visitorTargeting: "ALL",
    delaySeconds: campaign.delaySeconds,
    scrollThreshold: campaign.scrollThreshold,
    minPagesViewed: campaign.minPagesViewed,
    timeOnPageSeconds: campaign.timeOnPageSeconds,
    frequencyDays: campaign.frequencyDays,
    maxPerSession: campaign.maxPerSession,
    priority: campaign.priority,
    status: "ACTIVE",
  };
}

/**
 * Central coordinator for every engagement surface. It guarantees that at most
 * one intrusive card is visible, suppresses prompts while the AI chat or a form
 * is active, and never calls the AI provider by itself.
 *
 * The inner component is keyed by pathname, so navigation remounts it and all
 * timers, exit-intent state and visible surfaces reset deterministically
 * without setState inside effects.
 */
export function EngagementCoordinator() {
  const pathname = usePathname() || "/";
  if (isInternalRoute(pathname) || isCheckoutRoute(pathname)) return null;
  return <EngagementCoordinatorInner key={pathname} pathname={pathname} />;
}

function EngagementCoordinatorInner({ pathname }: { pathname: string }) {
  const locale: "en" | "fr" = pathname.split("/")[1] === "fr" ? "fr" : "en";
  const device = getDeviceType();
  const cacheKey = `engagement:${locale}:${normalizePath(pathname)}:${device}`;

  const [config, setConfig] = useState<PublicEngagementConfig | null>(() =>
    typeof window === "undefined"
      ? null
      : readCachedEngagementConfig<PublicEngagementConfig>(cacheKey),
  );
  const [intrusive, setIntrusive] = useState<PublicEngagementCampaign | null>(null);
  const [directive, setDirective] = useState<PublicEngagementCampaign | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [formActive, setFormActive] = useState(false);

  const sessionRef = useRef<string>("");
  const visitorRef = useRef<string>("");
  const elapsedRef = useRef(0);
  const scrollRef = useRef(0);
  const pagesRef = useRef(1);
  const exitRef = useRef(false);
  const displayRef = useRef("");
  const shownThisPageRef = useRef<Set<string>>(new Set());

  const sendEvents = useCallback(
    (events: Array<{ campaignId?: string; eventType: string; dedupeKey?: string; metadata?: Record<string, string | number | boolean> }>) => {
      const sessionId = sessionRef.current;
      if (!sessionId) return;
      void fetch("/api/engagement/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          sessionId,
          visitorKey: visitorRef.current || undefined,
          locale,
          device,
          pagePath: pathname,
          events,
        }),
      }).catch(() => {});
    },
    [device, locale, pathname],
  );

  const newDisplayId = useCallback(() => {
    displayRef.current = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    return displayRef.current;
  }, []);

  const closeSurface = useCallback(() => {
    setIntrusive(null);
    setDirective(null);
  }, []);

  const showCampaign = useCallback(
    (campaign: PublicEngagementCampaign) => {
      markCampaignShown(campaign.id);
      shownThisPageRef.current.add(campaign.id);
      newDisplayId();
      if (campaign.interactionType === "ACTIVE_DIRECTIVE") {
        setDirective(campaign);
      } else {
        setIntrusive(campaign);
      }
      sendEvents([
        {
          campaignId: campaign.id,
          eventType: "IMPRESSION",
          dedupeKey: `imp:${campaign.id}:${displayRef.current}`,
        },
      ]);
    },
    [newDisplayId, sendEvents],
  );

  // ─── Visitor + config (one fetch per page, cached per session) ─────────────
  useEffect(() => {
    sessionRef.current = getOrCreateSessionId();
    visitorRef.current = getOrCreateVisitorKey();
    const { pagesViewed } = touchSession(pathname);
    pagesRef.current = pagesViewed;

    if (config) return;

    let cancelled = false;
    const params = new URLSearchParams({
      path: normalizePath(pathname),
      locale,
      device,
      visitorKey: visitorRef.current,
      sessionId: sessionRef.current,
      isReturning: isReturningVisitor() ? "1" : "0",
      pagesViewed: String(pagesViewed),
    });
    fetch(`/api/engagement/campaigns?${params.toString()}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data: PublicEngagementConfig | null) => {
        if (cancelled || !data) return;
        setConfig(data);
        writeCachedEngagementConfig(cacheKey, data);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
    // Mount-only per page: the component is keyed by pathname.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── Timers, scroll and exit intent ─────────────────────────────────────────
  useEffect(() => {
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      elapsedRef.current = Math.floor((Date.now() - startedAt) / 1000);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const percent = max > 0 ? Math.min(100, Math.round((window.scrollY / max) * 100)) : 0;
      scrollRef.current = percent;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onMouseOut = (event: MouseEvent) => {
      if (event.clientY > 0) return;
      if (event.relatedTarget instanceof Element) return;
      exitRef.current = true;
    };
    document.addEventListener("mouseout", onMouseOut);
    return () => document.removeEventListener("mouseout", onMouseOut);
  }, []);

  // ─── Suppression signals ───────────────────────────────────────────────────
  useEffect(
    () =>
      subscribeAIChatState((open) => {
        setChatOpen(open);
        if (open) {
          setIntrusive(null);
          setDirective(null);
        }
      }),
    [],
  );

  // Let the chat widget hide itself when the AI Growth Agent flag is off.
  useEffect(() => {
    if (!config) return;
    window.dispatchEvent(
      new CustomEvent(ENGAGEMENT_SETTINGS_EVENT, { detail: config.settings }),
    );
  }, [config]);

  useEffect(() => {
    const isField = (element: Element | null) =>
      element instanceof HTMLElement &&
      ["INPUT", "TEXTAREA", "SELECT"].includes(element.tagName) &&
      Boolean(element.closest("form"));
    const onFocusIn = (event: FocusEvent) => {
      if (isField(event.target as Element)) setFormActive(true);
    };
    const onFocusOut = (event: FocusEvent) => {
      if (!isField(event.relatedTarget as Element | null)) setFormActive(false);
    };
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  // ─── Deterministic evaluation loop (no AI, no polling of the server) ───────
  useEffect(() => {
    if (!config || intrusive || directive || chatOpen || formActive) {
      return;
    }

    const publicById = new Map(config.campaigns.map((campaign) => [campaign.id, campaign]));
    const rules = config.campaigns.map(toRuleCampaign);

    const evaluate = () => {
      // Another surface (mobile nav drawer, modal) has locked the page.
      if (document.body.getAttribute("data-scroll-locked") === "true") return;
      const mobileExit =
        device === "mobile" && elapsedRef.current >= 45 && scrollRef.current >= 25;
      const selection = resolveCampaignSelection(rules, {
        now: new Date(),
        elapsedSeconds: elapsedRef.current,
        scrollPercent: scrollRef.current,
        pagesViewed: pagesRef.current,
        isReturning: config.visitor.isReturning,
        exitIntent: exitRef.current || mobileExit,
        path: normalizePath(pathname),
        locale,
        device,
        featureEnabled: () => true,
        frequencyState: (campaign) =>
          shownThisPageRef.current.has(campaign.id)
            ? { shownThisSession: 1 }
            : getStoredFrequency(campaign.id),
      });
      const chosen = selection.intrusive ?? selection.directive;
      if (!chosen) return;
      const campaign = publicById.get(chosen.id);
      if (campaign) showCampaign(campaign);
    };

    const timer = window.setInterval(evaluate, 1000);
    return () => window.clearInterval(timer);
  }, [
    config,
    intrusive,
    directive,
    chatOpen,
    formActive,
    device,
    locale,
    pathname,
    showCampaign,
  ]);

  const dismiss = useCallback(
    (campaign: PublicEngagementCampaign | null) => {
      if (!campaign) return;
      markCampaignDismissed(campaign.id);
      sendEvents([
        {
          campaignId: campaign.id,
          eventType: "DISMISSAL",
          dedupeKey: `dismiss:${campaign.id}:${displayRef.current}`,
        },
      ]);
      closeSurface();
    },
    [closeSurface, sendEvents],
  );

  const handleCta = useCallback(
    (campaign: PublicEngagementCampaign) => {
      sendEvents([
        {
          campaignId: campaign.id,
          eventType: "CTA_CLICKED",
          dedupeKey: `cta:${campaign.id}:${displayRef.current}`,
        },
      ]);

      if (campaign.ctaAction === "OPEN_CHAT" || campaign.ctaAction === "OPEN_CONSULTANT") {
        if (!config?.settings.growthAgentEnabled) {
          closeSurface();
          return;
        }
        sendEvents([
          {
            campaignId: campaign.id,
            eventType: "CHAT_OPENED",
            dedupeKey: `chat:${campaign.id}:${displayRef.current}`,
          },
        ]);
        const service = inferServiceFromPath(pathname);
        openAIChatWithContext({
          mode: normalizeEngagementMode(campaign.chatMode ?? "CONSULTANT"),
          entrySource: "ENGAGEMENT_CAMPAIGN",
          campaignId: campaign.id,
          campaignHeadline: campaign.headline,
          triggerType: campaign.triggerType,
          pagePath: pathname,
          pageTitle: typeof document !== "undefined" ? document.title : undefined,
          serviceSlug: service?.slug,
          serviceName: service
            ? locale === "fr"
              ? service.name.fr
              : service.name.en
            : undefined,
        });
        closeSurface();
        return;
      }

      if (campaign.ctaAction === "NAVIGATE" && campaign.ctaHref && isSafeNavigationHref(campaign.ctaHref)) {
        window.location.assign(campaign.ctaHref);
        return;
      }
      // START_QUESTION_FLOW renders the flow directly inside the card.
    },
    [closeSurface, config?.settings.growthAgentEnabled, locale, pathname, sendEvents],
  );

  const handleQuestionComplete = useCallback(
    (answers: EngagementAnswer[], cta?: { label: string; action: string; href?: string } | null) => {
      const campaign = intrusive ?? directive;
      if (!campaign) return;

      void fetch("/api/engagement/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId: campaign.id,
          sessionId: sessionRef.current,
          visitorKey: visitorRef.current || undefined,
          pagePath: pathname,
          locale,
          completed: true,
          answers,
        }),
      }).catch(() => {});

      if (cta?.action === "NAVIGATE" && cta.href && isSafeNavigationHref(cta.href)) {
        window.location.assign(cta.href);
        return;
      }
      if (cta?.action === "NONE") {
        closeSurface();
        return;
      }
      if (!config?.settings.growthAgentEnabled) {
        closeSurface();
        return;
      }

      const summary = answers
        .map((answer) => {
          const value = Array.isArray(answer.answer)
            ? answer.answer.join(", ")
            : answer.answer;
          return `${answer.question ?? answer.stepId}: ${value}`;
        })
        .filter((line) => line.trim())
        .join("\n");

      sendEvents([
        {
          campaignId: campaign.id,
          eventType: "CHAT_OPENED",
          dedupeKey: `chat:${campaign.id}:${displayRef.current}`,
        },
      ]);
      openAIChatWithContext({
        mode: normalizeEngagementMode(campaign.chatMode ?? "LEAD_QUALIFICATION"),
        entrySource: "ENGAGEMENT_QUESTION_FLOW",
        campaignId: campaign.id,
        campaignHeadline: campaign.headline,
        triggerType: campaign.triggerType,
        pagePath: pathname,
        pageTitle: typeof document !== "undefined" ? document.title : undefined,
        openingMessage: summary
          ? `${locale === "fr" ? "Voici ce que j’ai indiqué" : "Here is what I shared"}:\n${summary}`
          : undefined,
      });
      closeSurface();
    },
    [
      closeSurface,
      config?.settings.growthAgentEnabled,
      directive,
      intrusive,
      locale,
      pathname,
      sendEvents,
    ],
  );

  return (
    <>
      {intrusive ? (
        <EngagementCard
          campaign={intrusive}
          locale={locale}
          variant="modal"
          onDismiss={() => dismiss(intrusive)}
          onCta={() => handleCta(intrusive)}
          onQuestionComplete={handleQuestionComplete}
        />
      ) : null}

      {directive && !intrusive ? (
        <div className="pointer-events-none fixed bottom-24 left-3 right-3 z-40 sm:left-4 sm:right-auto sm:w-[350px]">
          <EngagementCard
            campaign={directive}
            locale={locale}
            variant="directive"
            onDismiss={() => dismiss(directive)}
            onCta={() => handleCta(directive)}
          />
        </div>
      ) : null}
    </>
  );
}
