// In-flight GET dedup + very short TTL cache for safe, shared list endpoints.
//
// Purpose: Navbar, page components and monitors often request the same data
// (leagues list, notifications) at the same moment. Identical concurrent GETs
// share one network request; allowlisted list endpoints may also reuse a
// response for a few seconds. Anything else (stats, XP, profile, auth) is
// dedup-only while in flight and is never served from the TTL cache, so data
// after a submit is always fresh.
//
// Calls go through window.fetch at call time, so FetchAuthMonitor's patched
// fetch (Authorization attach) still applies exactly as before.

type CachedResponse = {
  status: number;
  statusText: string;
  headers: [string, string][];
  body: string;
  ts: number;
};

const TTL_MS = 8000;

// Only these GET paths may be reused briefly. Everything else: dedup only.
const TTL_PATH_PATTERNS: RegExp[] = [
  /\/leagues(\?|$)/,
  /\/notifications\?/,
];

const inFlight = new Map<string, Promise<CachedResponse>>();
const ttlCache = new Map<string, CachedResponse>();

let listenersBound = false;
function bindInvalidationListeners() {
  if (listenersBound || typeof window === 'undefined') return;
  listenersBound = true;
  const clear = () => ttlCache.clear();
  // Any mutation / realtime event drops the short-lived cache immediately.
  [
    'match-created',
    'match-updated',
    'match-deleted',
    'match-stats-updated',
    'vote-updated',
    'votes-updated',
    'vote-submitted',
    'league-created',
    'league-updated',
    'league-deleted',
    'notification-created',
    'refresh-notifications',
    'data-mutated',
    'xp-updated',
    'cache-cleared',
  ].forEach((name) => window.addEventListener(name, clear));
}

export function invalidateDedupCache() {
  ttlCache.clear();
}

function headerValue(init: RequestInit | undefined, name: string): string {
  const h = init?.headers;
  if (!h) return '';
  if (h instanceof Headers) return h.get(name) || '';
  if (Array.isArray(h)) {
    const found = h.find(([k]) => k.toLowerCase() === name.toLowerCase());
    return found ? found[1] : '';
  }
  const rec = h as Record<string, string>;
  return rec[name] || rec[name.toLowerCase()] || '';
}

function toResponse(cached: CachedResponse): Response {
  const nullBody = cached.status === 204 || cached.status === 304;
  return new Response(nullBody ? null : cached.body, {
    status: cached.status,
    statusText: cached.statusText,
    headers: cached.headers,
  });
}

export async function dedupFetch(
  input: string,
  init?: RequestInit
): Promise<Response> {
  const method = (init?.method || 'GET').toUpperCase();
  if (method !== 'GET' || typeof window === 'undefined') {
    return fetch(input, init);
  }
  bindInvalidationListeners();

  const key = `${input}::${headerValue(init, 'Authorization')}`;
  const ttlAllowed = TTL_PATH_PATTERNS.some((re) => re.test(input));

  if (ttlAllowed) {
    const hit = ttlCache.get(key);
    if (hit && Date.now() - hit.ts < TTL_MS) {
      return toResponse(hit);
    }
  }

  const existing = inFlight.get(key);
  if (existing) {
    return toResponse(await existing);
  }

  const promise = (async (): Promise<CachedResponse> => {
    const res = await fetch(input, init);
    const body = await res.text();
    const cached: CachedResponse = {
      status: res.status,
      statusText: res.statusText,
      headers: Array.from(res.headers.entries()),
      body,
      ts: Date.now(),
    };
    if (ttlAllowed && res.ok) {
      ttlCache.set(key, cached);
    }
    return cached;
  })();

  inFlight.set(key, promise);
  try {
    return toResponse(await promise);
  } finally {
    inFlight.delete(key);
  }
}
