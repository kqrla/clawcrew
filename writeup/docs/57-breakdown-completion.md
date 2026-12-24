# 57 · a breakdown completes when its children do

`docs/56` made evidence belong to the task that produced it. That stopped a parent completing on its
child's artifact, and left the parent with no way to complete at all: no repo, so the code producer
refuses it with `needs_breakdown`, and nothing else speaks for it. A breakdown is not work; it is a
promise that the work is listed somewhere below it.

So `src/jobs/breakdown.ts` answers one question: are all the children settled?

- no repo and no children -> `not_a_breakdown` (that is the `repo_unknown` case, still refused)
- names a repo -> `not_a_breakdown` (it is leaf work, whatever else is true)
- any child not settled -> `children_open` with open / settled / total
- every child done or cancelled -> `complete`, naming them

`cancelled` counts as settled on purpose. A child that was abandoned must not hold its parent open
forever, which is the same reason a lease expires rather than being held by a dead seat.

Waiting is not failing: `work-once` releases the lease on an open breakdown without spending an
attempt, and pushes `next_action_at` five minutes out, so a parent cannot be requeued to death while
its children are still being worked.

## verified on postgres 15 in the sandbox

```
code-evidence: t.code.parent.1 + git:6b8c74f0a021
code-evidence: t.code.parent.1 + ci:vitest:594
work: t.code.parent.1 complete on code evidence from seat.code
work: t.code.parent waiting on 1 of 1 children
...
work: t.code.parent complete as a breakdown (1 children settled)
```

final state: `t.code.e2e` done on `seat.code` evidence, `t.code.parent.1` done on `seat.code` evidence,
`t.code.parent` done with `evidence_ref = children:1`.

## not done

- the live InsForge database is still returning 503, so migrations 30 and 31 (`task.repo`,
  `task.parent_task`, `evidence.task_id`) are verified on a local Postgres only.
- the GitHub push of this change failed: the stored token is rejected as invalid. The commit is
  local until a fresh token is supplied.
