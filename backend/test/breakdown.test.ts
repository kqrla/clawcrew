import { describe, expect, it } from 'vitest';
import { breakdownVerdict } from '../src/jobs/breakdown.js';

const parent = { id: 't.code.parent', repo: null };
const child = (id: string, state: string) => ({ id, state });

describe('breakdown completion', () => {
  it('is not a breakdown when the task names a repo', () => {
    expect(breakdownVerdict({ ...parent, repo: '/srv/app' }, [child('a', 'done')])).toEqual({ action: 'not_a_breakdown' });
  });

  it('is not a breakdown when it has no children, so repo_unknown keeps its meaning', () => {
    expect(breakdownVerdict(parent, [])).toEqual({ action: 'not_a_breakdown' });
  });

  it('stays open while any child is unfinished', () => {
    const v = breakdownVerdict(parent, [child('a', 'done'), child('b', 'ready'), child('c', 'leased')]);
    expect(v).toEqual({ action: 'children_open', open: 2, settled: 1, total: 3 });
  });

  it('completes when every child is done and names them', () => {
    const v = breakdownVerdict(parent, [child('a', 'done'), child('b', 'done')]);
    expect(v).toEqual({ action: 'complete', children: ['a', 'b'] });
  });

  it('counts a cancelled child as settled so one abandonment does not hold the parent open forever', () => {
    const v = breakdownVerdict(parent, [child('a', 'done'), child('b', 'cancelled')]);
    expect(v).toEqual({ action: 'complete', children: ['a', 'b'] });
  });
});
