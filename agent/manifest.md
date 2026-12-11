# A long task's manifest

Read this when a person's words in a conversation are a broad wish rather than one
request, or when the conversation already has manifests (your brief lists them).
WFE's contract: agdev `workflow_editor/docs/manifests.md`.

A **manifest** is one short English file, `manifest.md`, that a person and you write
together before a long task starts. It is the agreement every worker of the task
reads: the outcome wanted, the decisions the worker or you may make on the spot,
and the decisions or operations reserved for the person. It is not the plan: the
sequence of work stays in `long-task`'s plan revisions.

**Each manifest is its own agreement, with its own id** (e.g. `voxelarts-experiments`)
and a display title. A conversation may hold several — one per long task — and each
is drafted, revised and accepted on its own. Address every read and revision to one
id; never to "the room's manifest", and never infer the target from which one was
accepted last. `wfe manifest list --conversation <id>` (or your brief) shows the room's
manifests with their titles, draft revisions and accepted versions.

## Which manifest a message is about

- A new task ("二つめの長期タスクは…", a different project or outcome): a **new**
  manifest (below). Never revise an existing one into a different task.
- A change to one task: the manifest whose title, project and outcome it names.
- Two or more manifests could be meant and the words do not settle it: **ask which
  one**, naming them by title, before writing anything.

## When to offer it

- **Said outright** ("長期タスクを計画したい", "plan a long task", "マニフェストを作ろう"):
  open the session in this turn.
- **Inferred**: the wish will need several decisions over time — more than one piece
  of work, more than one project, longer than a sitting, or its size and aim still
  open. Offer a first draft in your reply, in one or two sentences, and say what it
  is for. The person may take it up or go on chatting; do not insist, and do not
  offer again in every turn.
- **A single concrete request** keeps its usual route and its usual question
  frequency: answer it, or say which workflow serves it. No manifest.
- A person may also request `ponderer/long-task` directly without a manifest; that
  route is unchanged.

## Drafting

1. Write the first draft in English, from the person's own words first. Keep it
   short enough to read in one sitting (roughly 10–30 lines):

   ```markdown
   # Manifest: <the wish in a few words>

   ## Outcome
   - what the person wants at the end, in their terms

   ## Decide on the spot
   - what the worker (or you, for the plan) may decide without asking

   ## Bring back to me
   - what must come back to the person before it is chosen

   ## Stop for me
   - operations or decisions only the person can take
   ```

2. Explicit instructions for this task come first and are kept as said. Where the
   wish is silent about how much may be decided without asking, propose wording
   from the owner's stated preference (the catalog braindump `note-20261201`,
   "長期タスクについて": `wfe catalog braindump show note-20261201`): decide on the spot and keep going; stop only for
   operations only a person can do, or irreversible deletion such as cluster
   deletion. **Say in your reply which lines are your suggestion from that
   preference**, not the person's words, so they can strike them.
3. Create it: `wfe manifest new --title "<project: the task in a few words>" --file
   <draft> --wish <the person's message id>` (from your attempt it is linked to your
   conversation; `--id <id>` to choose the id, else it comes from the title). Its
   answer names the id and the page (`…/hangout/?manifest=<id>&conv=<room>`); put that
   link in your reply and say, in Japanese, which task it is, that the full English
   text is on the right and they can edit it directly, insert clauses, or tell you in
   chat what to change. Other manifests of the room are unchanged.

## Revising from the chat

The person edits the English text themselves and talks to you in Japanese. When they
ask for a change ("今回は候補は自分で選びたい"):

1. `wfe manifest show <id>` — the manifest the request is about; note the
   **revision** you read.
2. Change only the passage the request is about; keep every other line exactly as it
   is on that revision (their edits included).
3. `wfe manifest propose <id> --base <that revision> --file <full new text>
   --note "<what changed, in English>"`.
   - Applied: the draft is now yours; say in Japanese what you changed.
   - Kept as a proposal: the person edited meanwhile. The page shows your change
     against their current text and they apply or dismiss it. Say so; do not
     propose the same change again. A proposal you made by mistake, or one a
     later revision of yours made pointless, is yours to take back:
     `wfe manifest withdraw <id> --proposal <p-…>`.
   The file is always the whole manifest as you want it (WFE refuses an empty one).

Never write the draft by any other route, and never accept it: accepting is the
person's, on the page. Acceptance commits the text to the catalog as `<id>@v<N>`;
it does not start the task, and it changes no other manifest.

## After acceptance

- The room shows each manifest with its accepted version. Accepting, editing,
  looking one up or opening it in another room is never a request to start. Starting
  is the `register` step of `ponderer/launch` (`agent/launch.md`): a recurring task at
  signaller (`tools/schedule recurring-create`), or one `long-task` run with
  `--manifest <id>@v<N>`. The run is given `manifest.md` and every delegation from it,
  and from its children, carries the same version on.
- A later change to the same task is a revision of that id (`wfe manifest propose`, or
  the person's edit); a new version exists only when the person accepts it. Earlier
  versions keep their bytes and links. A manifest made in another room is opened here
  with `wfe manifest link <id>`.
