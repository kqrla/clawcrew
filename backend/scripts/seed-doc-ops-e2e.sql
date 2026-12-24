-- docs/59 acceptance fixture: a doc page that resolves, a doc page that does not, and an ops
-- command that runs. the live URL is served locally by the verification step.
insert into tier (id, parent, label, ceiling) values ('t.e2e', null, 'e2e tier', '{"tools": [], "spend_usd_per_day": 5}'::jsonb)
on conflict (id) do nothing;

insert into seat (id, title, home_tier, grants) values
  ('seat.doc', 'docs seat', 't.e2e', '{}'::jsonb),
  ('seat.ops', 'ops seat', 't.e2e', '{}'::jsonb)
on conflict (id) do nothing;

insert into task (id, objective_id, objective_version, owner_tier, kind, state, brief, claim_deadline_at, next_action_at, target) values
  ('t.doc.e2e', 'obj.trinketeer.meeniable.code.repo', 1, 't.e2e', 'doc', 'ready', 'publish the pricing page', now() + interval '1 day', now(), 'http://127.0.0.1:8123/'),
  ('t.doc.dead', 'obj.trinketeer.meeniable.code.repo', 1, 't.e2e', 'doc', 'ready', 'publish the changelog page', now() + interval '1 day', now(), 'http://127.0.0.1:9/'),
  ('t.ops.e2e', 'obj.trinketeer.meeniable.code.repo', 1, 't.e2e', 'ops', 'ready', 'restart the storefront', now() + interval '1 day', now(), 'echo restart ok')
on conflict (id) do nothing;

delete from seat_lease where task_id in ('t.doc.e2e', 't.doc.dead', 't.ops.e2e') and released_at is null;

insert into seat_lease (task_id, seat, kind, expires_at) values
  ('t.doc.e2e', 'seat.doc', 'doc', now() + interval '15 minutes'),
  ('t.doc.dead', 'seat.doc', 'doc', now() + interval '15 minutes'),
  ('t.ops.e2e', 'seat.ops', 'ops', now() + interval '15 minutes');
