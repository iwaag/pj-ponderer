// tools/knowledge — check and look up the orchestration cards of the pinned
// wedo-orchestrate (wedo/wedo-orchestrate): one card per execution profile
// (models/<profile>.md), per kind of project (kinds/<kind>.md) and per
// recurring task (tasks/<task-id>.md), and index.md, which lists them and maps projects to a kind. The form, the
// budget and the admission rule are that repository's README.md.
// Deterministic and read-only: it never changes a file.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const MAX_ENTRIES = 12
const MAX_CHARS = 400
const MAX_FIGURES = 6
const MAX_HARNESS = 3

const HELP = `tools/knowledge <command> …   (ponderer's orchestration cards; read-only)

check [--root <dir>]      check every card and the index of wedo/wedo-orchestrate (or of <dir>):
                          - a card has a front matter (id, axis: model|kind|task, key, summary in one
                            line) that agrees with its path, then "## Entries" and optionally
                            "## Figures" (model cards) and "## For the harness", and nothing else;
                          - at most ${MAX_ENTRIES} entries, each one line of at most ${MAX_CHARS} characters of the form
                            - **<what>** — <why>. (<tentative|confirmed>, <model pin|any>, <YYYY-MM-DD>) [evidence](<link>)
                            (a model card's entry names a model pin, not "any");
                          - at most ${MAX_FIGURES} figure lines and ${MAX_HARNESS} harness lines, each at most ${MAX_CHARS} characters;
                          - every card is listed in index.md and every index line names a card;
                            every kind in the project table has a card.
                          Prints each offending line. Exit 1 when a check fails
check --pins [--executor-root <dir>]
                          also compare, per model card, the model pin its entries name with the model
                          the profile resolves to on THIS installation (through the installed
                          executor's own resolver; tools/knowledge-pins.ts, which belongs to the
                          installation this was written in and may be absent from a copy).
                          A different model, or a profile this installation does not declare, makes
                          the card's entries "unconfirmed"; that is reported and is not a failure
cards --project <p> [--profile <name>] [--task <id>] [--run <workflow>/<run>] [--root <dir>]
                          the cards that apply to a request for project <p>: the profile's card
                          when it exists (without --profile, the profile that the calling run's
                          assignment gives <p>; the run is --run, or the run copy this is run in), the card of the project's kind from index.md,
                          and with --task the recurring task's card (tasks/<id>.md); says
                          plainly when one does not exist. Paths are relative to this repository.
                          The last line is the prefix to cite an entry with:
                          wedo-orchestrate@<commit>:<card path>#<n> (<n>: position under Entries)
usage [--since <commit>] [--json]
                          what the plans of this repository's long-task runs (their run folders,
                          <run>/plan/*.json; with --since, the runs added after that commit) cited:
                          each entry with its text at the cited commit and the citing runs; the
                          entries of the pinned cards no plan cited, with the number of cycles their
                          card applied to (the run's assignment gives the profile to a project the
                          plan asks, or that project has the kind); and the observations.jsonl lines
                          of older runs (the removed tools/schedule cycle-end --observation)`

const here = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const opt = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined }
const root = resolve(opt('--root') ?? join(here, 'wedo', 'wedo-orchestrate'))
const AXES: Record<string, string> = { model: 'models', kind: 'kinds', task: 'tasks' }

const ENTRY = /^- \*\*(.+?)\*\* — (.+)\. \((tentative|confirmed), ([^,()]+), (\d{4}-\d{2}-\d{2})\) \[evidence\]\((\S+)\)$/
// Characters as a reader counts them, not UTF-16 units.
const chars = (s: string) => [...s].length

interface Card { path: string; axis: string; key: string; entries: number }

function cardFiles(): string[] {
  return Object.values(AXES).flatMap(d => existsSync(join(root, d))
    ? readdirSync(join(root, d)).filter(f => f.endsWith('.md')).sort().map(f => `${d}/${f}`) : [])
}

