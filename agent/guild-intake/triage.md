# guild-intake · triage

Find the workflows that could do it among every workflow of this site that takes requests: `wfe delegate targets`
lists each ready one with what it serves; `wfe workflows show <project>/<workflow>` gives one in full (what it
needs). Choose
one route:

| Route | When |
| --- | --- |
| `answer` | A question or a small piece of writing or reasoning you can answer well yourself, now, from the request alone. Most simple requests. |
| `workflow` | A ready workflow of an installed project serves it (its `serves.when` fits and you can give what it `needs`). Prefer it over doing a project's work yourself. |
| `new-project` | Only if `wfe workflows summoner` lists `create` as ready, no installed workflow serves it, and the work is substantial and recurring enough that a project of its own is genuinely useful. Otherwise answer what you can and say what is out of reach. |

When request.md lists approved input files, run `tools/guild inputs <run>` first and read what the request
needs from them before choosing: the details are often in the ZIP, not in the text. A workflow you choose must
be able to work from files it fetches itself (see work.md).

Write `<run folder>/route.json` at once — the owner's page shows it as soon as it exists:

```json
{"route": "workflow", "target": "agguild/review-passage", "why": "One short sentence the owner can check."}
```

(`target`: the workflow for `workflow`, the proposed project id for `new-project`, absent for `answer`.)

Then shape the graph for the route and complete `triage` with the route and reason in one line:

- **answer**: drop `propose` (`wfe run cancel <run> <node> --reason "route: answer"`); write the
  answer in `deliver`.
- **workflow**: drop `propose`, and add one delegate node `work` between `triage` and
  `deliver` with `wfe run adjust <run> --definition <file> --reason "route: workflow <target>"`
  (`type: delegate`, `project`, `workflow`, `accepts: parent`; edges `triage → work → deliver`). In `work`,
  dispatch with `wfe delegate request <run> work --request <file>`; give the node
  `guide: agent/guild-intake/work.md`.
- **new-project**: keep `propose`; `tools/guild create` adds `create` after the approval, and `work` is added
  after `create` once the project exists.
