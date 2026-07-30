'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  API_BASE,
  fetchSemanticEvents,
  sendSampleObservation,
  type TimelineEvent,
} from '@/lib/api';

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
        <div className="flex flex-wrap items-baseline gap-3">
          <h2 className="text-base font-medium tracking-tight">{event.title}</h2>
          <span className="font-mono text-xs text-subtle">
            {Math.round(event.confidence * 100)}%
          </span>
          {event.providerName ? (
            <span className="font-mono text-xs text-subtle">{event.providerName}</span>
          ) : null}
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
  const queryClient = useQueryClient();
  const [sampleNote, setSampleNote] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ['events'],
    queryFn: fetchSemanticEvents,
    refetchInterval: 3_000,
  });

  const sample = useMutation({
    mutationFn: sendSampleObservation,
    onSuccess: () => {
      setSampleNote('Sample sent. Timeline will refresh in a few seconds…');
      void (async () => {
        for (let i = 0; i < 8; i += 1) {
          await new Promise((resolve) => {
            window.setTimeout(resolve, 1000);
          });
          await queryClient.invalidateQueries({ queryKey: ['events'] });
        }
        setSampleNote(null);
      })();
    },
    onError: (error: Error) => {
      setSampleNote(`Sample failed: ${error.message}`);
    },
  });

  if (query.isLoading) {
    return <p className="text-sm text-muted">Loading timeline…</p>;
  }

  if (query.isError) {
    return (
      <div className="border border-line bg-fill px-4 py-3 text-sm text-muted">
        Cannot reach the API at <span className="font-mono text-ink">{API_BASE}</span>. Keep
        the backend running on port 8000, open this page as{' '}
        <span className="font-mono text-ink">http://localhost:3001</span>, then refresh.
      </div>
    );
  }

  const events = query.data ?? [];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Timeline</h1>
          <p className="mt-2 text-sm text-muted">
            Live semantic activity from your browser. Updates every few seconds.
          </p>
        </div>
        <button
          type="button"
          className="border border-line bg-fill px-3 py-2 text-sm text-ink hover:border-muted"
          disabled={sample.isPending}
          onClick={() => sample.mutate()}
        >
          {sample.isPending ? 'Sending…' : 'Test now'}
        </button>
      </div>

      {sampleNote ? <p className="mt-4 text-sm text-muted">{sampleNote}</p> : null}

      {events.length === 0 ? (
        <ol className="mt-8 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-muted">
          <li>
            Click <span className="text-ink">Test now</span> above to verify API → Groq →
            timeline.
          </li>
          <li>
            Load the extension from{' '}
            <span className="font-mono text-ink">chrome-extension/dist</span> in{' '}
            <span className="font-mono text-ink">chrome://extensions</span>, then reload it.
          </li>
          <li>
            Open the Glance popup and turn on <span className="text-ink">Consent to monitor</span>.
          </li>
          <li>
            Browse a normal https site (GitHub, Docs, Stack Overflow). Events appear here after
            a few seconds.
          </li>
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