function checkCard(path: string, problems: string[]): Card {
  const lines = readFileSync(join(root, path), 'utf8').split('\n')
  const bad = (n: number, why: string) => problems.push(`${path}:${n + 1}: ${why}${lines[n] !== undefined && lines[n] !== '' ? `\n    ${lines[n]}` : ''}`)
  const card: Card = { path, axis: '', key: '', entries: 0 }
  const end = lines[0] === '---' ? lines.indexOf('---', 1) : -1
  if (end < 0) { problems.push(`${path}:1: no front matter (--- … --- with id, axis, key, summary)`); return card }
  const front: Record<string, string> = {}
  for (let i = 1; i < end; i++) {
    const m = /^([a-z]+):\s*(.*?)\s*$/.exec(lines[i])
    if (!m) bad(i, 'not a "name: value" line of the front matter')
    else front[m[1]] = m[2]
  }
  for (const k of ['id', 'axis', 'key', 'summary']) if (!front[k]) problems.push(`${path}:1: front matter has no ${k}`)
  for (const k of Object.keys(front)) if (!['id', 'axis', 'key', 'summary'].includes(k)) problems.push(`${path}:1: front matter field ${k} is not part of a card`)
  card.axis = front.axis ?? ''; card.key = front.key ?? ''
  if (front.axis && !AXES[front.axis]) problems.push(`${path}:1: axis is "${front.axis}", not model, kind or task`)
  const expected = AXES[front.axis] && front.key ? `${AXES[front.axis]}/${front.key}` : null
  if (expected && `${expected}.md` !== path) problems.push(`${path}:1: axis and key say ${expected}.md`)
  if (expected && front.id && front.id !== expected) problems.push(`${path}:1: id is "${front.id}", not ${expected}`)
  if (front.summary && chars(front.summary) > MAX_CHARS) problems.push(`${path}:1: summary has ${chars(front.summary)} characters (at most ${MAX_CHARS})`)

  const count: Record<string, number> = {}
  let section = ''
  for (let i = end + 1; i < lines.length; i++) {
    const line = lines[i]
    if (line.trim() === '') continue
    if (line.startsWith('## ')) {
      section = line.slice(3).trim()
      if (!['Entries', 'Figures', 'For the harness'].includes(section)) bad(i, 'a card has only the sections Entries, Figures and For the harness')
      else if (section in count) bad(i, `second "## ${section}"`)
      else if (section === 'Figures' && card.axis !== 'model') bad(i, 'Figures belong to model cards only')
      count[section] ??= 0
      continue
    }
    if (!section) { bad(i, 'text before "## Entries" (a card holds its front matter and its sections only)'); continue }
    count[section]++
    const n = chars(line)
    if (n > MAX_CHARS) bad(i, `${n} characters (at most ${MAX_CHARS})`)
    if (section === 'Entries') {
      const m = ENTRY.exec(line)
      if (!m) bad(i, 'not an entry: - **<what>** — <why>. (<tentative|confirmed>, <model pin|any>, <YYYY-MM-DD>) [evidence](<link>)')
      else {
        if (card.axis === 'model' && m[4].trim() === 'any') bad(i, 'an entry of a model card names the model pin it was observed on, not "any"')
        if (Number.isNaN(Date.parse(m[5]))) bad(i, `"${m[5]}" is not a date`)
      }
    } else if (!line.startsWith('- ')) bad(i, `a line under "## ${section}" is one list item ("- …")`)
  }
  card.entries = count.Entries ?? 0
  if (!('Entries' in count)) problems.push(`${path}: no "## Entries"`)
  else if (card.entries === 0) problems.push(`${path}: no entry (a card is created when it has its first entry)`)
  if (card.entries > MAX_ENTRIES) problems.push(`${path}: ${card.entries} entries (at most ${MAX_ENTRIES}: drop or merge one, and give the reason in the commit message)`)
  if ((count.Figures ?? 0) > MAX_FIGURES) problems.push(`${path}: ${count.Figures} lines under Figures (at most ${MAX_FIGURES})`)
  if ((count['For the harness'] ?? 0) > MAX_HARNESS) problems.push(`${path}: ${count['For the harness']} lines under For the harness (at most ${MAX_HARNESS})`)
  return card
}

