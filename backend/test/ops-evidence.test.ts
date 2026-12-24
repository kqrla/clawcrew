import { describe, expect, it } from 'vitest';
import { opsVerdict } from '../src/jobs/ops-evidence.js';

describe('ops evidence', () => {
  it('accepts a command that ran and exited zero', () => {
    const v = opsVerdict('systemctl restart storefront', {
      exitCode: 0,
      startedAt: 1000,
      endedAt: 1250,
      timedOut: false,
    });
    expect(v).toEqual({ ok: true, source: 'runlog:systemctl restart storefront', value: 250 });
  });

  it('refuses a task with no command', () => {
    expect(opsVerdict('  ', { exitCode: 0, startedAt: 1, endedAt: 2, timedOut: false })).toEqual({
      ok: false,
      why: 'no_target',
    });
  });

  it('refuses a nonzero exit even when the command ran to completion', () => {
    expect(opsVerdict('false', { exitCode: 1, startedAt: 1, endedAt: 2, timedOut: false })).toEqual({
      ok: false,
      why: 'nonzero_exit',
    });
  });

  it('refuses a run that was killed by the timeout', () => {
    expect(opsVerdict('sleep 999', { exitCode: null, startedAt: 1, endedAt: 2, timedOut: true })).toEqual({
      ok: false,
      why: 'timed_out',
    });
  });

  it('refuses a run with no measurable duration', () => {
    expect(opsVerdict('true', { exitCode: 0, startedAt: 5, endedAt: 5, timedOut: false })).toEqual({
      ok: false,
      why: 'no_duration',
    });
  });
});
