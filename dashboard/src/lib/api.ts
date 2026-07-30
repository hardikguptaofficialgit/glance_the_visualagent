export interface TimelineEvent {
  id: string;
  type: string;
  title: string;
  summary: string;
  startedAt: string;
  endedAt?: string;
  confidence: number;
  pageUrl?: string;
  providerName?: string;
  providerModel?: string;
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
    providerName?: string;
    providerModel?: string;
  }>;
}

export const API_BASE = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://127.0.0.1:8000';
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

/**
 * Sends a sample observation so users can verify the pipeline without the extension.
 */
export async function sendSampleObservation(): Promise<string> {
  const obsId = `obs_sample_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  const now = new Date().toISOString();
  const payload = {
    protocolVersion: '1.0.0',
    messageId: `msg_${obsId}`,
    idempotencyKey: `idem_${obsId}`,
    producedAt: now,
    deviceId: 'dashboard_sample',
    sessionId: 'ses_dashboard_sample',
    payload: {
      frames: [
        {
          id: obsId,
          observedAt: now,
          tabId: 1,
          page: {
            url: 'https://github.com/glance-app/demo/pull/1',
            title: 'Add live timeline demo · Pull Request #1 · glance-app/demo',
            origin: 'https://github.com',
          },
          signals: [
            {
              id: `sig_${obsId}`,
              kind: 'navigation',
              occurredAt: now,
              tabId: 1,
              page: {
                url: 'https://github.com/glance-app/demo/pull/1',
                title: 'Add live timeline demo · Pull Request #1 · glance-app/demo',
                origin: 'https://github.com',
              },
              data: { source: 'dashboard_sample' },
            },
          ],
          localHints: { likelyActivity: 'reviewing_pull_request', confidence: 0.6 },
        },
      ],
    },
  };

  const response = await fetch(`${API_BASE}/v1/events/ingest`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`sample_ingest_failed:${response.status}`);
  }
  return obsId;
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
    ...(item.providerName !== undefined ? { providerName: item.providerName } : {}),
    ...(item.providerModel !== undefined ? { providerModel: item.providerModel } : {}),
  }));
}
