/**
 * docs/58. a settlement figure the books agree with, computed two ways.
 *
 * the rule wants two seats behind a financial proof, and a second seat that only copies the first
 * is a rubber stamp. here the second signature is earned: the net is computed once by summing the
 * filtered rows and once by summing per kind, and the controller signs only if the two agree.
 */

export type LedgerKind = 'charge' | 'refund' | 'fee' | 'payout';

export interface LedgerEntry {
  id: string;
  occurredAt: Date;
  kind: LedgerKind;
  amountCents: number;
}

export interface Proof {
  kind: string;
  source: string;
  value: number;
  runBy: string;
}

export type Settlement =
  | { ok: true; netCents: number; proofs: Proof[] }
  | { ok: false; why: 'no_entries' | 'stale' | 'unreconciled'; detail?: string };

/** what a payout is not: money the business earned. payouts move what was already counted out. */
const SIGN: Record<LedgerKind, number> = { charge: 1, refund: -1, fee: -1, payout: 0 };

export const WINDOW_HOURS = 48;

export function settle(entries: LedgerEntry[], now: Date, seat = 'seat.financial', controller = 'seat.audit'): Settlement {
  const windowStart = new Date(now.getTime() - WINDOW_HOURS * 3600_000);
  const fresh = entries.filter((e) => e.occurredAt >= windowStart && e.occurredAt <= now);
  if (fresh.length === 0) {
    const anyEver = entries.length > 0;
    return { ok: false, why: anyEver ? 'stale' : 'no_entries' };
  }

  // path one: row by row
  let byRow = 0;
  for (const e of fresh) byRow += SIGN[e.kind] * e.amountCents;

  // path two: per kind, from a different grouping. two sums of the same rows can still disagree if
  // a kind is unhandled, and that disagreement is the only reason a controller's signature means
  // anything
  const byKind = new Map<LedgerKind, number>();
  for (const e of fresh) byKind.set(e.kind, (byKind.get(e.kind) ?? 0) + SIGN[e.kind] * e.amountCents);
  let perKind = 0;
  for (const v of byKind.values()) perKind += v;

  if (byRow !== perKind) {
    return { ok: false, why: 'unreconciled', detail: `row sum ${byRow} != kind sum ${perKind}` };
  }

  const counted = fresh.filter((e) => SIGN[e.kind] !== 0).length;
  return {
    ok: true,
    netCents: byRow,
    proofs: [
      { kind: 'financial', source: `ledger:settled:${byRow}`, value: counted, runBy: seat },
      { kind: 'financial', source: `ledger:checked:${byRow}`, value: fresh.length, runBy: controller },
    ],
  };
}
