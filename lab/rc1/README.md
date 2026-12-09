# EVENT DRIVE ZERO RC1 — Advisory candidate review dossier

Status: RC1_LAB_CANDIDATE / SOURCE_AND_REPLAY_VERIFIED / INDEPENDENT_CUSTODY_PENDING / PRODUCTION_NO_GO.

## Candidate and evidence
- Engine v0.2 commit 451844b26040e3da110f92d9de70a4b2ff2490ca, blob e8ce5cf540e1fac040f43bfad69680aeb75b8ed1.
- Git-first v0.3 commit 09dc4585889d0724a67273b90e8487e42424baba, blob 213d533d01762bf1f0475732aa13f88f876a5045.
- Review gate commit 3c8d350f5b1ed89945002bfc39443a035bf8e045, blob 3b17a630121c525ac6c5fd42d0b133c2a1567c73.
- State fixture commit 80c756917d2392552bc8b841d7927606911668d3, blob 627888cb1b15b8225f0c910ac753949b2954fae5, 4664 bytes.
- Receipt fixture commit 995181aada4d7c49f502a7a801f1d298473ce252, blob 98de0c9e00a48b18cafa115a80c0b7739492338f, 346 bytes. Revision 2, three synthetic records, SHA256 state digest 6c1d9ced974f991f16d6ccb44e2121f702a052f2ee7849afde90a64f1de41a1d.
- RESULT.json commit 3f832c16cbe739e293947e7ac26ab2e936a44669, blob 7eb13323a077cb01660c6bc92ad372749d884971.
- Offline verifier commit 5118318de8fc8b588dead121001b9f5b3fecfb9e, blob f93db61b9fe5b470c84f12d256ee6215743c6f4a.

## Reproduction
From a checkout of the lab at verifier commit 5118318de8fc8b588dead121001b9f5b3fecfb9e, with Node.js, run:
`node lab/rc1/verify-rc1.js`
No installation of npm packages needed. The command does not write or contact network. It hashes exact UTF-8 bytes using Git blob SHA1 format, checks six pinned sources/fixtures before executing pinned JS, replays 146 checks, compares the full serialized fixture state and receipt, exits nonzero on mismatch. The same verify function was run in Code Mode using a separately implemented SHA1 checked against the known empty blob vector; six hashes matched GitHub, 146/146 expected results, state and receipt exact. A one-newline modification to review-gate source was rejected before module execution. The Node CLI wrapper itself has not been run in Node in this session. No additional regression count from repeating the same tests. Some tests intentionally reproduce known limitations.
Expected summary: status LAB_CHECKS_EXPECTED, pinsVerified 6, tests 146, passed 146, stateExact true, receiptExact true, authority NONE, dispatch false, production NO_GO, receiptAuthenticityVerified false.

## Custody and trust
Dropbox listing of /FM1_FILES and /FM1_FILES/SEQTIK succeeded, complete direct listings; SEQTIK folder exists, no named ZERO receipt present in its direct children. No new folder, upload, permissions, or share link. Upload connector requires an explicit exact source/destination and a ChatGPT-injected source file; the GitHub text result is not automatically an uploadable attachment. No independent receipt custody was established. Proposed optional manual exercise: keep the exact 346-byte receipt in a separately controlled location (e.g. /FM1_FILES/SEQTIK/ZERO-RC1-receipt.synthetic.json), verify bytes and provenance from that location, then compare against the pinned state and source count. Do not treat Dropbox alone as a monotonic trusted service, and do not advance a receipt automatically from the same untrusted state. Joint rollback remains possible. Review gate intentionally returns REVIEW_REQUIRED for every path including a matching receipt. It is an advisory boundary, not a deployed trust adapter or a mechanism to approve automatic writes.

## Gates and practical decision
- Synthetic read-only engine / replay: LAB_GO.
- Manual synthetic state publication: previously demonstrated in v0.1; RC1 fixture publication only, no autonomous writer or current production state.
- Source completeness and identity: unproven for live SYNC; caller assertions remain untrusted. No permission changes to remedy this.
- Actual dispatch / scheduled task suppression / quota savings: NOT_ESTABLISHED. No bridge to existing Plus agents demonstrated.
- Production: NO_GO. Original SYNC, master workplan, GitHub production repository, workflows, schedules and agent assignments remain unchanged.
Recommend avoid additional persistence prototypes while the principal bridge is unavailable. Keep RC1 as an auditable laboratory candidate, and use next independent review to assess the pinned candidate and reproducibility. If user later requests a practical pilot, define a bounded read-only evidence-selection experiment under explicit authorization, compare equal-quality outputs and actual consumption where observable, do not claim a quota saving from bytes. Do not activate agents, create new automation or deploy production without separate approval. No ZIP or private archive has been created or certified.
