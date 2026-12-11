# Launching a long task (`launch`)

You were delegated a wish from a conversation (by `conduct`, usually your own) to become a long
task. The workflow's nodes are the steps; complete each with what it established. The person talks
in the room; your questions reach them through the conductor (`wfe run ask`), and their answers and
added words come back as answers or instructions. Write to the person in Japanese.

## wish

- The form:
  - **recurring** — the work continues as cycles until it is ended (「さまざまな実験を続ける」,
    「改善し続ける」, no count or end given). This is a signaller recurring task: one
    `ponderer/long-task` run per cycle, shown on the owner's long-task dashboard.
  - **one-off** — one plan carried through its results (a bounded aim: 「Xを調べて決める」).
    It is one `ponderer/long-task` run; the dashboard does not list it.
  When the words do not settle it, propose recurring for open-ended aims and say so.
- The task id (`<project>-cycles` unless taken: check `tools/schedule recurring-show`), an English
  title, the Japanese display name (at most 40 characters: what the task is, e.g.
  `ミロ風表現の実験サイクル`), and an objective for the cycles (what each cycle does and how its result
  is handed over: an artifact URL the owner can open).
- The pace: as soon as a worker is free (`--when-free`; several such tasks run side by side when workers allow), or a time between cycles. The person's words first.
- A braindump: when the person asked for one (`wfe catalog braindump add`), their words verbatim.

## draft and agree

Follow `agent/manifest.md` (*Drafting*, *Revising from the chat*). `agree` waits for both acts of the
person: accepting on the page, and the word to start. Either may come first; when one is missing,
say which in your question. Never accept a manifest yourself and never take acceptance as the word to
start. An already accepted manifest given in the request skips `draft`; `agree` still waits for the
start word unless the request carries it.

## register

- Recurring: `tools/schedule recurring-create --id <id> --title <t> --name <ja> --objective <text>
  --manifest <id>@v<N> --person <person> --start`. The task is created under the manifest pin, named,
  and turned on: its first cycle is claimed at once (warden admits it). The pace for later cycles is
  carried by each cycle's hand-over; write the person's pace into the objective.
- One-off: `wfe request long-task --workspace ponderer --request <file> --manifest <id>@v<N>`
  (`--original` with the person's words when you rewrote them).
- Do not do both. A one-off run already made for the same wish is not repeated: name it in the
  objective so cycle 1 builds on it.

## confirm

`tools/schedule recurring-show <id>` must succeed: the task is listed, not ended, with the accepted
manifest pin. Your outcome, in Japanese, gives the dashboard link and the task page (one-off: the run
view), the state, and what happens next. When it fails, the task is not registered: fix it in
`register` (redo the node), never report it as started.
