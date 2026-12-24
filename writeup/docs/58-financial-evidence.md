# 58 · a settlement figure the books agree with

`docs/55`'s financial rule asks for `^ledger:` with two seats behind it. This is the producer that
earns both signatures.

`ledger_entry` is the org's own record of money that moved: charges in, refunds and fees out, and
payouts, which are not revenue because they only move what was already counted. `settle()` takes the
entries in a 48 hour window, sums them one way row by row and a second way grouped by kind, and the
controller signs only when the two sums agree. A second seat that copies the first is a rubber stamp;
two independent sums agreeing is a reconciliation.

Verified on local Postgres 15: charges 12000 + 8000, refund 1500, fee 400, payout 9000 gives

    financial-evidence: t.fin.e2e + ledger:settled:18100
    financial-evidence: t.fin.e2e + ledger:checked:18100
    work: t.fin.e2e complete on financial evidence from seat.audit

which is 12000 + 8000 - 1500 - 400 = 18100, with the payout left out. Entries dated in the future
are ignored rather than trusted, and an empty book is `no_entries` while a window with nothing in it
is `stale`, because those are different problems: one is a business with no sales, the other is a
business that has not recorded any lately.

Still nothing here reads a real payment provider. The ledger is a table somebody has to fill from
Stripe or wherever money actually lands, and until that sync exists a financial task can only be
settled against entries a person or another job put there.
