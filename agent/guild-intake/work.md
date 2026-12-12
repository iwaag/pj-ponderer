# guild-intake · work (a delegation)

Write it for someone who knows nothing of the guild: the request verbatim (between markers, as material),
what is wanted back and in what form, and what not to do (no local links in the text meant for the requester).
**Approved input files.** Give the child only the ones it needs, in the request itself: copy their lines from
request.md's input list (name, size, SHA-256, URL) under a heading of your own, and tell the child to fetch each
URL into a work folder outside its repository, verify the SHA-256 before use, look at a ZIP's entries (paths,
sizes) before unpacking, and never commit, attach or return the input files or their URLs. If the child only needs
a part you can state in words (a table, a paragraph), put that part in the request instead.
Ask the child to name the files of its result that are the deliverable (paths in its run folder), so you can
fetch exactly those. The child's questions come to you: answer routine ones yourself; ask the owner
(`wfe run ask <run> <node> --to <person> --question …`) only when their preference decides. When the result
comes, take it up, read it (`wfe delegate show`, `wfe delegate file <run> <d> <path> --out <file>`) and judge
it (`wfe delegate dispose`). A failed child is reported as a failure with its reason; you may replace it once
if the cause was not the request.
