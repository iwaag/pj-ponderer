// tools/guild — the guild intake's gate for new projects (agguild p2) and its approved input files (agguild p4).
// A new project for a guild request is created only after the site's owner approved that exact proposal:
// the proposal's id is derived from proposal.json's bytes, the owner's answer must say "approve <id>" in the
// person's own name (not an agent's, not relayed through a delegation), and only then does this tool add the
// `create` node (a delegate node to summoner/create) to the run and dispatch it — never by hand. The workflow
// itself names no creation target, so it is ready on a site whose summoner has no `create` workflow.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { inflateRawSync } from 'node:zlib'

const HELP = `tools/guild <command> …   (the guild intake's new-project gate and input files)

inputs <run> [--dir <work dir>]   fetch the input files request.md lists as approved into a work folder outside
                                  the repository, verify each one's size and SHA-256, and unpack a ZIP there
                                  after checking its entries (no absolute or .. path, no link, no encryption,
                                  bounded count and expanded size). Prints the folder and what is in it;
                                  exit 1 when a file is missing or differs. Run again to get the same folder.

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

// ---- the approved input files (agguild's submitted text lists them between two marker lines) -------------
const MAX_ENTRIES = 5000, MAX_EXPANDED = Number(process.env.GUILD_INPUT_MAX_BYTES ?? 2 * 1024 ** 3)

function approvedInputs() {
  const file = join(folder, 'request.md')
  if (!existsSync(file)) { console.error(`no ${file}`); process.exit(1) }
  const lines = readFileSync(file, 'utf8').split('\n')
  const a = lines.findIndex(l => l.startsWith('--- input files approved with this revision')), b = lines.indexOf('--- end of input files ---')
  if (a < 0 || b < a) return []
  // The markers are the site's own lines, after the request block: a request's text cannot add a file here.
  if (a < lines.indexOf('--- end of request ---')) { console.error('the input list is inside the request text: not the site\'s own list; nothing is fetched'); process.exit(1) }
  return lines.slice(a + 1, b).map(l => /^- (.+) · (\d+) bytes · sha256 ([0-9a-f]{64}) · (https?:\/\/\S+)$/.exec(l)).filter(Boolean).map(m => ({ name: m![1], size: Number(m![2]), sha256: m![3], url: m![4] }))
}

// A ZIP's entries from its central directory; nothing is written before every entry passed.
function zipEntries(buf: Buffer) {
  let e = buf.length - 22
  while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--
  if (e < 0) throw new Error('not a ZIP (no end record)')
  const count = buf.readUInt16LE(e + 10), cdSize = buf.readUInt32LE(e + 12), cdAt = buf.readUInt32LE(e + 16)
  if (count === 0xffff || cdAt === 0xffffffff) throw new Error('a ZIP64 archive is not unpacked here; inspect it by other means')
  if (count > MAX_ENTRIES) throw new Error(`${count} entries is more than ${MAX_ENTRIES}`)
  const out: { name: string, method: number, packed: number, size: number, at: number, dir: boolean }[] = []
  let p = cdAt, total = 0
  for (let i = 0; i < count; i++) {
    if (p + 46 > cdAt + cdSize || buf.readUInt32LE(p) !== 0x02014b50) throw new Error('damaged central directory')
    const flags = buf.readUInt16LE(p + 8), method = buf.readUInt16LE(p + 10), packed = buf.readUInt32LE(p + 20), size = buf.readUInt32LE(p + 24)
    const n = buf.readUInt16LE(p + 28), x = buf.readUInt16LE(p + 30), c = buf.readUInt16LE(p + 32), attr = buf.readUInt32LE(p + 38), at = buf.readUInt32LE(p + 42)
    const name = buf.subarray(p + 46, p + 46 + n).toString('utf8')
    const parts = name.split('/')
    if (flags & 1) throw new Error(`${name}: encrypted`)
    if (!name || name.startsWith('/') || name.includes('\\') || name.includes('\0') || /^[A-Za-z]:/.test(name) || parts.includes('..')) throw new Error(`unsafe path in the archive: ${JSON.stringify(name)}`)
    if (((attr >>> 16) & 0o170000) === 0o120000) throw new Error(`${name}: a link`)
    if (method !== 0 && method !== 8) throw new Error(`${name}: compression method ${method}`)
    total += size
    if (total > MAX_EXPANDED) throw new Error(`expands to more than ${MAX_EXPANDED} bytes`)
    out.push({ name, method, packed, size, at, dir: name.endsWith('/') })
    p += 46 + n + x + c
  }
  return out
}

function unpack(buf: Buffer, entries: ReturnType<typeof zipEntries>, dest: string) {
  rmSync(dest, { recursive: true, force: true })
  for (const en of entries) {
    const target = join(dest, en.name)
    if (en.dir) { mkdirSync(target, { recursive: true }); continue }
    const start = en.at + 30 + buf.readUInt16LE(en.at + 26) + buf.readUInt16LE(en.at + 28)
    const raw = buf.subarray(start, start + en.packed)
    const data = en.method === 8 ? inflateRawSync(raw, { maxOutputLength: Math.max(en.size, 1) }) : raw
    if (data.length !== en.size) throw new Error(`${en.name}: ${data.length} bytes, the archive says ${en.size}`)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, data)
  }
}

if (cmd === 'inputs') {
  const di = process.argv.indexOf('--dir')
  const work = di > 0 ? process.argv[di + 1] : join(process.env.GUILD_INPUT_DIR ?? join(tmpdir(), 'guild-input'), run.replace(/[^A-Za-z0-9._-]+/g, '_'))
  const list = approvedInputs()
  if (!list.length) { console.log('request.md lists no approved input files: the request is its text alone.'); process.exit(0) }
  mkdirSync(work, { recursive: true })
  let bad = 0
  console.log(`work folder (outside the repository; never commit or deliver what is in it): ${work}`)
  for (const [i, f] of list.entries()) {
    const safe = `${i + 1}-${f.name.replace(/[^A-Za-z0-9._-]+/g, '_')}`
    const file = join(work, safe)
    try {
      let buf = existsSync(file) ? readFileSync(file) : null
      if (!buf || createHash('sha256').update(buf).digest('hex') !== f.sha256) {
        const r = await fetch(f.url, { signal: AbortSignal.timeout(300_000) })
        if (!r.ok) throw new Error(`fetch: ${r.status}`)
        buf = Buffer.from(await r.arrayBuffer())
      }
      const got = createHash('sha256').update(buf).digest('hex')
      if (buf.length !== f.size || got !== f.sha256) throw new Error(`not the approved file: ${buf.length} bytes, sha256 ${got}; approved ${f.size} bytes, sha256 ${f.sha256}`)
      writeFileSync(file, buf)
      console.log(`\n${f.name}: verified (${f.size} bytes, sha256 ${f.sha256}) → ${file}`)
      if (buf.readUInt32LE(0) === 0x04034b50 || /\.zip$/i.test(f.name)) {
        const entries = zipEntries(buf)
        const dest = `${file}.d`
        unpack(buf, entries, dest)
        const files = entries.filter(e => !e.dir)
        console.log(`  unpacked ${files.length} file(s), ${files.reduce((a, e) => a + e.size, 0)} bytes → ${dest}`)
        for (const e of files.slice(0, 200)) console.log(`  ${e.name} (${e.size})`)
        if (files.length > 200) console.log(`  … ${files.length - 200} more`)
      }
    } catch (e) { bad++; console.error(`\n${f.name}: NOT USABLE — ${(e as Error).message}`) }
  }
  process.exit(bad ? 1 : 0)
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
