-- docs/59. a doc task points at a URL, an ops task at a command. both are addresses, so one
-- column: target. repo stays what it is, a checkout a code task works in.
alter table task add column if not exists target text;
