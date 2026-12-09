"""Synthetic ZERO journal. An external trusted anchor is REQUIRED, never created on load."""
import hashlib
import json
import os
import re
import sqlite3
import uuid
from pathlib import Path


class Blocked(Exception):
    pass


def require(ok, reason):
    if not ok:
        raise Blocked(reason)


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(',', ':'), ensure_ascii=False, allow_nan=False)


def digest(value):
    return hashlib.sha256(canonical(value).encode('utf-8')).hexdigest()


def validate(payload):
    require(isinstance(payload, dict), 'PAYLOAD')
    require(payload.get('schema') == 'zero-integrated-lab-v0.1' and payload.get('scope') == 'LAB_REPLAY', 'SCOPE')
    require(payload.get('authority') == 'NONE', 'AUTHORITY')
    for key in ('dispatch', 'labelsWritable', 'skipScheduledRun', 'modelInvocationAuthorized'):
        require(payload.get(key) is False, 'SIDE_EFFECT')
    require(payload.get('status') in ('INITIAL_REVIEW', 'DELTA_REVIEW', 'UNCHANGED_RECHECK'), 'STATUS')
    cp = payload.get('checkpoint')
    require(isinstance(cp, dict) and cp.get('scope') == 'LAB_REPLAY' and cp.get('schema') == 'zero-checkpoint-v0.1', 'CHECKPOINT')
    require(re.fullmatch('[a-f0-9]{64}', str(cp.get('digest'))) and cp['digest'] == payload.get('snapshot_hash'), 'SNAPSHOT')
    roles = {'DIRECCION', 'CODEXJAV', 'DOTJAV', 'DOTJOS', 'ALMACEN_CENTRAL'}
    flags = payload.get('active_turns')
    require(isinstance(flags, dict) and set(flags) == roles, 'FLAGS')
    for v in flags.values():
        require(isinstance(v, dict) and v.get('maySkip') is False and v.get('authority') == 'NONE', 'FLAG_AUTHORITY')
    require(isinstance(payload.get('tasks'), list), 'TASKS')
    for t in payload['tasks']:
        require(isinstance(t, dict) and t.get('authority') == 'NONE' and t.get('dispatch') is False and t.get('evidenceVerified') is False and t.get('roleIdentityVerified') is False, 'TASK_AUTHORITY')
    eco = payload.get('eco')
    require(isinstance(eco, dict) and eco.get('mode') == 'ACTIVE' and eco.get('authority') == 'NONE' and eco.get('dispatch') is False and eco.get('skipScheduledRun') is False, 'ECO')
    body = canonical(payload)
    require(len(body.encode('utf-8')) <= 524288, 'SIZE')
    return body


def connect(path):
    require(Path(path).is_file(), 'MISSING_STORE')
    c = sqlite3.connect(Path(path).resolve().as_uri() + '?mode=rw', uri=True, timeout=3, isolation_level=None)
    c.execute('PRAGMA synchronous=FULL')
    return c


def bootstrap(path):
    # Deliberate new store only; never use as automatic recovery.
    fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    os.close(fd)
    c = connect(path)
    try:
        c.execute('PRAGMA journal_mode=WAL')
        c.execute('BEGIN IMMEDIATE')
        c.execute('CREATE TABLE meta (instance TEXT NOT NULL)')
        c.execute('CREATE TABLE journal (rev INTEGER PRIMARY KEY, parent TEXT NOT NULL, head TEXT NOT NULL, body TEXT NOT NULL)')
        instance = uuid.uuid4().hex
        c.execute('INSERT INTO meta VALUES (?)', (instance,))
        c.commit()
        return {'instance': instance, 'rev': 0, 'head': digest(['ZERO-LAB-GENESIS', instance])}
    finally:
        c.close()


def read_chain(c, anchor):
    rows = c.execute('SELECT instance FROM meta').fetchall()
    require(len(rows) == 1, 'META')
    instance = rows[0][0]
    require(isinstance(instance, str) and re.fullmatch('[a-f0-9]{32}', instance), 'INSTANCE')
    head = digest(['ZERO-LAB-GENESIS', instance])
    rev, last = 0, None
    rows = c.execute('SELECT rev,parent,head,body FROM journal ORDER BY rev LIMIT 1001').fetchall()
    require(len(rows) <= 1000, 'JOURNAL_LIMIT')
    for n, parent, h, body in rows:
        require(n == rev + 1 and parent == head, 'CHAIN')
        value = json.loads(body)
        require(validate(value) == body and h == digest([instance, n, parent, body]), 'INTEGRITY')
        rev, head, last = n, h, value
    current = {'instance': instance, 'rev': rev, 'head': head}
    require(isinstance(anchor, dict) and type(anchor.get('rev')) is int and anchor == current, 'ANCHOR_MISMATCH')
    return current, last


def read(path, anchor):
    c = connect(path)
    try:
        c.execute('BEGIN')
        current, value = read_chain(c, anchor)
        return {'anchor': current, 'payload': value, 'authority': 'NONE', 'dispatch': False}
    finally:
        c.close()


def append(path, anchor, payload, _test_fault=None):
    body = validate(payload)
    c = connect(path)
    try:
        c.execute('BEGIN IMMEDIATE')
        current, last = read_chain(c, anchor)
        if last is not None and canonical(last) == body:
            return {'state': 'UNCHANGED', 'anchor': current, 'authority': 'NONE', 'dispatch': False}
        require(current['rev'] < 1000, 'JOURNAL_LIMIT')
        rev = current['rev'] + 1
        head = digest([current['instance'], rev, current['head'], body])
        c.execute('INSERT INTO journal VALUES (?,?,?,?)', (rev, current['head'], head, body))
        if _test_fault == 'before_commit':
            os._exit(73)
        c.commit()
        if _test_fault == 'after_commit':
            os._exit(74)
        return {'state': 'COMMITTED_AWAITING_EXTERNAL_ANCHOR', 'anchor': {'instance': current['instance'], 'rev': rev, 'head': head}, 'authority': 'NONE', 'dispatch': False}
    finally:
        c.close()