// index.md: "- [<path>](<path>) — …" per card, and the table | project | kind |.
function readIndex(problems: string[]): { listed: string[]; kinds: Map<string, string> } {
  const listed: string[] = []; const kinds = new Map<string, string>()
  if (!existsSync(join(root, 'index.md'))) { problems.push('index.md: missing'); return { listed, kinds } }
  readFileSync(join(root, 'index.md'), 'utf8').split('\n').forEach((line, i) => {
    const at = `index.md:${i + 1}`
    if (line.startsWith('- ')) {
      const m = /^- \[([^\]]+)\]\(([^)]+)\) — \S/.exec(line)
      if (!m || m[1] !== m[2]) problems.push(`${at}: not a card line: - [<path>](<path>) — <its summary>\n    ${line}`)
      else if (listed.includes(m[2])) problems.push(`${at}: ${m[2]} is listed twice`)
      else listed.push(m[2])
    } else if (line.startsWith('|')) {
      const cells = line.split('|').slice(1, -1).map(c => c.trim().replace(/^`|`$/g, ''))
      if (cells.length !== 2) { problems.push(`${at}: the project table has two columns, project and kind\n    ${line}`); return }
      if (/^-+$/.test(cells[0]) || cells[0].toLowerCase() === 'project') return
      if (kinds.has(cells[0])) problems.push(`${at}: project ${cells[0]} is listed twice`)
      kinds.set(cells[0], cells[1])
    }
  })
  return { listed, kinds }
}

function pin(): string {
  try { return execFileSync('git', ['-C', root, 'rev-parse', '--short', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() } catch { return '<commit>' }
}

const git = (dir: string, ...a: string[]): string | null => {
  try { return execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 }) } catch { return null }
}

// The entry lines of a card's text, in order (position n = index + 1).
function entriesOf(text: string): string[] {
  const out: string[] = []; let section = ''
  for (const line of text.split('\n')) {
    if (line.startsWith('## ')) { section = line.slice(3).trim(); continue }
    if (section === 'Entries' && line.startsWith('- ')) out.push(line)
  }
  return out
}
const what = (entry: string) => /^- \*\*(.+?)\*\*/.exec(entry)?.[1] ?? entry

