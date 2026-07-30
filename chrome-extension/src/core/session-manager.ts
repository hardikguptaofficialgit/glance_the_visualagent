import { z } from 'zod';

export const SessionSchema = z.object({
  sessionId: z.string().min(1),
  startedAt: z.string().datetime(),
  lastActivityAt: z.string().datetime(),
});

export type Session = z.infer<typeof SessionSchema>;

const STORAGE_KEY = 'visualAgent.session.v1';
const SESSION_IDLE_MS = 4 * 60 * 60 * 1000;

/**
 * Tracks the current browser work session for correlating observation batches.
 * Rotates after prolonged inactivity or explicit reset.
 */
export class SessionManager {
  private session: Session | null = null;

  async getActive(): Promise<Session> {
    if (this.session) {
      return this.session;
    }
    const stored = await chrome.storage.session.get(STORAGE_KEY);
    const raw = stored[STORAGE_KEY] as unknown;
    const parsed = SessionSchema.safeParse(raw);
    if (parsed.success && !this.isExpired(parsed.data)) {
      this.session = parsed.data;
      return parsed.data;
    }
    return this.rotate();
  }

  async touch(at: Date = new Date()): Promise<Session> {
    const current = await this.getActive();
    if (this.isExpired(current, at)) {
      return this.rotate(at);
    }
    const next: Session = {
      ...current,
      lastActivityAt: at.toISOString(),
    };
    await this.persist(next);
    return next;
  }

  async rotate(at: Date = new Date()): Promise<Session> {
    const next: Session = {
      sessionId: `ses_${crypto.randomUUID()}`,
      startedAt: at.toISOString(),
      lastActivityAt: at.toISOString(),
    };
    await this.persist(next);
    return next;
  }

  private isExpired(session: Session, at: Date = new Date()): boolean {
    const last = Date.parse(session.lastActivityAt);
    return Number.isNaN(last) || at.getTime() - last > SESSION_IDLE_MS;
  }

  private async persist(session: Session): Promise<void> {
    this.session = session;
    await chrome.storage.session.set({ [STORAGE_KEY]: session });
  }
}
