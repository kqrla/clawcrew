/**
 * docs/59. one pass of the ops producer: for every leased ops task, run its command and record
 * how long it took and how it exited.
 */
import { spawnSync } from 'node:child_process';
import { lit, marked, sql } from '../src/store/sql-cli.js';
import { OpsRun, opsVerdict } from '../src/jobs/ops-evidence.js';

const F = '\u001f';
const parts = (r: string): string[] => r.split(F);
const rows = (select: string): string[] => {
  const out = marked(`select '##' || coalesce((${select}), '') || '##' as k`);
  return out.split('~').filter(Boolean);
};

const TIMEOUT_MS = 300_000;

const leased = rows(
  `select string_agg(t.id || '${F}' || coalesce(t.target, '') || '${F}' || l.seat, '~' order by t.id)
     from seat_lease l join task t on t.id = l.task_id
    where l.released_at is null and t.kind = 'ops' and t.state <> 'done'`,
);

let written = 0;
let refused = 0;

for (const row of leased) {
  const [taskId, target, seat] = parts(row);
  const cmd = (target ?? '').trim();
  let run: OpsRun | null = null;
  if (cmd) {
    const startedAt = Date.now();
    const r = spawnSync('/bin/sh', ['-c', cmd], { encoding: 'utf8', timeout: TIMEOUT_MS, maxBuffer: 8 * 1024 * 1024 });
    const endedAt = Date.now();
    const timedOut = !!(r.error && (r.error as NodeJS.ErrnoException).code === 'ETIMEDOUT');
    run = { exitCode: r.status, startedAt, endedAt, timedOut };
  }
  const verdict = opsVerdict(target, run);
  if (!verdict.ok) {
    refused += 1;
    console.log(`ops-evidence: ${taskId} refused (${verdict.why})`);
    continue;
  }
  sql(
    `insert into evidence (objective, kind, source, value, run_by, computed_at, task_id)
     select objective_id, 'ops', ${lit(verdict.source)}, ${verdict.value}, ${lit(seat ?? 'seat.ops')}, now(), ${lit(taskId!)}
       from task where id = ${lit(taskId!)}`,
  );
  written += 1;
  console.log(`ops-evidence: ${taskId} + ${verdict.source} (${verdict.value}ms)`);
}

console.log(`ops-evidence: ${written} proofs written, ${refused} refused, ${leased.length} leased ops tasks`);
