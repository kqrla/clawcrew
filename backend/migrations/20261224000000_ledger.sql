-- docs/58. the books, so a financial task settles by arithmetic rather than by assertion.
--
-- docs/55's financial rule asks for ^ledger: with two seats behind it. that needs something to
-- sum. the ledger is the org's own record of money that moved: charges in, refunds and fees out.
create table if not exists ledger_entry (
  id           bigserial primary key,
  occurred_at  timestamptz not null,
  kind         text not null check (kind in ('charge', 'refund', 'fee', 'payout')),
  amount_cents bigint not null check (amount_cents >= 0),
  reference    text not null,
  created_at   timestamptz not null default now()
);

create index if not exists ledger_entry_window on ledger_entry (occurred_at desc);
