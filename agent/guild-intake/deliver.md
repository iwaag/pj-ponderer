# guild-intake · deliver

Copy the selected deliverables into the run folder (`files/…`) and write
`<run folder>/result.json`:

```json
{
  "summary": "Plain text, readable on its own, at most about 400 words.",
  "files": [{"path": "files/summary.pdf", "name": "summary.pdf"}],
  "bundles": [{"name": "site", "root": "files/site", "paths": ["index.html", "img/a.png"], "entry": "index.html"}],
  "links": [{"url": "https://…", "title": "…"}]
}
```

- **summary**: what was done and found; for `answer`, the answer itself. No links to this installation, no
  local paths, no internal run names: nobody in the thread can open them.
- **files**: each usable file in its original format (PDF, image, CSV, …), only the ones that are the result.
- **bundles**: only when several files form one deliverable that needs its folders (HTML with images). The
  service zips exactly these paths, keeping their relative layout; name the entry file.
- **links**: a repository, a deployed site or a file too large for Slack (over about 100 MB), as a URL the
  requester can open from their network, in a place whose visibility was agreed. If there is none yet, say in
  the summary that delivery waits for a destination agreed in the thread, and ask the owner; do not publish
  anything publicly on your own (a public release goes through the ordinary publication process,
  `publisher/publish`, when the owner chooses it).
- An answer in text only is a complete result: `files`, `bundles` and `links` may be empty.

Also write the summary to `guild-report.md` in the run folder, attach both
(`wfe run attach <path> --title "Guild result"`), and complete `deliver` with the summary's first sentence.
A route that ended without a result (declined, failed child) still delivers: the summary says why.
