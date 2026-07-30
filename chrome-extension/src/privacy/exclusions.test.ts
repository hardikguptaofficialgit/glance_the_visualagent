import { describe, expect, it } from 'vitest';
import { isHostExcluded } from './exclusions';

describe('isHostExcluded', () => {
  it('matches exact hosts', () => {
    expect(isHostExcluded('mail.google.com', ['mail.google.com'])).toBe(true);
    expect(isHostExcluded('google.com', ['mail.google.com'])).toBe(false);
  });

  it('matches wildcard suffixes', () => {
    expect(isHostExcluded('a.bank.com', ['*.bank.com'])).toBe(true);
    expect(isHostExcluded('bank.com', ['*.bank.com'])).toBe(true);
    expect(isHostExcluded('notbank.com', ['*.bank.com'])).toBe(false);
  });
});
