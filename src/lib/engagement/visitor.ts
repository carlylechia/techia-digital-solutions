/**
 * Browser-side visitor identity, session bookkeeping and frequency storage.
 * Everything is anonymous, stored locally (localStorage/sessionStorage) and
 * never contains personal data. Server-side frequency checks remain the
 * authority; this storage keeps popups from reappearing while navigating.
 */

const VISITOR_KEY = "techia_visitor_key";
const VISITOR_FIRST_SEEN = "techia_visitor_first_seen";
const SESSION_ID_KEY = "techia_ai_session";
const SESSION_STARTED = "techia_engagement_session_started";
const SESSION_PATHS = "techia_engagement_paths";
const FREQUENCY_KEY = "techia_engagement_frequency";
const CONFIG_CACHE_KEY = "techia_engagement_config_cache";

function safeStorage(kind: "local" | "session"): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export function generateClientId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 32);
  }
  return (
    Math.random().toString(36).slice(2) +
    Math.random().toString(36).slice(2)
  ).slice(0, 32);
}

export function getOrCreateSessionId(): string {
  const storage = safeStorage("session");
  if (!storage) return generateClientId();
  const existing = storage.getItem(SESSION_ID_KEY);
  if (existing) return existing;
  const id = generateClientId();
  storage.setItem(SESSION_ID_KEY, id);
  return id;
}

export function getOrCreateVisitorKey(): string {
  const storage = safeStorage("local");
  if (!storage) return generateClientId();
  const existing = storage.getItem(VISITOR_KEY);
  if (existing) return existing;
  const id = generateClientId();
  storage.setItem(VISITOR_KEY, id);
  storage.setItem(VISITOR_FIRST_SEEN, String(Date.now()));
  return id;
}

export function isReturningVisitor(now = Date.now()): boolean {
  const storage = safeStorage("local");
  if (!storage) return false;
  const firstSeen = Number(storage.getItem(VISITOR_FIRST_SEEN) || 0);
  if (!firstSeen) return false;
  // More than 30 minutes since first visit counts as a return visit.
  return now - firstSeen > 30 * 60 * 1000;
}

export function touchSession(path: string): { pagesViewed: number; startedAt: number } {
  const storage = safeStorage("session");
  const now = Date.now();
  if (!storage) return { pagesViewed: 1, startedAt: now };

  let startedAt = Number(storage.getItem(SESSION_STARTED) || 0);
  if (!startedAt) {
    startedAt = now;
    storage.setItem(SESSION_STARTED, String(startedAt));
  }

  let paths: string[] = [];
  try {
    const parsed = JSON.parse(storage.getItem(SESSION_PATHS) || "[]");
    if (Array.isArray(parsed)) {
      paths = parsed.filter((item): item is string => typeof item === "string");
    }
  } catch {
    paths = [];
  }

  const clean = path.split(/[?#]/)[0] || "/";
  const last = paths[paths.length - 1];
  if (last !== clean) {
    paths.push(clean);
    if (paths.length > 50) paths = paths.slice(-50);
    storage.setItem(SESSION_PATHS, JSON.stringify(paths));
  }

  return { pagesViewed: paths.length, startedAt };
}

export function getSessionMeta(): { pagesViewed: number; startedAt: number } {
  const storage = safeStorage("session");
  if (!storage) return { pagesViewed: 1, startedAt: Date.now() };
  let pagesViewed = 1;
  try {
    const parsed = JSON.parse(storage.getItem(SESSION_PATHS) || "[]");
    if (Array.isArray(parsed) && parsed.length > 0) pagesViewed = parsed.length;
  } catch {
    pagesViewed = 1;
  }
  return {
    pagesViewed,
    startedAt: Number(storage.getItem(SESSION_STARTED) || Date.now()),
  };
}

export type StoredFrequency = {
  lastShownAt?: number;
  shownThisSession: number;
  dismissedAt?: number;
  sessionId?: string;
};

type FrequencyMap = Record<string, StoredFrequency>;

function readFrequencyMap(): FrequencyMap {
  const storage = safeStorage("local");
  if (!storage) return {};
  try {
    const parsed = JSON.parse(storage.getItem(FREQUENCY_KEY) || "{}");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as FrequencyMap;
  } catch {
    return {};
  }
}

function writeFrequencyMap(map: FrequencyMap) {
  const storage = safeStorage("local");
  if (!storage) return;
  const cutoff = Date.now() - 180 * 24 * 60 * 60 * 1000;
  const pruned = Object.fromEntries(
    Object.entries(map).filter(
      ([, value]) => (value.lastShownAt ?? 0) >= cutoff || value.shownThisSession > 0,
    ),
  );
  try {
    storage.setItem(FREQUENCY_KEY, JSON.stringify(pruned));
  } catch {
    // Storage full/quota: frequency still enforced by the server.
  }
}

export function getStoredFrequency(campaignId: string): StoredFrequency {
  const map = readFrequencyMap();
  const current = map[campaignId];
  if (!current) return { shownThisSession: 0 };
  const sessionId = getOrCreateSessionId();
  if (current.sessionId && current.sessionId !== sessionId) {
    return {
      lastShownAt: current.lastShownAt,
      dismissedAt: current.dismissedAt,
      shownThisSession: 0,
      sessionId,
    };
  }
  return current;
}

export function markCampaignShown(campaignId: string, at = Date.now()) {
  const map = readFrequencyMap();
  const sessionId = getOrCreateSessionId();
  const current = map[campaignId] ?? { shownThisSession: 0 };
  const shownThisSession =
    current.sessionId === sessionId ? current.shownThisSession + 1 : 1;
  map[campaignId] = {
    ...current,
    lastShownAt: at,
    shownThisSession,
    sessionId,
  };
  writeFrequencyMap(map);
}

export function markCampaignDismissed(campaignId: string, at = Date.now()) {
  const map = readFrequencyMap();
  const current = map[campaignId] ?? { shownThisSession: 0 };
  map[campaignId] = {
    ...current,
    dismissedAt: at,
    lastShownAt: current.lastShownAt ?? at,
  };
  writeFrequencyMap(map);
}

export function getDeviceType(): "mobile" | "tablet" | "desktop" {
  if (typeof window === "undefined") return "desktop";
  const width = window.innerWidth;
  if (width < 768) return "mobile";
  if (width < 1100) return "tablet";
  return "desktop";
}

// ─── Short-lived public config cache ────────────────────────────────────────

type ConfigCacheEntry = { key: string; expiresAt: number; value: unknown };

export function readCachedEngagementConfig<T>(key: string): T | null {
  const storage = safeStorage("session");
  if (!storage) return null;
  try {
    const parsed = JSON.parse(
      storage.getItem(CONFIG_CACHE_KEY) || "null",
    ) as ConfigCacheEntry | null;
    if (!parsed || parsed.key !== key || parsed.expiresAt < Date.now()) return null;
    return parsed.value as T;
  } catch {
    return null;
  }
}

export function writeCachedEngagementConfig<T>(key: string, value: T, ttlMs = 5 * 60 * 1000) {
  const storage = safeStorage("session");
  if (!storage) return;
  try {
    storage.setItem(
      CONFIG_CACHE_KEY,
      JSON.stringify({ key, expiresAt: Date.now() + ttlMs, value }),
    );
  } catch {
    // Caching is optional.
  }
}
