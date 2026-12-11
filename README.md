# ponderer

ponderer is a project for installations of agdev (an agent-development system; WFE is its workflow
engine). It **receives a person's wishes** (in a conversation or as a request), works out what is
wanted, carries a long one as a plan of record and hands pieces of it to the projects that can do
them. It also **conducts discussions** between a person, the Front agent
and project agents that have different missions and contexts, keeps their records, and learns from
how they went. Released under CC0-1.0.

You need your own agdev installation to use it; this repository is not useful on its own. Everything
below is written for someone who summons ponderer into such an installation and knows nothing about
the installation it was developed in.

## What it does

- `conduct` (a workflow): one run conducts one discussion for as long as it lasts. Its graph starts
  with one decision and grows with the discussion's activities (`announce`, `ask`, `ponder`, `talk`):
  what is known, what is missing, which participant is asked next and why, what is still owed.
- `converse` (a workflow): serves one message of a person who consults ponderer directly, answering
  from its records without leading anything.
- `synthesize`: turns one archived discussion into a source-linked `summary.md`.
- `evaluate`: evaluates how discussions went, from their archives and run records, into `episodes/`,
  and, when the evidence calls for it, revises wedo-argue.
- `long-task` (a workflow): carries one wish that takes more than one piece of work, project or sitting:
  records how the wish is read, proposes the first useful piece and the decision its result informs,
  hands the actionable part to a scheduler (`tools/schedule`), answers routine questions and revises,
  continues or ends the plan from each result. It assumes a scheduling project that registers recurring
  tasks and delivers their signals ([`signaller`](https://github.com/iwaag/pj-signaller)) and an admitting
  project ([`warden`](https://github.com/iwaag/pj-warden)); without them the plan can be written but not run.
- `launch` (a workflow): starts a long task from a conversation as its own steps: wish, draft the
  manifest, agree it with the person, register it, confirm (`agent/launch.md`, `agent/manifest.md`).
- `tools/schedule` (needs Python 3 and `wfe`): hands a plan over to the scheduler, creates and shows
  recurring tasks and ends a cycle (`--when-free` waits for a free moment); it needs that scheduling project.
- `tools/knowledge` (needs Node.js): checks and looks up *orchestration cards* (what is known about an
  execution profile, a kind of project or a recurring task) held in the `wedo/wedo-orchestrate` submodule.
  `check --pins` additionally needs `tools/knowledge-pins.ts`, which this repository does not include (it
  resolves profiles through one installation's executor); without it that option says so.
- `curate` (a workflow): revises the orchestration cards once from material a request names (confirm, merge,
  drop, keep within the budget) and moves this project's pin to the revision.
- `tools/discussions` (needs Node.js): reads, validates and cites the archive, the episode index and
  the pinned wedo-argue findings (`tools/discussions --help`). It also works on an empty
  checkout; `list` shows nothing until archives exist.
- `agent/`: the agent guides these workflows name (`guide.md` for every workflow, one per workflow).

## Roles it fills

When summoned from a summonplan (`wfe summon apply`; agdev's `workflow_editor/docs/summon.md`), these
roles can be wired to ponderer:

| Role | What ponderer provides |
| --- | --- |
| `facilitation` → workflow `conduct` | conducts facilitated conversations |
| `conversation-archive` | WFE writes archived conversations into the checkout's `conversations/` and `discussions/` (created on first archive) |

Because the repository has `devdocs/workflows/converse.yaml`, apply also lets ponderer take part in
conversations; `agent/manifest.md` is how it offers a long task there.

## Summoning it

A summonplan entry (`ag.summonplan.v1`):

```yaml
- project: ponderer
  source: https://github.com/iwaag/pj-ponderer.git
  commit: <an exact commit of main>
  roles: {facilitation: conduct, conversation-archive: true}
```

Apply fetches the repository at that commit, pushes its history unchanged into your installation's
Gitea, acquires the two submodules beside it at the pinned commits (their URLs are `../<name>.git`,
the only form apply accepts), registers the project, obtains a workspace and wires the roles. The
project's `project.yaml` has `id: ponderer`, which must equal the entry's `project`. Name a commit of `main`
you have read; the plan pins an exact commit, never a branch.

Two things the workflows assume of your installation, because the source does not state them as
settings: the agent named in the workflows (`ponderer-agent`, profile `opus`) and the `lane:
conversation` execution lane. Neither workflow pins a node; where the runs execute is your
installation's choice.

## The three submodules

- [`wedo/wedo-argue`](https://github.com/iwaag/wedo-argue): reusable findings about conducting and
  evaluating discussions (three so far). ponderer's agent reads them at the pinned commit; adopting a
  newer revision is moving the pin.
- [`study/study-argue`](https://github.com/iwaag/study-argue): literature research on the same
  subject (one topic so far), commissioned from an `archsage` project's `study` workflow, which your
  installation may not have.
- [`wedo/wedo-orchestrate`](https://github.com/iwaag/wedo-orchestrate): orchestration cards, one line
  per observation about an execution profile (a model on a host), a kind of project or a recurring task,
  that a `long-task` run reads before it writes a request for work. The published cards are the
  development installation's, generalized: its hosts are described by kind, its projects by a short
  description, and the reports they rest on are not published. They are a worked example of the form and a
  handful of observations, not general facts; start your own cards in the same form.

The knowledge submodules are small, rest on one development installation's trials and cite sources by
reference; see their READMEs for what is checked and what cannot be followed from outside. The cards
are optional at run time: if the submodule is absent `tools/knowledge` says there are no cards and
exits normally, and the guides say to plan without them.

## What it does not cover

- `launch` and `long-task` depend on projects and conventions of the installation they were written in
  (a scheduling project, an admitting project, a node catalog with a `repent` template); they have
  not been run elsewhere. Read `agent/long-task.md` before relying on them.
- It does not hold this project's own discussions, run records or evaluations: the public repository
  has none (`episodes/index.json` is empty). The guides and findings cite them (run ids, `argue p3`,
  `p4`, `ponderer@<commit>:episodes/…`); those references cannot be opened here and describe where
  the development installation learned a rule, not something you can rerun.
- It does not choose the participants of a discussion (Front's job) or decide what a discussion
  found about its subject (the owning project's).
- It is not a general-purpose multi-agent debate framework: it assumes agdev's `wfe conversation`
  commands, `wfe projects` and delegation. The guides refer to other agdev projects (`front`,
  `archsage`, `aghangout`) as they exist in the development installation; if yours lacks them, say so
  to your agents and adapt the guides.
- Some guide text is Japanese on purpose (an overview and display titles are written in Japanese for the
  readers it was made for); change that in `agent/conduct/` (overview, first-turn, new-topic,
  human-review) if your readers differ. The `launch` and `long-task` guides (`agent/launch.md`,
  `agent/manifest.md`) tell the agent to write to the person in Japanese and show Japanese example
  phrases; they also point at one braindump of the owner's catalog (`note-20261201`) for how much may be
  decided without asking; change both for your readers.
- Nothing here has been run outside the installation it came from. Whether the guides produce good
  discussions elsewhere is untested.

## Layout

| Path | Holds |
| --- | --- |
| `project.yaml` | the project definition (`id: ponderer`), its intent, goals and the folders workflows bind |
| `devdocs/workflows/` | `conduct`, `converse`, `synthesize`, `evaluate`, `launch`, `long-task`, `curate` |
| `agent/` | ponderer-agent's guides |
| `tools/` | `discussions`, `knowledge` (one-line launchers with their `.ts`) and `schedule` |
| `episodes/` | the (empty) comparison index and the form of an evaluation |
| `wedo/wedo-argue`, `study/study-argue`, `wedo/wedo-orchestrate` | the knowledge submodules |

## Citing

- Original speech: `ponderer@<commit>:discussions/<id>/transcript.jsonl#<msg>` (or
  `conversations/<id>/…`).
- A summary: `ponderer@<commit>:discussions/<id>/summary.md`.
- A finding: `wedo-argue@<commit>:findings/<name>.md`.
