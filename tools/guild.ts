// tools/guild — the guild intake's gate for new projects (agguild p2).
// A new project for a guild request is created only after the site's owner approved that exact proposal:
// the proposal's id is derived from proposal.json's bytes, the owner's answer must say "approve <id>" in the
// person's own name (not an agent's, not relayed through a delegation), and only then does this tool add the
// `create` node (a delegate node to summoner/create) to the run and dispatch it — never by hand. The workflow
// itself names no creation target, so it is ready on a site whose summoner has no `create` workflow.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const HELP = `tools/guild <command> …   (the guild intake's new-project gate)

proposal-id <run>                 the id of <runs folder>/<run>/proposal.json (P-<8 hex of its bytes)
ask <run> <node> --to <person>    ask the owner to approve that proposal: wfe run ask with the question
                                  "PROPOSAL <id>: …" (the guild page shows it with Approve / Decline)
check <run>                       exit 0 only when the latest answer to that question is "approve <id>",
                                  given by a person (not an agent, not through a delegation), and the
                                  proposal is unchanged since it was asked; prints the decision
create <run>                      check, then (while "propose" runs) add the node "create" (delegate to
                                  summoner/create) after "propose", completing "propose" in the same
                                  revision, start it and dispatch the approved proposal to it

<run> is guild-intake/<run-id>. Run inside the run's attempt (its working copy). The runs folder is
$GUILD_RUNS_DIR, by default the project's own devdocs/ + runs layout.`

const [cmd, run, node] = process.argv.slice(2)
if (!cmd || cmd === '--help' || cmd === 'help' || !run) { console.log(HELP); process.exit(cmd ? 0 : 2) }
const wfe = process.env.WFE_BIN || 'wfe'
const folder = join(process.env.GUILD_RUNS_DIR ?? join('devdocs', 'runs'), run)
const proposalFile = join(folder, 'proposal.json')

function proposal() {
  if (!existsSync(proposalFile)) { console.error(`no ${proposalFile}: write the proposal first (agent/guild-intake.md)`); process.exit(1) }
  const bytes = readFileSync(proposalFile)
  const p = JSON.parse(bytes.toString('utf8'))
  for (const k of ['project', 'name', 'purpose', 'work']) if (!p[k]) { console.error(`proposal.json needs "${k}"`); process.exit(1) }
  return { p, id: `P-${createHash('sha256').update(bytes).digest('hex').slice(0, 8)}` }
}

function record() { return JSON.parse(execFileSync(wfe, ['run', 'show', run, '--json'], { encoding: 'utf8', maxBuffer: 64 << 20 })).record }

function decision(id: string) {
  const rec = record()
  const agent = rec.executor?.name ?? 'ponderer-agent'
  const qs = Object.values(rec.questions ?? {}).filter((q: any) => typeof q.text === 'string' && q.text.trimStart().startsWith(`PROPOSAL ${id}:`)) as any[]
  if (!qs.length) return { ok: false, why: `no question asks the owner about ${id} (tools/guild ask)` }
  const q = qs.at(-1)
  const a = (q.answers ?? []).at(-1)
  if (!a) return { ok: false, why: `${q.id} is not answered yet`, question: q.id }
  const byPerson = a.from && a.from === a.by && a.from !== agent && !/agent|autolab|omni/i.test(a.from) && a.via !== 'delegation' && !a.delegation
  if (!byPerson) return { ok: false, why: `the answer to ${q.id} is not the owner's own (from ${a.from}, by ${a.by}, via ${a.via})`, question: q.id }
  const words = String(a.text).trim().split(/\s+/)
  if (words[0]?.toLowerCase() === 'decline') return { ok: false, declined: true, why: `${a.from} declined ${id}${words.length > 2 ? `: ${String(a.text).trim().split('\n').slice(1).join(' ')}` : ''}`, question: q.id }
  if (words[0]?.toLowerCase() !== 'approve' || words[1] !== id) return { ok: false, why: `the answer to ${q.id} does not approve ${id}: “${String(a.text).slice(0, 80)}”`, question: q.id }
  return { ok: true, why: `${a.from} approved ${id} at ${a.at}`, question: q.id, by: a.from, at: a.at }
}

if (cmd === 'proposal-id') { console.log(proposal().id); process.exit(0) }

if (cmd === 'ask') {
  const ti = process.argv.indexOf('--to')
  const to = ti > 0 ? process.argv[ti + 1] : null
  if (!node || !to) { console.error('usage: tools/guild ask <run> <node> --to <person> (the owner who approved the request: request.md names them)'); process.exit(2) }
  const { p, id } = proposal()
  const q = `PROPOSAL ${id}: create the project "${p.project}" (${p.name}) for this guild request.\nPurpose: ${p.purpose}\nFirst work: ${p.work}${p.why ? `\nWhy no installed project fits: ${p.why}` : ''}\nApprove on the guild page, or answer "approve ${id}" / "decline ${id}".`
  execFileSync(wfe, ['run', 'ask', run, node, '--question', q, '--to', to], { stdio: 'inherit' })
  process.exit(0)
}

if (cmd === 'check' || cmd === 'create') {
  const { p, id } = proposal()
  const d = decision(id)
  console.log(`${id}: ${d.ok ? 'approved' : d.declined ? 'declined' : 'not approved'} — ${d.why}`)
  if (!d.ok) process.exit(d.declined ? 3 : 1)
  if (cmd === 'check') process.exit(0)
  const req = join(folder, 'create-request.md')
  writeFileSync(req, [
    `Create a new project for a guild request this site's owner accepted. The owner approved this exact proposal (${id}, ${d.why}).`,
    '',
    `- id: ${p.project}`, `- name: ${p.name}`, `- intent: ${p.purpose}`,
    ...(p.goals?.length ? [`- goals: ${p.goals.join('; ')}`] : []),
    `- first work it will be asked for: ${p.work}`,
    '',
    'Use exactly this id and intent; do not ask again about them (the owner decided). Record how to ask the new project for work. No braindump is required.',
  ].join('\n'))
  const show = JSON.parse(execFileSync(wfe, ['run', 'show', run, '--json'], { encoding: 'utf8', maxBuffer: 64 << 20 }))
  const def = structuredClone(show.revisions.at(-1).workflow)
  if (!def.nodes.create) {
    def.nodes.create = { type: 'delegate', name: 'Create the approved project', guide: 'agent/guild-intake/propose.md',
      description: `Added by tools/guild after the owner approved ${id}: summoner creates the project; take up its result and judge it.`,
      project: 'summoner', workflow: 'create', accepts: 'parent' }
    const after = (def.edges ?? []).filter((e: any) => e.from === 'propose').map((e: any) => e.to)
    def.edges = [...(def.edges ?? []).filter((e: any) => e.from !== 'propose'), { from: 'propose', to: 'create' }, ...after.map((to: string) => ({ from: 'create', to }))]
    const file = join(folder, 'create-definition.json')
    writeFileSync(file, JSON.stringify(def, null, 1))
    execFileSync(wfe, ['run', 'adjust', run, '--definition', file, '--reason', `the owner approved ${id} (${d.why}): add the create node`, '--completing', 'propose', '--outcome', `${id} approved by ${d.by}`], { stdio: 'inherit' })
    execFileSync(wfe, ['run', 'start', run, 'create'], { stdio: 'inherit' })
  }
  execFileSync(wfe, ['delegate', 'request', run, 'create', '--request', req], { stdio: 'inherit' })
  process.exit(0)
}

console.error(HELP); process.exit(2)
