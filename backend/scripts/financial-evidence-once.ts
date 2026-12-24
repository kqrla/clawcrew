/**
 * docs/58. one pass of the financial producer: for every leased financial task, settle the books
 * and file the two signatures the rule asks for.
 */
import { lit, marked, sql } from '../src/store/sql-cli.js';
import { LedgerEntry, LedgerKind, settle } from '../src/jobs/financial-evidence.js';

const F = '\u001f';
const parts = (r: string): string[] => r.split(F);
const rows = (select: string): string[] => {
  const out = marked(`select '##' || coalesce((${select}), '') || '##' as k`);
  return out.split('~').filter(Boolean);
};

const leased = rows(
  `select string_agg(t.id || '${F}' || t.kind, '~' order by t.id)
     from seat_lease l join task t on t.id = l.task_id
    where l.released_at is null and t.kind = 'financial' and t.state <> 'done'`,
);

const entries: LedgerEntry[] = rows(
  `select string_agg(id::text || '${F}' || kind || '${F}' || amount_cents::text || '${F}' || occurred_at::text, '~' order by id)
     from ledger_entry`,
).map((r) => {
  const [id, kind, amount, at] = parts(r);
  return { id: id!, kind: kind as LedgerKind, amountCents: Number(amount), occurredAt: new Date(at!) };
});

const now = new Date();
let written = 0;
let refused = 0;

for (const row of leased) {
  const [taskId] = parts(row);
  const verdict = settle(entries, now);
  if (!verdict.ok) {
    refused += 1;
    console.log(`financial-evidence: ${taskId} refused (${verdict.why}${verdict.detail ? `: ${verdict.detail}` : ''})`);
    continue;
  }
  for (const p of verdict.proofs) {
    sql(
      `insert into evidence (objective, kind, source, value, run_by, computed_at, task_id)
       select objective_id, ${lit(p.kind)}, ${lit(p.source)}, ${p.value}, ${lit(p.runBy)}, now(), ${lit(taskId!)}
         from task where id = ${lit(taskId!)}`,
    );
    console.log(`financial-evidence: ${taskId} + ${p.source}`);
    written += 1;
  }
}

console.log(`financial-evidence: ${written} proofs written, ${refused} refused, ${leased.length} leased financial tasks`);
