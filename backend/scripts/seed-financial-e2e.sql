-- docs/58 acceptance fixture: a financial task and a small set of books.
insert into tier (id, parent, label, ceiling) values ('t.e2e', null, 'e2e tier', '{"tools": [], "spend_usd_per_day": 5}'::jsonb)
on conflict (id) do nothing;
insert into seat (id, title, home_tier, grants) values ('seat.financial', 'financial seat', 't.e2e', '{}'::jsonb), ('seat.audit', 'controller', 't.e2e', '{}'::jsonb)
on conflict (id) do nothing;
insert into objective (id, version, owner_tier, statement, metric, source, baseline, target, deadline, status)
values ('obj.trinketeer.meeniable.financials.rails', 1, 't.e2e', 'money settles', 'net_cents', 'sql:select coalesce(sum(amount_cents), 0) from ledger_entry', 0, 100000, now() + interval '30 days', 'active')
on conflict (id, version) do nothing;
delete from ledger_entry;
insert into ledger_entry (occurred_at, kind, amount_cents, reference) values
  (now() - interval '2 hours', 'charge', 12000, 'ord_1'),
  (now() - interval '5 hours', 'charge', 8000, 'ord_2'),
  (now() - interval '1 day',  'refund',  1500, 'ord_1'),
  (now() - interval '3 hours', 'fee',     400, 'stripe'),
  (now() - interval '4 hours', 'payout', 9000, 'po_1');
insert into task (id, objective_id, objective_version, owner_tier, kind, state, brief, claim_deadline_at, next_action_at)
values ('t.fin.e2e', 'obj.trinketeer.meeniable.financials.rails', 1, 't.e2e', 'financial', 'ready', 'settle the month', now() + interval '1 day', now())
on conflict (id) do nothing;
update task set state = 'ready', attempts = 0 where id = 't.fin.e2e';
update seat_lease set released_at = now() where task_id = 't.fin.e2e' and released_at is null;
insert into seat_lease (task_id, seat, kind, expires_at) values ('t.fin.e2e', 'seat.financial', 'financial', now() + interval '15 minutes');
