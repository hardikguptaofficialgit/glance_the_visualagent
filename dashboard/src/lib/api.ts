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

/**
 * Fetches semantic events from the backend.
 * Returns an empty list when unauthenticated / empty rather than throwing for 401.
 */
export async function fetchSemanticEvents(): Promise<TimelineEvent[]> {
  const baseUrl = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:8000';
  const token =
    typeof window !== 'undefined' ? window.localStorage.getItem('va.accessToken') : null;

  const response = await fetch(`${baseUrl}/v1/events`, {
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    cache: 'no-store',
  });

  if (response.status === 401) {
    return [];
  }
  if (!response.ok) {
    throw new Error(`events_fetch_failed:${response.status}`);
  }

  const body = (await response.json()) as EventsApiResponse;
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
