# ZERO PERSISTENCE v0.1 — Local SQLite validation
Status: LAB_ONLY / STORAGE_BOUNDARY_TESTED / EXTERNAL_ANCHOR_PENDING / NO_GO_PRODUCTION.

## Reproducible sources
- Integrated engine pinned commit dcc527068d712d05e3e94ccc794a09062a0d93f4, blob b67234a535c17f3567c1372818cc2286615f4cdd. Recovered via connector and 93/93 original controls re-executed (70 regression + 23 integration).
- Exact synthetic engine output: engine-output.synthetic.json, blob 9c01607f83417c832b18724bda3db4580558e098, 2873 bytes, SHA256 1a44a711bb91e6cd8c08430ce397c354418ff3e454a7cf41c916795108165d9e. Exported from integrated example and local Git blob matched.
- zero_store.py blob 90c89eb17edf7c487ef3913286884a374e03ce29, SHA256 8e158fbc5531178a9e350e0032457acc1823a32d75507b409822acbb371905b5.
- test_zero_store.py blob c9cc9ce9463010d50afecb81bf27b98c3822b148, SHA256 a7c7607516e959befcd53ea97ebcb7e0eb586825ac20c04c2cf4f650c1634dcd.
- Both Python files written and read back via connector; remote Git blob matched tested local file exactly.

## Execution evidence
Python 3.13.5, local temporary SQLite databases, WAL, synchronous FULL, BEGIN IMMEDIATE. Command: python -m unittest -v test_zero_store. Final run: Ran 16 tests in 1.934s; OK. Fifteen controls plus one intentional reproduction of unresolved joint rollback. Initial run passed but emitted resource/fork warnings; final tests changed to spawn and closed backup/test connections; rerun clean.
Tests: exact engine payload reopen, repeated append, stale writer, missing anchor, missing store, no rebootstrap, production rejection, flag cannot skip, dispatch rejection, journal hash tampering, old backup/current anchor, old backup/old anchor limitation, two independent processes, abrupt exit before commit (73), abrupt exit after commit (74), second revision chain.
Two competing processes with same expected anchor: one COMMITTED_AWAITING_EXTERNAL_ANCHOR, one ANCHOR_MISMATCH. After process death before commit, old head remains readable. After death after commit, old anchor is rejected; no automatic recovery or replay. Backup of genesis plus current anchor is rejected; backup of genesis plus old anchor is accepted, demonstrating remaining limitation. No external effects in tests.

## Design and limits
Journal chains revision, instance, parent, canonical payload and SHA256. Read requires exact externally supplied anchor, including instance, revision and head. Anchor is a fixture supplied by caller, not an actual trusted independent service. Returned candidate anchor must not be blindly adopted after an uncertain commit. No authenticated monotonic reference, distributed transaction, remote durability, automatic recovery, or exactly-once effect. Store checks inert envelope and checkpoint hash reference, not full semantic integrity or source identity, and does not recompute the engine's original checkpoint digest. Bound 1000 revisions and 512 KiB per payload; full scan not optimized for production. A historical payload can be appended as a new revision if a current anchor is supplied: no monotonic source/event validation at this boundary. Next step: independently verify source chronology and compare candidate architectures for external anchor, avoid introducing production writers. Raw SQLite/parser exceptions not fully classified; no actual power loss tested.

Local direct GitHub download failed DNS, so this is fixture-boundary integration, not a single process executing JS engine and SQLite end to end. No GitHub Actions workflow installed, no task activation, no SEQTIK write, no schedule or permissions change. No ZIP or private archive certified. Production remains NO_GO.
