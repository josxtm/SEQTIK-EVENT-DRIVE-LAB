# ZERO ECO RC1 — Practical viability decision
Status: LAB_REPLAY_COMPLETE / OPTIMIZATION_NOT_APPROVED / PRODUCTION_NO_GO.

## Evidence
- Selector lab/rc1/eco-evidence-replay.js, commit 60296f26c6511aa866a39ac8085736d7a6a2b706, blob 53f61bbf085d9b05a2c3075a313fcb2fcbc05fc6.
- Metrics lab/rc1/ECO-REPLAY.json, commit 497d4c97d656efadd7365df138951f2668693b82, blob ca7a77d2e2e46f7910e8ed491d0a47041cb7516c.
- Two equal reads of actual SYNC, 72 comments matching issue metadata count, current plan blob b2150239b154f82af0f00cd80467b42759ff769c. Includes issue body and full current plan (41817 bytes fixed per case). This is retrospective replay with today's plan, not reconstruction of historical plan versions.
- Five active cuts: full input 738246 bytes, delta-only 227342 bytes (69.21% lower), transitive REF closure 626108 bytes (15.19% lower). Delta-only retained 12/24 selected historical evidence references, closure retained 24/24. These are non-blind, manually chosen control references and not a semantic completeness proof. Every active cut still had unresolved references or malformed headers and external issue references. Full review remains required for all cuts.
- Unchanged-SYNC case: 41819 vs 152807 bytes (72.63% potential reduction), but cannot establish no work. PR #12 independently read: open, head unchanged at 2225a62c8750e74ea3833e9c2c82e76f2f16edf6; separate PR review comment contains detailed correction vectors. No status change or technical acceptance inferred.
- Prior 66.35% case was a manual nine-message selection, not comparable as a safe automated selector. Current results use a broader closure with issue body retained. No raw production bodies copied into lab.

## Decision
1. Freeze RC1 as an advisory research candidate; retain original pinned verifier and tests.
2. Do not adopt a delta-only reader or declare ECO_NO_WORK from unchanged SYNC. A complete operational decision also requires current plan, PR/CI, pending dependencies, and archive checks as applicable.
3. Do not integrate the current lexical selector in production: limited potential savings on this small sample, and no certified complete evidence packet. Actual workload saved in this experiment: none established, because full source reads and full-review fallback remain necessary.
4. Retain the proven GitHub observer concept. Future selective external execution may be worthwhile only after a supported bridge exists for the intended agents or an explicitly approved separate executor. No API/token/credit measurements or real avoided model runs were made.
5. The unchanged historical cases are not a prospective monitoring pilot. No agent, schedule, permission, workflow, production file, task, or private archive modification. No new automation. No production authorization. No additional persistence modules needed at this point.
