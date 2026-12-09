# ZERO GIT-FIRST v0.1 — Decision and independent audit brief

Status: LAB_ONLY / ADVISORY_CANDIDATE / INDEPENDENT_REVIEW_PENDING / PRODUCTION_NO_GO.

## Reproducible candidate
- Integrated engine: commit dcc527068d712d05e3e94ccc794a09062a0d93f4, blob b67234a535c17f3567c1372818cc2286615f4cdd. 93/93 regression/integration checks re-executed.
- Git-first module: commit a5c2e1b7995b2e85e1b59390750fcb55ece6a365, blob 6b8211ab6a4442af221c1475c296cc9102e98b92. 18/18 checks, including intentional reproduction of joint rollback.
- Test report: commit 047d7222df7543a72e16f24f799f53f56588fe3f, blob b3c256206cfead363a91c56ef6a7361dd784e616.
- To reproduce with Node, load the pinned engine in a controlled local process and expose its existing internal sha and HEADER.fixtures via the module export appended to the exact source; call git-first.tests((input,current,floor)=>git-first.gitFirst(input,current,floor,deps),deps.fixtures,deps.sha). No network, workflow or external effect in the pure functions. The original source is not modified. Previous 93 controls are available via deps.runAll().

## Actual GitHub publication
File lab/git-first-v01/state.synthetic.json. Rev1: commit 7a942c3aef0d981c313ca7a186f110ddc3a34d3f, blob 2dd99a3aa7cd1abc6ffac29097dafd0a6943a476, digest 4255249692174aa0250c7867e6b184fa1a074d613ea3e55a878f159f5c67d0fd, 3221 bytes. Rev2: commit f9fb809d48091f37ef7732be6883c1ab03113756, blob de87c256d47ec7ed6ec0d33ad47afa02c3c6fbf6, digest 618b67e7eb9c56cdd7094f8a8574ae139a1c6940b314719870793161c87c7edb, 3458 bytes. Both exact readbacks matched. Compare: ahead 1, behind 0. CAS via connector with current blob, not an unattended writer. Recomputed same source returned UNCHANGED, old source SOURCE_NOT_APPEND_ONLY, old remote with current floor TRUSTED_FLOOR_MISMATCH. Compact view of all role flags was 1260 bytes; not an authenticated independent authority.

## ECO measurement
ECO-INPUT-STUDY.json, commit 398160e0077bbb82c1028d38701263417889bf3d. Two real reads of 72 SYNC comments and plan blob b2150239b154f82af0f00cd80467b42759ff769c agreed. Retrospective manually curated set of 9 F03 evidence messages, full current plan retained. Full serialized comments and plan 146549 bytes; selected messages and plan 49318 bytes; reduction 66.35%. No raw production bodies copied. No measured reduction in GitHub reads, tokens, quota, latency, or adequacy. This is not a complete current task view and not an autonomous selector.

## Decision
Prefer Git-first over dual SQLite+GitHub for an advisory observer without dispatch. Keep SQLite recovery as an alternative for a future persistent executor, not an additional required module. The candidate must receive fresh complete snapshots and independently supplied trusted floor; this is not independently authenticated or monotonic by itself. Full prefix replay is deliberate; no reduced observer API workload. Append-only fixed-policy model is deliberately restrictive, incompatible with arbitrary edits/deletions and changing master plan without explicit reconciliation. Current implementation is synthetic only. Git blob CAS prevents stale content updates in tested scenarios, not every concurrent or administrative rollback, nor ABA when content returns to a previous value. No label updates or agent activation.

## Independent review targets
1. Inspect actual pinned sources and test assertions. Distinguish locally repeated tests from manual GitHub publication.
2. Attack/check stale floor, joint rollback, ABA, missing or edited history, same timestamp, prefix reconstruction, policy/plan changes, malformed nested schema, untrusted supplied dependencies and oversized input. Identify counterexamples rather than add superficial tests.
3. Propose minimal trusted-reference and reconciliation design without new paid infrastructure, protected secrets, or requiring production permission changes now.
4. Evaluate whether per-role summaries can be proven adequate without omitting relevant work; require evidence and measurement, not equate bytes to quota.
5. Give GO/NO_GO separately for read-only observation, writing advisory state, and actual dispatch. No automatic task authorization or scheduled-run suppression. Review does not authorize implementation in production.
6. If source access is unavailable, state exactly which files were not inspected and do not claim independent validation.

No new workflow, production write, schedule change, permission change, agent task, API registration, or purchase. No ZIP or private archive created or certified. Production NO_GO; explicit later user approval of reviewed candidate required.
