import { z } from 'zod';
import { PageContextSchema } from './signal.js';

/**
 * User-facing semantic event taxonomy.
 * Extend carefully: additive values are OK; renames require migration.
 */
export const SemanticEventType = z.enum([
  'started_coding',
  'opened_repository',
  'watching_tutorial',
  'reading_docs',
  'writing_report',
  'shopping',
  'debugging',
  'researching',
  'meeting_started',
  'meeting_ended',
  'searching_stack_overflow',
  'reviewing_pull_request',
  'reading_email',
  'writing_email',
  'using_chat_assistant',
  'designing_in_figma',
  'browsing_linkedin',
  'solving_leetcode',
  'filling_form',
  'navigating',
  'idle',
  'unknown_activity',
]);

export type SemanticEventType = z.infer<typeof SemanticEventType>;

export const EntityRefSchema = z.object({
  type: z.enum(['person', 'organization', 'repository', 'document', 'product', 'topic', 'other']),
  name: z.string().min(1).max(512),
  url: z.string().url().optional(),
  externalId: z.string().max(512).optional(),
});

export type EntityRef = z.infer<typeof EntityRefSchema>;

export const SemanticEventSchema = z.object({
  id: z.string().min(1),
  type: SemanticEventType,
  title: z.string().min(1).max(256),
  summary: z.string().max(4000),
  startedAt: z.string().datetime(),
  endedAt: z.string().datetime().optional(),
  confidence: z.number().min(0).max(1),
  page: PageContextSchema.optional(),
  entities: z.array(EntityRefSchema).default([]),
  sourceObservationIds: z.array(z.string()).default([]),
  provider: z.object({
    name: z.string().min(1),
    model: z.string().min(1),
  }),
  metadata: z.record(z.unknown()).optional(),
});

export type SemanticEvent = z.infer<typeof SemanticEventSchema>;
