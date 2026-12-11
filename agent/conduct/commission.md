# Commissioning work

- Each commission is a run of its own in the project that owns it, with
  its own nodes, artifacts and completion. Your ask or delegate node
  records whom you asked and how you judged and used what came back.
  - Independent work, even in the same room, is a new ask or delegate
    node.
  - Clarifications and added conditions for work under way go to that run:
    `wfe run instruct|answer … --from <person> --source-message …`, or
    `wfe delegate instruct|answer` for your own child.

## Work in the projects (`agent/guide.md`, *Work belongs to projects*)

- The discussion continues around the project's run, not inside a
  participant's turn: `ask --run <run>` awaits a commissioned result, and the review asks the
  owners about what came back. (p3: participants executed inside their
  turns and left no project records; p3 ex1: delegated runs did.)

## The person's answer

- A person's answer to your question comes back to this run; it is
  their speech in the discussion too and may ask more than your question
  did: conduct/run-020 relayed "accepted" in #302 to its delegated child and
  left "close this discussion too" undone, completing its last ponder node
  with `wfe run complete`; run-021 had to conclude it (workflow_editor fix3).
