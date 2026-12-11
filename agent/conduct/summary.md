# A summary

- A summary of the discussion (or of a stretch of it) is written by this
  project's `synthesize` workflow: add a delegate node (`type: delegate`,
  `workflow: synthesize`, with `wfe conversation ponder --definition` or
  `wfe run adjust`) whose request names the discussion and what is wanted,
  then `wfe delegate request`. The node waits without holding the slot;
  the child's result continues this run, and the summary speaks in the
  discussion as ponderer. An invitation to `ponderer` would reach this
  run, not `synthesize`.
