/**
 * docs/57. a breakdown is finished when its children are, not when evidence exists under its
 * objective.
 *
 * docs/56 made evidence belong to the task that produced it, which stopped a parent completing on a
 * child's artifact. it left the parent with no way to complete at all: no repo, so the code
 * producer refuses it, and nothing else speaks for it. this is the rule that does.
 */

export interface ChildState {
  id: string;
  state: string;
}

export type BreakdownVerdict =
  | { action: 'complete'; children: string[] }
  | { action: 'children_open'; open: number; settled: number; total: number }
  | { action: 'not_a_breakdown' };

/** done and cancelled both settle a child: a cancelled child must not hold its parent open forever */
const SETTLED = new Set(['done', 'cancelled']);

export function breakdownVerdict(
  parent: { id: string; repo: string | null },
  children: ChildState[],
): BreakdownVerdict {
  // a task that names a repo is leaf work, whatever else is true of it
  if (parent.repo) return { action: 'not_a_breakdown' };
  if (children.length === 0) return { action: 'not_a_breakdown' };
  const settled = children.filter((c) => SETTLED.has(c.state));
  if (settled.length === children.length) {
    return { action: 'complete', children: children.map((c) => c.id) };
  }
  return {
    action: 'children_open',
    open: children.length - settled.length,
    settled: settled.length,
    total: children.length,
  };
}
