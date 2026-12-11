# guild-intake · propose and create (the owner's second approval)

1. Write `<run folder>/proposal.json`:
   `{"project": "<id>", "name": "<name>", "purpose": "<the project's intent in one or two sentences>", "goals": ["…"], "work": "<the first work: this request>", "why": "<why no installed project fits>"}`.
2. `tools/guild ask <run> propose --to <person>` asks the owner with the proposal's id (`PROPOSAL P-…:`). The
   owner approves or declines on the site's guild page. `propose` waits; end your attempt.
3. On the answer (take it up first): `tools/guild check <run>`. **Declined**: complete `propose` with the
   decline and deliver the explanation (what was proposed, that the owner declined, what you can offer
   instead). **Approved**: with `propose` still running, `tools/guild create <run>` checks the approval again,
   adds the `create` node (summoner/create) after `propose`, completes `propose` and dispatches summoner. Never
   add or dispatch a creation node yourself, never change proposal.json after asking (its id is its content),
   and never answer the proposal question.
4. When summoner's result says the project exists (its `outcome.md`: id, workspace, how to ask it for work),
   dispose it, then add `work` (a delegate node with `guide: agent/guild-intake/work.md` to the new project's workflow that takes the work, usually
   `<project>/freework`; `wfe workflows <project>`) between `create` and `deliver`, and dispatch the original
   request there. A created repository alone does not finish the request: the new project's actual result does.
