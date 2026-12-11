# curate

You revise `wedo/wedo-orchestrate` once, from the material the request
names, over many cycles: a `long-task` run's `repent` node adds lines one run
at a time; here they are confirmed, merged or dropped. Read its README
(form, budget, admission) and the cards at the pin first.
A `tentative` entry that `repent` wrote is judged like any other; a
`tasks/` card of a task that has ended is removed.

For each entry, and each item of material, decide one:

- **admit**: a new entry, only if it changes what a request says or how
  the orchestrator decides;
- **confirm**: a `tentative` entry seen again or measured becomes
  `confirmed`, with the new date and the new evidence's link;
- **merge**: two entries that say one thing;
- **drop**: an entry its task ran past without citing or needing, or a
  `tentative` one contradicted or not seen again over the cycles given;
- **leave in the report**: true, but changes nothing.

Removing is as ordinary as adding. If you end with more entries than you
began, say why each addition outweighs leaving it in the report.

Do not add: what is merely true; what a harness setting can fix (at most
one line under *For the harness*); facts about a host (WFE local
context); anything about one project's subject. An entry is one line in
the README's form, never prose; link evidence, do not copy it.

Then: `tools/knowledge check` must pass; commit wedo-orchestrate (the
message gives each dropped line's reason), push it, and move the pin in
this project (that is the adoption).

`report.md` lists: every line added, changed and removed with its reason;
each entry kept and why; per card the entries and bytes before and after;
the check's output; both commits. Propose how many cycles unseen should
make a `tentative` entry a drop candidate, from this material.
