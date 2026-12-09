"""LAB-only recovery. No network, agent execution, or automatic remote writes."""
import hashlib
import json
import os
import re
from datetime import datetime
from zero_store import Blocked, require, canonical, digest, validate, connect, bootstrap, read_chain


def hexstr(v, n):
    return isinstance(v, str) and re.fullmatch('[a-f0-9]{%d}' % n, v) is not None


def utc(v):
    return isinstance(v, str) and datetime.strptime(v, '%Y-%m-%dT%H:%M:%SZ').strftime('%Y-%m-%dT%H:%M:%SZ') == v


def checkpoint(p):
    validate(p)
    cp = p['checkpoint']
    require(set(cp) == {'schema','scope','planBlob','planHash','index','digest'}, 'CHECKPOINT_KEYS')
    require(hexstr(cp['planBlob'],40) and hexstr(cp['planHash'],64) and hexstr(p.get('policy_hash'),64), 'PINS')
    rows = cp['index']
    require(isinstance(rows,list) and len(rows) <= 200, 'INDEX')
    ordered = []
    last_id = 0
    last_time = ''
    logical = set()
    for r in rows:
        require(isinstance(r,dict) and set(r)=={'id','author','created','updated','hash','logical'}, 'ROW_KEYS')
        require(type(r['id']) is int and last_id < r['id'] <= 2**53-1 and type(r['author']) is int and 0 < r['author'] <= 2**53-1, 'ROW_ID')
        require(utc(r['created']) and r['updated']==r['created'] and r['created']>=last_time, 'ROW_VERSION')
        require(hexstr(r['hash'],64), 'ROW_HASH')
        v = r['logical']
        require(v is None or (isinstance(v,str) and re.fullmatch('[A-Za-z0-9._:-]{1,128}',v) and v not in logical), 'LOGICAL_ID')
        if v is not None: logical.add(v)
        ordered.append({k:r[k] for k in ('id','author','created','updated','hash','logical')})
        last_id,last_time=r['id'],r['created']
    # Match the pinned engine's property order, not Python's sorted canonical JSON.
    raw=json.dumps({'schema':cp['schema'],'scope':cp['scope'],'planBlob':cp['planBlob'],'planHash':cp['planHash'],'index':ordered},separators=(',',':'),ensure_ascii=False)
    require(hashlib.sha256(raw.encode()).hexdigest()==cp['digest'], 'CHECKPOINT_DIGEST')
    return cp


def progression(old,new):
    n=checkpoint(new)
    if old is None: return True
    p=checkpoint(old)
    if canonical(old)==canonical(new): return False
    require(old['policy_hash']==new['policy_hash'] and p['planBlob']==n['planBlob'] and p['planHash']==n['planHash'], 'POLICY_OR_PLAN_CHANGED')
    require(len(n['index'])>len(p['index']) and n['index'][:len(p['index'])]==p['index'], 'SOURCE_NOT_APPEND_ONLY')
    return True


def new_store(path):
    a=bootstrap(path)
    c=connect(path)
    try:
        c.execute('CREATE TABLE pending (slot INTEGER PRIMARY KEY CHECK(slot=1), body TEXT NOT NULL, hash TEXT NOT NULL)')
    finally: c.close()
    return a


def remote_ok(remote):
    require(isinstance(remote,dict) and set(remote)=={'anchor','blob'} and hexstr(remote['blob'],40), 'REMOTE_UNAVAILABLE')
    a=remote['anchor']
    require(isinstance(a,dict) and set(a)=={'instance','rev','head'} and hexstr(a['instance'],32) and type(a['rev']) is int and 0<=a['rev']<=1000 and hexstr(a['head'],64), 'REMOTE_ANCHOR')
    return a


def local(c):
    row=c.execute('SELECT instance FROM meta').fetchall()
    require(len(row)==1,'META')
    instance=row[0][0]
    tail=c.execute('SELECT rev,head FROM journal ORDER BY rev DESC LIMIT 1').fetchone()
    a={'instance':instance,'rev':tail[0] if tail else 0,'head':tail[1] if tail else digest(['ZERO-LAB-GENESIS',instance])}
    _,payload=read_chain(c,a)
    previous=None
    for (body,) in c.execute('SELECT body FROM journal ORDER BY rev'):
        nxt=json.loads(body)
        require(progression(previous,nxt),'REDUNDANT_REVISION')
        previous=nxt
    return a,payload


