import { describe, expect, it } from 'vitest';
import { LedgerEntry, settle } from '../src/jobs/financial-evidence.js';

const now = new Date('2026-12-24T12:00:00Z');
const hoursAgo = (h: number): Date => new Date(now.getTime() - h * 3600_000);
const e = (id: string, kind: LedgerEntry['kind'], amountCents: number, h: number): LedgerEntry =>
  ({ id, kind, amountCents, occurredAt: hoursAgo(h) });

describe('financial settlement', () => {
  it('refuses with no_entries when the books are empty', () => {
    expect(settle([], now)).toEqual({ ok: false, why: 'no_entries' });
  });

  it('refuses with stale when every entry is outside the window', () => {
    expect(settle([e('1', 'charge', 500, 72)], now)).toEqual({ ok: false, why: 'stale' });
  });

  it('nets charges minus refunds and fees', () => {
    const r = settle([e('1', 'charge', 1000, 1), e('2', 'refund', 200, 2), e('3', 'fee', 50, 3)], now);
    expect(r.ok && r.netCents).toBe(750);
  });

  it('does not count a payout as revenue', () => {
    const r = settle([e('1', 'charge', 1000, 1), e('2', 'payout', 900, 2)], now);
    expect(r.ok && r.netCents).toBe(1000);
  });

  it('signs the figure twice, by two different seats', () => {
    const r = settle([e('1', 'charge', 1000, 1)], now);
    expect(r.ok && r.proofs.map((p) => p.source)).toEqual(['ledger:settled:1000', 'ledger:checked:1000']);
    expect(r.ok && new Set(r.proofs.map((p) => p.runBy)).size).toBe(2);
  });

  it('the two sums agree on the same rows', () => {
    const r = settle([e('1', 'charge', 1000, 1), e('2', 'charge', 250, 2), e('3', 'refund', 100, 3)], now);
    expect(r.ok && r.netCents).toBe(1150);
  });

  it('ignores entries from the future rather than trusting them', () => {
    const r = settle([e('1', 'charge', 500, 1), { id: '2', kind: 'charge', amountCents: 9999, occurredAt: new Date(now.getTime() + 3600_000) }], now);
    expect(r.ok && r.netCents).toBe(500);
  });
});
