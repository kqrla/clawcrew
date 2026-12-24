/**
 * docs/59. one pass of the doc producer: for every leased doc task, ask its URL whether the page
 * is there and file the answer.
 */
import { lit, marked, sql } from '../src/store/sql-cli.js';
import { DocProbe, docVerdict } from '../src/jobs/doc-evidence.js';

const F = '\u001f';
const parts = (r: string): string[] => r.split(F);
const rows = (select: string): string[] => {
  const out = marked(`select '##' || coalesce((${select}), '') || '##' as k`);
  return out.split('~').filter(Boolean);
};

const leased = rows(
  `select string_agg(t.id || '${F}' || coalesce(t.target, '') || '${F}' || l.seat, '~' order by t.id)
     from seat_lease l join task t on t.id = l.task_id
    where l.released_at is null and t.kind = 'doc' and t.state <> 'done'`,
);

let written = 0;
let refused = 0;

for (const row of leased) {
  const [taskId, target, seat] = parts(row);
  let probe: DocProbe | null = null;
  const url = (target ?? '').trim();
  if (url && /^https?:\/\//.test(url)) {
    try {
      const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(10_000) });
      const body = await res.arrayBuffer();
      probe = { status: res.status, bytes: body.byteLength };
    } catch (e) {
      probe = { status: null, bytes: 0, error: String((e as Error).message ?? e) };
    }
  }
  const verdict = docVerdict(target, probe);
  if (!verdict.ok) {
    refused += 1;
    console.log(`doc-evidence: ${taskId} refused (${verdict.why})`);
    continue;
  }
  sql(
    `insert into evidence (objective, kind, source, value, run_by, computed_at, task_id)
     select objective_id, 'doc', ${lit(verdict.source)}, ${verdict.value}, ${lit(seat ?? 'seat.doc')}, now(), ${lit(taskId!)}
       from task where id = ${lit(taskId!)}`,
  );
  written += 1;
  console.log(`doc-evidence: ${taskId} + ${verdict.source}`);
}

console.log(`doc-evidence: ${written} proofs written, ${refused} refused, ${leased.length} leased doc tasks`);