def intent(c):
    rows=c.execute('SELECT body,hash FROM pending').fetchall()
    require(len(rows)<=1,'PENDING_COUNT')
    if not rows:return None
    body,h=rows[0]; p=json.loads(body)
    require(canonical(p)==body and digest(p)==h,'INTENT_INTEGRITY')
    require(set(p)=={'base','base_blob','target','payload_hash'},'INTENT_KEYS')
    remote_ok({'anchor':p['base'],'blob':p['base_blob']})
    remote_ok({'anchor':p['target'],'blob':p['base_blob']})
    require(p['target']['instance']==p['base']['instance'] and p['target']['rev']==p['base']['rev']+1 and hexstr(p['payload_hash'],64),'INTENT_SEQUENCE')
    return p


def result(state,**kw):
    return dict(state=state,authority='NONE',dispatch=False,mayInvokeModel=False,**kw)


def prepare(path,remote,floor,payload,fault=None):
    base=remote_ok(remote)
    require(floor==base,'FLOOR_MISMATCH')
    c=connect(path)
    try:
        c.execute('BEGIN IMMEDIATE')
        require(intent(c) is None,'UNRESOLVED_INTENT')
        a,old=local(c)
        require(a==base,'LOCAL_REMOTE_MISMATCH')
        if not progression(old,payload):return result('UNCHANGED')
        require(a['rev']<1000,'JOURNAL_LIMIT')
        body=validate(payload); rev=a['rev']+1
        head=digest([a['instance'],rev,a['head'],body]); target=dict(instance=a['instance'],rev=rev,head=head)
        p=dict(base=base,base_blob=remote['blob'],target=target,payload_hash=digest(payload))
        c.execute('INSERT INTO journal VALUES (?,?,?,?)',(rev,a['head'],head,body))
        c.execute('INSERT INTO pending VALUES (1,?,?)',(canonical(p),digest(p)))
        if fault=='before_commit':os._exit(73)
        c.commit()
        if fault=='after_commit':os._exit(74)
        return result('PREPARED',intent=p)
    finally:c.close()


def reconcile_locked(c,remote,floor):
    ra=remote_ok(remote); a,payload=local(c); p=intent(c)
    if p is None:
        require(ra==a and floor==a,'UNALIGNED_WITHOUT_INTENT')
        return result('ALIGNED')
    require(a==p['target'] and digest(payload)==p['payload_hash'],'INTENT_LOCAL_MISMATCH')
    tail=c.execute('SELECT parent FROM journal WHERE rev=?',(a['rev'],)).fetchone()
    require(tail and tail[0]==p['base']['head'],'INTENT_PARENT')
    if ra==p['base'] and floor==p['base'] and remote['blob']==p['base_blob']:
        return result('CAS_CANDIDATE_REQUIRES_APPROVAL',intent=p)
    if ra==p['target']:
        require(remote['blob']!=p['base_blob'],'REMOTE_BLOB_UNCHANGED')
        if floor==p['base']:return result('NEEDS_INDEPENDENT_FLOOR_ADVANCE',intent=p)
        if floor==p['target']:return result('FINALIZE_CANDIDATE',intent=p)
    raise Blocked('UNCERTAIN_OR_DIVERGENT_REMOTE')


def reconcile(path,remote,floor):
    c=connect(path)
    try:
        c.execute('BEGIN')
        return reconcile_locked(c,remote,floor)
    finally:c.close()


def finalize(path,remote,floor):
    c=connect(path)
    try:
        c.execute('BEGIN IMMEDIATE')
        require(reconcile_locked(c,remote,floor)['state']=='FINALIZE_CANDIDATE','NOT_CONFIRMED')
        c.execute('DELETE FROM pending WHERE slot=1')
        c.commit()
        return result('FINALIZED')
    finally:c.close()
