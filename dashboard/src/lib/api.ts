export interface TimelineEvent {
  id: string;
  type: string;
  title: string;
  summary: string;
  startedAt: string;
  endedAt?: string;
  confidence: number;
  pageUrl?: string;
}

interface EventsApiResponse {
  items: Array<{
    id: string;
    type: string;
    title: string;
    summary: string;
    startedAt: string;
    endedAt?: string;
    confidence: number;
    pageUrl?: string;
  }>;
}

const API_BASE = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://127.0.0.1:8000';
const TOKEN_KEY = 'va.accessToken';

/**
 * Ensures a local-dev auth token exists so the timeline can load events.
 */
export async function ensureLocalSession(): Promise<string> {
  const existing =
    typeof window !== 'undefined' ? window.localStorage.getItem(TOKEN_KEY) : null;
  if (existing) {
    return existing;
  }

  const response = await fetch(`${API_BASE}/v1/auth/local-bootstrap`, {
    method: 'POST',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`bootstrap_failed:${response.status}`);
  }
  const body = (await response.json()) as { accessToken: string };
  window.localStorage.setItem(TOKEN_KEY, body.accessToken);
  return body.accessToken;
}

/**
 * Fetches semantic events from the backend for the signed-in user.
 */
export async function fetchSemanticEvents(): Promise<TimelineEvent[]> {
  const token = await ensureLocalSession();

  const response = await fetch(`${API_BASE}/v1/events`, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    cache: 'no-store',
  });

  if (response.status === 401) {
    window.localStorage.removeItem(TOKEN_KEY);
    const refreshed = await ensureLocalSession();
    const retry = await fetch(`${API_BASE}/v1/events`, {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${refreshed}`,
      },
      cache: 'no-store',
    });
    if (!retry.ok) {
      throw new Error(`events_fetch_failed:${retry.status}`);
    }
    return mapEvents((await retry.json()) as EventsApiResponse);
  }

  if (!response.ok) {
    throw new Error(`events_fetch_failed:${response.status}`);
  }

  return mapEvents((await response.json()) as EventsApiResponse);
}

function mapEvents(body: EventsApiResponse): TimelineEvent[] {
  return body.items.map((item) => ({
    id: item.id,
    type: item.type,
    title: item.title,
    summary: item.summary,
    startedAt: item.startedAt,
    ...(item.endedAt !== undefined ? { endedAt: item.endedAt } : {}),
    confidence: item.confidence,
    ...(item.pageUrl !== undefined ? { pageUrl: item.pageUrl } : {}),
  }));
}
