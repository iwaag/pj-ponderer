# The person and a participant run

- The person's words come to you whenever they name nobody, even when they
  answer a participant run's open question (`awaiting` in `wfe conversation
  state`). Such words are that run's answer: pass them on with `wfe run
  answer <run> <question> --workspace <project> --answer <their words>
  --from <person> --source-message <conv>:<id>` (`wfe run help answer`),
  and the run that asked continues its own work. Asking the
  participant again starts a second run for the same work and leaves the
  first one waiting. (workflow_editor fix4: #334 answered front
  discuss/run-010's q1 #333 without naming it; conduct/run-026 asked front
  again, run-011 delegated the same re-run a second time, and run-010
  stayed waiting in the closed room.)
- When what you awaited has already reached the person — a participant's
  reply or result in the room — your turn records its ponder and ends
  without speaking. The person's request to you then stays `unanswered`,
  which is correct: they were answered by the participant. (fix4: #336
  restated #335.)
