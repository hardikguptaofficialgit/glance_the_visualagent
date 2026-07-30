'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchSemanticEvents, type TimelineEvent } from '@/lib/api';

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function EventRow({ event }: { event: TimelineEvent }) {
  return (
    <article className="grid grid-cols-[140px_1fr] gap-6 border-t border-line py-5">
      <time className="font-mono text-xs text-subtle" dateTime={event.startedAt}>
        {formatTime(event.startedAt)}
      </time>
      <div>
        <div className="flex items-baseline gap-3">
          <h2 className="text-base font-medium tracking-tight">{event.title}</h2>
          <span className="font-mono text-xs text-subtle">
            {Math.round(event.confidence * 100)}%
          </span>
        </div>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{event.summary}</p>
        {event.pageUrl ? (
          <p className="mt-3 truncate font-mono text-xs text-subtle">{event.pageUrl}</p>
        ) : null}
      </div>
    </article>
  );
}

export function Timeline() {
  const query = useQuery({
    queryKey: ['events'],
    queryFn: fetchSemanticEvents,
    refetchInterval: 3_000,
  });

  if (query.isLoading) {
    return <p className="text-sm text-muted">Loading timeline…</p>;
  }

  if (query.isError) {
    return (
      <div className="border border-line bg-fill px-4 py-3 text-sm text-muted">
        Cannot reach the API at{' '}
        <span className="font-mono text-ink">http://127.0.0.1:8000</span>. Keep the backend
        running, then refresh.
      </div>
    );
  }

  const events = query.data ?? [];

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Timeline</h1>
      <p className="mt-2 text-sm text-muted">
        Live semantic activity from your browser. Updates every few seconds.
      </p>

      {events.length === 0 ? (
        <ol className="mt-8 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-muted">
          <li>
            Load the extension from{' '}
            <span className="font-mono text-ink">chrome-extension/dist</span> in{' '}
            <span className="font-mono text-ink">chrome://extensions</span>.
          </li>
          <li>Open the popup and turn on <span className="text-ink">Consent to monitor</span>.</li>
          <li>
            Browse real sites (GitHub PRs, Stack Overflow, Docs, etc.), then click{' '}
            <span className="text-ink">Flush queue</span>.
          </li>
          <li>Events appear here after the AI worker classifies them.</li>
        </ol>
      ) : (
        <div className="mt-8">
          {events.map((event) => (
            <EventRow key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
