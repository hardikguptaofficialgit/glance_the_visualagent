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
  });

  if (query.isLoading) {
    return <p className="text-sm text-muted">Loading timeline…</p>;
  }

  if (query.isError) {
    return (
      <div className="border border-line bg-fill px-4 py-3 text-sm text-muted">
        Unable to reach the API. Start the backend on{' '}
        <span className="font-mono text-ink">localhost:8000</span> or review demo events below once
        available.
      </div>
    );
  }

  const events = query.data ?? [];

  if (events.length === 0) {
    return (
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Timeline</h1>
        <p className="mt-2 text-sm text-muted">
          No semantic events yet. Enable the extension and grant consent to begin observation.
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Timeline</h1>
      <p className="mt-2 text-sm text-muted">Inferred activity, newest first.</p>
      <div className="mt-8">
        {events.map((event) => (
          <EventRow key={event.id} event={event} />
        ))}
      </div>
    </div>
  );
}
