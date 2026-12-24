/**
 * docs/59. an ops task is done when a command ran and ended.
 *
 * the rule accepts ^runlog:, so the proof is the command and how long it took. a run with no end
 * (killed, timed out) is not a run log, it is an incident.
 */
export type OpsVerdict =
  | { ok: true; source: string; value: number }
  | { ok: false; why: 'no_target' | 'nonzero_exit' | 'timed_out' | 'no_duration' };

export interface OpsRun {
  exitCode: number | null;
  startedAt: number;
  endedAt: number;
  timedOut: boolean;
}

export function opsVerdict(target: string | null | undefined, run: OpsRun | null): OpsVerdict {
  const cmd = (target ?? '').trim();
  if (!cmd) return { ok: false, why: 'no_target' };
  if (!run) return { ok: false, why: 'no_duration' };
  if (run.timedOut) return { ok: false, why: 'timed_out' };
  if (run.exitCode !== 0) return { ok: false, why: 'nonzero_exit' };
  const ms = run.endedAt - run.startedAt;
  if (!(ms > 0)) return { ok: false, why: 'no_duration' };
  // the command is the key, collapsed and clipped: a 300 character script is not a useful source
  const slug = cmd.replace(/\s+/g, ' ').slice(0, 60);
  return { ok: true, source: `runlog:${slug}`, value: ms };
}