async function checkPins(): Promise<void> {
  let resolveProfiles: () => { from: string; profiles: Record<string, { model?: string; harness?: string; error?: string }> } | { error: string }
  try { ({ resolveProfiles } = await import('./knowledge-pins.ts')) }
  catch { console.log('pins: unconfirmed for every model card — tools/knowledge-pins.ts is not in this repository (it resolves profiles through one installation\'s executor)'); return }
  const r = resolveProfiles()
  if ('error' in r) { console.log(`pins: unconfirmed for every model card — ${r.error}`); return }
  console.log(`pins against ${r.from}:`)
  for (const path of cardFiles().filter(p => p.startsWith('models/'))) {
    const profile = path.slice('models/'.length, -3)
    const pins = [...new Set(entriesOf(readFileSync(join(root, path), 'utf8')).map(e => ENTRY.exec(e)?.[4].trim()).filter(Boolean))] as string[]
    const p = r.profiles[profile]
    if (!p) console.log(`  ${path}: unconfirmed — this installation declares no profile ${profile} (entries name ${pins.join(', ')})`)
    else if (p.error || !p.model) console.log(`  ${path}: unconfirmed — profile ${profile} does not resolve here: ${p.error}`)
    else {
      const model = p.model.replace(/^[^/]+\//, '')
      const off = pins.filter(x => x !== model && x !== p.model)
      console.log(off.length ? `  ${path}: unconfirmed — profile ${profile} is ${p.model} here; entries name ${off.join(', ')}`
        : `  ${path}: confirmed — profile ${profile} is ${p.model} (${p.harness}), as its ${pins.length ? 'entries name' : 'card has no entry to name'}`)
    }
  }
}

interface Cite { commit: string; card: string; n: number }
function usage(): number {
  const RUNS = join('devdocs', 'runs', 'long-task')  // this project's record folder of long-task runs
  const since = opt('--since')
  let runs = existsSync(join(here, RUNS)) ? readdirSync(join(here, RUNS)).filter(r => /^run-[a-z0-9][a-z0-9_.-]*$/.test(r)).sort() : []
  if (since) {
    const added = git(here, 'diff', '--name-only', '--diff-filter=A', since, 'HEAD', '--', RUNS)
    if (added === null) { console.error(`--since ${since}: not a commit of this repository`); return 2 }
    const set = new Set(added.split('\n').map(f => f.split('/')[3]).filter(Boolean))
    runs = runs.filter(r => set.has(r))
  }
  const { kinds } = readIndex([])
  const head = pin()
  const pinned = new Map<string, string[]>(cardFiles().map(p => [p, entriesOf(readFileSync(join(root, p), 'utf8'))]))
  const cited = new Map<string, { cite: Cite; text: string | null; runs: string[]; in_evidence: boolean }>()
  const applied = new Map<string, string[]>([...pinned.keys()].map(p => [p, []]))
  const observations: unknown[] = []
  const perRun: unknown[] = []
  const CITE = /wedo-orchestrate@([0-9a-f]{7,40}):((?:models|kinds|tasks)\/[A-Za-z0-9._-]+\.md)#(\d+)/g
  for (const run of runs) {
    const dir = join(here, RUNS, run)
    let record: any = {}
    try { record = JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8')) } catch { /* a run without a record: no assignment */ }
    const asg = record?.input?.assignment
    const profiles: Record<string, string> = asg?.profiles?.projects ?? {}
    const plans = existsSync(join(dir, 'plan')) ? readdirSync(join(dir, 'plan')).filter(f => f.endsWith('.json')).sort() : []
    const asked = new Set<string>(); const cites: string[] = []
    for (const f of plans) {
      const raw = readFileSync(join(dir, 'plan', f), 'utf8')
      let doc: any = {}
      try { doc = JSON.parse(raw) } catch { /* an unreadable plan still counts for its citations */ }
      for (const a of doc.actions ?? []) if (typeof a.recipient === 'string' && a.recipient.includes('/')) asked.add(a.recipient.split('/')[0])
      const evidence = JSON.stringify(doc.decision?.evidence ?? [])
      for (const m of raw.matchAll(CITE)) {
        const key = `wedo-orchestrate@${m[1]}:${m[2]}#${m[3]}`
        if (!cited.has(key)) {
          const card = git(root, 'show', `${m[1]}:${m[2]}`)
          cited.set(key, { cite: { commit: m[1], card: m[2], n: Number(m[3]) }, text: card === null ? null : entriesOf(card)[Number(m[3]) - 1] ?? null, runs: [], in_evidence: false })
        }
        const c = cited.get(key)!
        if (!c.runs.includes(run)) c.runs.push(run)
        if (evidence.includes(key)) c.in_evidence = true
        if (!cites.includes(key)) cites.push(key)
      }
    }
    const projects = asked.size ? [...asked] : Object.keys(profiles)
    const cards = new Set<string>()
    for (const p of projects) {
      if (profiles[p]) cards.add(`models/${profiles[p]}.md`)
      if (kinds.get(p)) cards.add(`kinds/${kinds.get(p)}.md`)
    }
    for (const c of cards) applied.get(c)?.push(run)
    if (existsSync(join(dir, 'observations.jsonl'))) {
      for (const line of readFileSync(join(dir, 'observations.jsonl'), 'utf8').split('\n').filter(Boolean)) {
        try { observations.push(JSON.parse(line)) } catch { observations.push({ run: `ponderer/long-task/${run}`, unreadable: line }) }
      }
    }
    perRun.push({ run, task: asg?.task ?? null, plans: plans.length, asked: [...asked], applied: [...cards], cited: cites })
  }
  const citedWhat = new Set([...cited.values()].filter(c => c.text).map(c => `${c.cite.card}|${what(c.text!)}`))
  const uncited = [...pinned].flatMap(([card, entries]) => entries.map((text, i) => ({ card, n: i + 1, text, cycles: applied.get(card)!.length }))
    .filter(e => !citedWhat.has(`${e.card}|${what(e.text)}`) && !cited.has(`wedo-orchestrate@${head}:${e.card}#${e.n}`)))
  if (args.includes('--json')) {
    console.log(JSON.stringify({ pinned: head, since: since ?? null, runs: perRun, cited: [...cited].map(([key, c]) => ({ key, ...c })), uncited, observations }, null, 1))
    return 0
  }
  console.log(`long-task runs ${since ? `added since ${since}` : 'in this checkout'}: ${runs.length}${runs.length ? ` (${runs[0]} … ${runs[runs.length - 1]})` : ''}; cards pinned at ${head}`)
  console.log(`\ncited entries: ${cited.size}`)
  for (const [key, c] of cited) {
    console.log(`- ${key}  — ${c.runs.join(', ')}${c.in_evidence ? '' : '  (not in decision.evidence)'}`)
    console.log(`    ${c.text ?? 'UNRESOLVED: no such commit, card or entry in wedo/wedo-orchestrate'}`)
  }
  console.log(`\nentries of the pinned cards that no plan cited: ${uncited.length}`)
  for (const e of uncited) console.log(`- ${e.card}#${e.n}  — its card applied to ${e.cycles} run${e.cycles === 1 ? '' : 's'}\n    ${e.text}`)
  console.log(`\nobservations: ${observations.length}`)
  for (const o of observations) console.log(`- ${JSON.stringify(o)}`)
  return 0
}

async function main(): Promise<number> {
  const cmd = args[0]
  if (!cmd || cmd === '--help' || cmd === '-h' || cmd === 'help') { console.log(HELP); return 0 }
  if (!existsSync(root)) {
    // No cards is a state, not an error: orchestration cards are an optional submodule (wedo/wedo-orchestrate).
    console.log(`no orchestration cards here (${root.startsWith(here) ? relative(here, root) : root} does not exist): nothing is known about execution profiles, kinds of project or recurring tasks from cards. Carry on without them; do not invent entries and cite none.`)
    return 0
  }
  const shown = relative(here, root) || '.'

  if (cmd === 'check') {
    const problems: string[] = []
    const cards = cardFiles().map(p => checkCard(p, problems))
    const { listed, kinds } = readIndex(problems)
    for (const c of cards) if (!listed.includes(c.path)) problems.push(`index.md: ${c.path} is not listed`)
    for (const p of listed) if (!cards.some(c => c.path === p)) problems.push(`index.md: ${p} is listed and does not exist`)
    for (const [project, kind] of kinds) if (!cards.some(c => c.path === `kinds/${kind}.md`)) problems.push(`index.md: project ${project} has kind ${kind}, and kinds/${kind}.md does not exist`)
    for (const p of problems) console.log(p)
    const total = cards.reduce((n, c) => n + c.entries, 0)
    console.log(`${shown} @ ${pin()}: ${cards.length} card${cards.length === 1 ? '' : 's'}, ${total} entr${total === 1 ? 'y' : 'ies'}, ${kinds.size} project${kinds.size === 1 ? '' : 's'} with a kind; ${problems.length ? `${problems.length} problem${problems.length === 1 ? '' : 's'}` : 'ok'}`)
    if (args.includes('--pins')) await checkPins()
    return problems.length ? 1 : 0
  }

  if (cmd === 'usage') return usage()

  if (cmd === 'cards') {
    const project = opt('--project')
    if (!project) { console.error('usage: tools/knowledge cards --project <p> [--profile <name>] [--task <id>] [--run <workflow>/<run>]'); return 2 }
    const { kinds } = readIndex([])
    const out = (p: string) => console.log(join(shown, p))
    let any = false
    let profile = opt('--profile')
    if (!profile) {
      // Without --profile: the profile the calling run's assignment gives the project (ochestration_knowledge p3).
      const ref = opt('--run') ?? (/\/\.agdev\/runs\/([^/]+)\/(run-[a-z0-9][a-z0-9_.-]*?)(?=\/|$)/.exec(process.env.AGDEV_WORKSPACE || process.cwd()) ?? []).slice(1).join('/')
      if (ref) {
        let record: any = null
        try { record = JSON.parse(readFileSync(join(here, 'devdocs', 'runs', ref, 'run.json'), 'utf8')) } catch { /* no record: no assignment */ }
        const assigned = record?.input?.assignment?.profiles?.projects?.[project]
        if (assigned) { profile = String(assigned); console.log(`profile ${profile}: from the assignment of run ${ref}`) }
        else console.log(`run ${ref} assigns no profile to ${project}: pass --profile <name> for its model card`)
      } else console.log(`no --profile, and not inside a run: pass --profile <name> for the model card`)
    }
    if (profile) {
      if (existsSync(join(root, 'models', `${profile}.md`))) { out(`models/${profile}.md`); any = true }
      else console.log(`no card for profile ${profile}`)
    }
    const kind = kinds.get(project)
    if (!kind) console.log(`no kind is recorded for project ${project} (index.md): it gets no kind card, and none is invented`)
    else if (existsSync(join(root, 'kinds', `${kind}.md`))) { out(`kinds/${kind}.md`); any = true }
    else console.log(`project ${project} has kind ${kind}, and kinds/${kind}.md does not exist`)
    const task = opt('--task')
    if (task) {
      if (existsSync(join(root, 'tasks', `${task}.md`))) { out(`tasks/${task}.md`); any = true }
      else console.log(`no card for task ${task} (tasks/${task}.md): nothing was written for its cycles yet`)
    }
    if (any) console.log(`cite an entry as wedo-orchestrate@${pin()}:<models|kinds|tasks>/<key>.md#<n>`)
    return 0
  }

  console.error(`unknown command ${cmd}\n\n${HELP}`)
  return 2
}

process.exit(await main())
