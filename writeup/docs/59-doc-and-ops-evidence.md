# 59 · a page that answers, a command that ended

Two more kinds can now earn their evidence, and both are cheap because both are questions with an
address. `task.target` holds it: a URL for `doc`, a command for `ops`. `repo` stays what it was, a
checkout a code task works in.

```
doc-evidence: t.doc.e2e + publish:http://127.0.0.1:8123/
doc-evidence: t.doc.dead refused (unreachable)
ops-evidence: t.ops.e2e + runlog:echo restart ok (4ms)
work: t.doc.e2e complete on doc evidence from seat.doc
work: t.ops.e2e complete on ops evidence from seat.ops
```

**doc** fetches the target, follows redirects, and accepts a 2xx with at least 64 bytes. The byte
floor is the point of the rule: a 200 with an empty body is a placeholder, not a page, and a
checker that only reads the status code would sign off on a blank page. `file:` and other schemes
are refused before a request is made, because a doc task must not be able to read the filesystem
by way of its URL.

**ops** runs the target through `/bin/sh -c` with a five minute cap and records the wall time as
the value. A nonzero exit is refused even though the command did run, a timeout is refused as
`timed_out`, and a zero length duration is refused too: "it finished" with no time between start
and end means nobody measured it. The source is the command collapsed and clipped to 60 chars, so
the proof names the command without a script becoming the key.

The dead URL case is the one that matters most in practice: a doc task pointed at a page that is
not there stays open and says `unreachable` on every pass, which is what an ops seat wants to see
on the board rather than a green tick from a 404 that was never checked.

What's still missing from the ten kinds: `design`, `research`, `media`, `security` and
`accounting` have no producer. `security` and `accounting` both want a second seat, and `design`,
`research` and `media` need somewhere for the artifact to live, which is a surface question rather
than a script.
