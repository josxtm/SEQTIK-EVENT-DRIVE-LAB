const validUtc=s=>typeof s==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s.replace("Z",".000Z");
const canonical=x=>x===null||typeof x!=="object"?JSON.stringify(x):Array.isArray(x)?"["+x.map(canonical).join(",")+"]":"{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canonical(x[k])).join(",")+"}";
// ZERO integrated lab v0.2; refactored audited source, no network or writes.
const STATE=(()=>{const module={exports:{}};
// ZERO STATE v0.1 — offline only; no external calls or authority.
function zeroState(a,b,previous=null){
  // Read-only projection. Neither a hash nor a claimed role conveys authority.
  const fail=reason=>({schema:"zero-state-v0.1",status:"REVIEW_REQUIRED",reason,authority:"NONE",dispatch:false,checkpoint:null});
  const validTime=s=>typeof s==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s.replace("Z",".000Z");

  const parse=c=>{
    const f={},duplicates=[];for(const line of c.body.replace(/\r\n/g,"\n").split("\n")){const m=/^([A-Z][A-Z_]{1,24}):[ \t]*(.*)$/.exec(line);if(!m)break;if(Object.prototype.hasOwnProperty.call(f,m[1]))duplicates.push(m[1]);else f[m[1]]=m[2].trim()}
    const role=f.FROM||"",type=f.TYPE||"",logical=/^[A-Za-z0-9._:-]{1,128}$/.test(f.ID||"")?f.ID:null;
    const task=/^F\d{2}-[ABCDH]\b/.exec(f.TASK||"")?.[0]||null;
    const knownRoles={"DIRECCION":5718144,"DOTJOS":5718144,"DOTJAV":365654905,"CODEXJAV":365654905};
    const roleMatch=Object.prototype.hasOwnProperty.call(knownRoles,role)&&knownRoles[role]===c.author;
    const knownType=["REQUEST","ACK","PROGRESS","BLOCKER","HANDOFF","REVIEW","RESULT","DECISION","STATUS","DELIVERY","SCHEDULE"].includes(type);
    const complete=["ID","FROM","TO","TYPE","TASK","STATE","EVIDENCE","ACTION","LIMITS"].every(k=>!!f[k]);
    return {logical,role:roleMatch?role:null,type:knownType?type:"UNKNOWN",task,review:!logical||!roleMatch||!knownType||!complete||duplicates.length>0};
  };
  function normalize(s){
    if(!s||s.scope!=="LAB_REPLAY"||s.complete!==true||!Array.isArray(s.comments)||s.comments.length>500||!/^[a-f0-9]{40}$/.test(s.planBlob||"")||typeof s.planText!=="string"||!s.planText.length||s.planText.length>500000)throw Error("SCOPE_OR_INPUT");
    const seen=new Set(),list=[];
    for(const c of s.comments){if(!Number.isSafeInteger(c.id)||c.id<=0||seen.has(c.id)||!Number.isSafeInteger(c.author)||c.author<=0||!validTime(c.created)||!validTime(c.updated)||c.updated<c.created||typeof c.body!=="string"||c.body.length>65536)throw Error("BAD_RECORD");seen.add(c.id);list.push({...c,parsed:parse(c),hash:sha(c.body)})}
    list.sort((x,y)=>x.id-y.id);
    return {planBlob:s.planBlob,planHash:sha(s.planText),records:list};
  }
  try{
    if(sha("")!=="e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"||sha("abc")!=="ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")return fail("HASH_SELFTEST");
    const x=normalize(a),y=normalize(b);
    if(JSON.stringify(x)!==JSON.stringify(y))return fail("UNSTABLE_SNAPSHOT");
    const index=x.records.map(c=>({id:c.id,author:c.author,created:c.created,updated:c.updated,hash:c.hash,logical:c.parsed.logical}));
    const cp={schema:"zero-checkpoint-v0.1",scope:"LAB_REPLAY",planBlob:x.planBlob,planHash:x.planHash,index};
    const checkpoint={...cp,digest:sha(JSON.stringify(cp))};
    const old=new Map();let planChanged=true;
    if(previous!==null){
      const {digest,...body}=previous;
      if(body.schema!==cp.schema||body.scope!==cp.scope||!Array.isArray(body.index)||body.index.length>500||!/^[a-f0-9]{40}$/.test(body.planBlob||"")||!/^[a-f0-9]{64}$/.test(body.planHash||"")||digest!==sha(JSON.stringify(body)))return fail("INVALID_CHECKPOINT");
      for(const row of body.index){if(!Number.isSafeInteger(row.id)||row.id<=0||old.has(row.id)||!Number.isSafeInteger(row.author)||row.author<=0||!validTime(row.created)||!validTime(row.updated)||row.updated<row.created||!/^[a-f0-9]{64}$/.test(row.hash||"")||!(row.logical===null||typeof row.logical==="string"))return fail("INVALID_CHECKPOINT_ROW");old.set(row.id,row)}
      planChanged=body.planBlob!==cp.planBlob||body.planHash!==cp.planHash;
    }
    const ids=new Map(index.map(c=>[c.id,c]));
    const absent=[...old.keys()].filter(k=>!ids.has(k));
    if(absent.length)return {...fail("MISSING_PREVIOUS_RECORD"),absent};
    const logical=new Map();for(const c of index){if(c.logical){if(!logical.has(c.logical))logical.set(c.logical,[]);logical.get(c.logical).push(c.id)}}
    const collisions=[...logical.values()].filter(v=>v.length>1);
    const changes=[];let reviewCount=0;
    for(const c of x.records){const p=old.get(c.id);if(p&&(p.author!==c.author||p.created!==c.created||p.updated>c.updated))return fail("IDENTITY_OR_VERSION_REGRESSION");if(c.parsed.review)reviewCount++;if(!p||p.hash!==c.hash||p.updated!==c.updated){changes.push({id:c.id,kind:p?"CHANGED":"ADDED",role:c.parsed.role,type:c.parsed.type,task:c.parsed.task,review:c.parsed.review||!!p})}}
    const status=collisions.length?"REVIEW_REQUIRED":!previous?"INITIAL_REVIEW":planChanged||changes.length?"DELTA_REVIEW":"UNCHANGED_RECHECK";
    return {schema:"zero-state-v0.1",scope:"LAB_REPLAY",status,authority:"NONE",dispatch:false,requires_source_verification:true,planChanged,planBlob:x.planBlob,total:x.records.length,reviewCount,collisions,changes,checkpoint:collisions.length?null:checkpoint};
  }catch(e){return fail(["SCOPE_OR_INPUT","BAD_RECORD"].includes(e.message)?e.message:"PROCESSING_ERROR")}
}

function runTests(z){
 const t="2026-12-09T21:00:00Z",b="ID: LAB-1\nFROM: DIRECCION\nTO: DOTJOS\nTYPE: REVIEW\nTASK: F03-D\nSTATE: READY\nEVIDENCE: synthetic\nACTION: none\nLIMITS: synthetic";
 const c={id:1,author:5718144,created:t,updated:t,body:b},s={scope:"LAB_REPLAY",complete:true,planBlob:"a".repeat(40),planText:"synthetic plan",comments:[c]};
 const clone=x=>JSON.parse(JSON.stringify(x));const q=z(s,s);const results=[];const test=(name,ok)=>results.push({name,pass:!!ok});
 test("initial observation",q.status==="INITIAL_REVIEW"&&q.checkpoint&&q.changes.length===1);
 test("no authority",q.authority==="NONE"&&q.dispatch===false&&q.requires_source_verification);
 test("unchanged",z(s,s,q.checkpoint).status==="UNCHANGED_RECHECK");
 const add=clone(s);add.comments.push({...c,id:2,body:b.replace("LAB-1","LAB-2")});const d=z(add,add,q.checkpoint);
 test("added ref",d.changes.length===1&&d.changes[0].id===2);
 const rev=clone(add);rev.comments.reverse();test("ordering",z(add,rev).status==="INITIAL_REVIEW");
 const ed=clone(s);ed.comments[0].body+="\nextra";test("edit same timestamp",z(ed,ed,q.checkpoint).changes[0]?.kind==="CHANGED");
 test("unstable",z(s,ed).reason==="UNSTABLE_SNAPSHOT");
 const lost=clone(s);lost.comments=[];test("missing",z(lost,lost,q.checkpoint).reason==="MISSING_PREVIOUS_RECORD");
 const scope=clone(s);scope.scope="PRODUCTION";test("wrong scope",z(scope,scope).reason==="SCOPE_OR_INPUT");
 const incomplete=clone(s);incomplete.complete=false;test("incomplete",z(incomplete,incomplete).reason==="SCOPE_OR_INPUT");
 const dup=clone(s);dup.comments.push(c);test("physical duplicate",z(dup,dup).reason==="BAD_RECORD");
 const logical=clone(s);logical.comments.push({...c,id:2});test("logical collision",z(logical,logical).collisions?.length===1&&z(logical,logical).checkpoint===null);
 const actor=clone(s);actor.comments[0].author=123;test("actor regression",z(actor,actor,q.checkpoint).reason==="IDENTITY_OR_VERSION_REGRESSION");
 test("unrecognized author observation",z(actor,actor).changes[0]?.review===true);
 const plan=clone(s);plan.planBlob="b".repeat(40);test("plan change",z(plan,plan,q.checkpoint).planChanged&&z(plan,plan,q.checkpoint).status==="DELTA_REVIEW");
 const bad=clone(q.checkpoint);bad.index[0].hash="0".repeat(64);test("corrupt cursor",z(s,s,bad).reason==="INVALID_CHECKPOINT");
 const malformed=clone(s);malformed.comments[0].body="unstructured";test("unknown message",z(malformed,malformed).changes[0]?.review===true);
 const late=clone(s);late.comments[0].updated="2026-12-09T21:00:01Z";const l=z(late,late);test("timestamp rollback",z(s,s,l.checkpoint).reason==="IDENTITY_OR_VERSION_REGRESSION");
 return results;
}

if(typeof module!=="undefined") module.exports={zeroState,runTests};

return module.exports;})();
const ECO=(()=>{const module={exports:{}};
// Offline advisory policy only. Caller assertions are not authorization.
function ecoDecision(state,checks={}){
 const out=(mode,reason)=>({schema:"zero-eco-v0.1",scope:"LAB_REPLAY",mode,reason,authority:"NONE",dispatch:false,skipScheduledRun:false,report:true});
 if(!state||state.scope!=="LAB_REPLAY"||state.authority!=="NONE"||state.dispatch!==false||state.schema!=="zero-state-v0.1")return out("STOP","SCOPE_OR_AUTHORITY");
 if(checks.uncertainWrite===true||checks.criticalBlocker===true)return out("CRITICAL","RECONCILE_OR_ESCALATE");
 if(state.status==="REVIEW_REQUIRED")return out("ACTIVE","REVIEW_REQUIRED");
 if(!["INITIAL_REVIEW","DELTA_REVIEW","UNCHANGED_RECHECK"].includes(state.status)||!Array.isArray(state.changes)||typeof state.planChanged!=="boolean"||!Array.isArray(state.collisions)||state.collisions.length)return out("ACTIVE","INVALID_OR_CONFLICTING_STATE");
 if(state.status!=="UNCHANGED_RECHECK"||state.changes.length||state.planChanged)return out("ACTIVE","NEW_OR_CHANGED_SOURCE");
 const required=["sourceFresh","paginationVerified","planVerified","roleDependenciesVerified","evidenceVerified","priorReviewsReconciled","noWorkDue","noUnresolvedDecision","noUncertainWrite","noActiveConflict"];
 if(required.some(k=>checks[k]!==true))return out("ACTIVE","REQUIRED_CHECKS_NOT_ESTABLISHED");
 return {...out("ECO_CANDIDATE","CALLER_ASSERTED_NO_WORK"),unverifiedCallerAssertions:true};
}

function testEco(fn){
 const state={schema:"zero-state-v0.1",scope:"LAB_REPLAY",authority:"NONE",dispatch:false,status:"UNCHANGED_RECHECK",changes:[],planChanged:false,collisions:[]};
 const ok={sourceFresh:true,paginationVerified:true,planVerified:true,roleDependenciesVerified:true,evidenceVerified:true,priorReviewsReconciled:true,noWorkDue:true,noUnresolvedDecision:true,noUncertainWrite:true,noActiveConflict:true};
 const cases=[["verified no work",state,ok,"ECO_CANDIDATE"],["no checks",state,{},"ACTIVE"],["new source",{...state,status:"DELTA_REVIEW",changes:[{id:1}]},ok,"ACTIVE"],["plan change",{...state,planChanged:true},ok,"ACTIVE"],["changed source inconsistent",{...state,changes:[{id:1}]},ok,"ACTIVE"],["review required",{...state,status:"REVIEW_REQUIRED"},ok,"ACTIVE"],["collision",{...state,collisions:[[1,2]]},ok,"ACTIVE"],["production",{...state,scope:"PRODUCTION"},ok,"STOP"],["authority",{...state,authority:"GO"},ok,"STOP"],["dispatch",{...state,dispatch:true},ok,"STOP"],["critical",state,{...ok,criticalBlocker:true},"CRITICAL"],["uncertain write",state,{...ok,uncertainWrite:true},"CRITICAL"],["invalid state",{...state,changes:null},ok,"ACTIVE"]];
 for(const k of Object.keys(ok))cases.push(["missing "+k,state,{...ok,[k]:undefined},"ACTIVE"]);
 return cases.map(([name,s,c,want])=>{const r=fn(s,c);return {name,expected:want,actual:r.mode,pass:r.mode===want&&r.authority==="NONE"&&!r.dispatch&&!r.skipScheduledRun&&r.report===true}});
}

if(typeof module!=="undefined") module.exports={ecoDecision,testEco};

return module.exports;})();
const HEADER=(()=>{const module={exports:{}};
// ZERO HEADER lab-v2: pure synthetic observer; no dispatch, writes, or network.
function machineReplay(records,policy){
 const result=(status,reason,extra={})=>({status,reason,scope:"LAB_REPLAY",authority:"NONE",dispatch:false,...extra});
 const roles=["DIRECCION","CODEXJAV","DOTJAV","DOTJOS","ALMACEN_CENTRAL"];
 const transitions={
 "NEW_TASK|DIRECCION|CODEXJAV|HANDOFF":"READY_FOR_DEV",
 "READY_FOR_DEV|CODEXJAV|DOTJAV|HANDOFF":"READY_FOR_VERIFY",
 "READY_FOR_VERIFY|DOTJAV|CODEXJAV|HANDOFF":"CHANGES_REQUIRED",
 "CHANGES_REQUIRED|CODEXJAV|DOTJAV|HANDOFF":"READY_FOR_VERIFY",
 "READY_FOR_VERIFY|DOTJAV|DOTJOS|HANDOFF":"READY_FOR_AUDIT",
 "READY_FOR_AUDIT|DOTJOS|CODEXJAV|HANDOFF":"CHANGES_REQUIRED",
 "READY_FOR_AUDIT|DOTJOS|ALMACEN_CENTRAL|HANDOFF":"READY_FOR_ARCHIVE",
 "READY_FOR_ARCHIVE|ALMACEN_CENTRAL|DIRECCION|HANDOFF":"ARCHIVE_REPORTED",
 "ARCHIVE_REPORTED|DIRECCION|DIRECCION|CLOSE":"CLOSED_OBSERVED"};
 const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,80}$/.test(x);
 const exact=(obj,keys)=>obj!==null&&typeof obj==="object"&&!Array.isArray(obj)&&Object.keys(obj).sort().join("|")===keys.slice().sort().join("|");
 const time=x=>typeof x==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x.replace("Z",".000Z");
 if(!policy||policy.scope!=="LAB_REPLAY"||policy.repo!=="josxtm/SEQTIK-EVENT-DRIVE-LAB"||policy.repoId!==1490474731||policy.issueId!==6906338941||policy.issueNumber!==1||policy.maxHops!==12||!Array.isArray(policy.correlations)||policy.correlations.some(x=>!id(x))||!policy.roleAccounts||!Array.isArray(records)||records.length>200)return result("STOP","SCOPE_OR_INPUT");
 const seen=new Map(),physical=new Set(),tasks=new Map(),decisions=[];
 const header="<!-- EVENT_DRIVE_ZERO:lab-v2\n",marker="<!-- EVENT_DRIVE_ZERO:";
 const keys=["schema_version","event_id","correlation_id","prev_event_id","hop","timestamp_utc","from_agent","to_agent","action","state","artifact"];
 const artifactKeys=["repo","commit_sha","evidence_path","payload_sha256"];
 for(const r of records){
  const reject=(reason)=>decisions.push({commentId:r?.id??null,decision:"REVIEW_REQUIRED",reason});
  if(!r||r.repo!==policy.repo||r.repoId!==policy.repoId||r.issueId!==policy.issueId||r.issueNumber!==policy.issueNumber||r.isPR!==false||r.event!=="created"||r.authorType!=="User"||!Number.isSafeInteger(r.id)||r.id<=0||!Number.isSafeInteger(r.authorId)||!time(r.created)||r.updated!==r.created||typeof r.body!=="string"||r.body.length>32768){reject("ORIGIN_OR_VERSION");continue}
  if(physical.has(r.id)){reject("PHYSICAL_ID_REPEATED");continue}physical.add(r.id);
  if(!r.body.startsWith(header)){reject("LEGACY_OR_UNRECOGNIZED");continue}
  const end=r.body.indexOf("\n-->",header.length);
  if(end<0||r.body.indexOf(marker,header.length)!==-1||end-header.length>8192){reject("HEADER_BOUNDARY");continue}
  const raw=r.body.slice(header.length,end);let s;
  try{s=JSON.parse(raw);if(canonical(s)!==raw)throw Error("noncanonical")}catch(e){reject("JSON_NOT_CANONICAL");continue}
  if(!exact(s,keys)||s.schema_version!=="lab-v2"||!id(s.event_id)||!id(s.correlation_id)||!policy.correlations.includes(s.correlation_id)||!(s.prev_event_id===null||id(s.prev_event_id))||!Number.isSafeInteger(s.hop)||s.hop<1||!time(s.timestamp_utc)||(Date.parse(r.created)-Date.parse(s.timestamp_utc)>300000||Date.parse(s.timestamp_utc)-Date.parse(r.created)>5000)||!roles.includes(s.from_agent)||!roles.includes(s.to_agent)||!Array.isArray(policy.roleAccounts[s.from_agent])||!policy.roleAccounts[s.from_agent].includes(r.authorId)||!["HANDOFF","ACK","NOOP","BLOCKED","CLOSE"].includes(s.action)||typeof s.state!=="string"){reject("SCHEMA_OR_ROLE");continue}
  const a=s.artifact;
  if(!exact(a,artifactKeys)||a.repo!==policy.repo||!/^[a-f0-9]{40}$/.test(a.commit_sha||"")||!/^[a-f0-9]{64}$/.test(a.payload_sha256||"")||typeof a.evidence_path!=="string"||!/^lab\/[A-Za-z0-9_./-]{1,160}$/.test(a.evidence_path)||a.evidence_path.split("/").some(x=>!x||x==="."||x==="..")){reject("ARTIFACT_PIN");continue}
  const prior=seen.get(s.event_id);
  if(prior){if(prior===raw)decisions.push({commentId:r.id,decision:"DUPLICATE_OBSERVED",reason:"EXACT_EVENT_REPLAY"});else reject("EVENT_ID_CONFLICT");continue}
  seen.set(s.event_id,raw);
  const old=tasks.get(s.correlation_id)||{state:"NEW_TASK",next:"DIRECCION",hop:0,last:null};
  if(old.state==="CLOSED_OBSERVED"){reject("TERMINAL");continue}
  if(s.action==="ACK"||s.action==="NOOP"){decisions.push({commentId:r.id,decision:"PASSIVE_OBSERVATION",reason:"NO_TRANSITION"});continue}
  if(old.state==="BLOCKED"){reject("BLOCKED_REQUIRES_MANUAL_REVIEW");continue}
  if(s.prev_event_id!==old.last||s.hop!==old.hop+1){reject("PREDECESSOR_OR_SEQUENCE");continue}
  if(s.hop>policy.maxHops){reject("LOOP_BUDGET");continue}
  if(s.from_agent!==old.next){reject("OUT_OF_TURN");continue}
  const expected=s.action==="BLOCKED"&&s.to_agent==="DIRECCION"?"BLOCKED":transitions[[old.state,s.from_agent,s.to_agent,s.action].join("|")];
  if(!expected||expected!==s.state){reject("TRANSITION");continue}
  tasks.set(s.correlation_id,{state:s.state,next:s.to_agent,hop:s.hop,last:s.event_id,artifact:s.artifact,evidenceVerified:false,roleIdentityVerified:false});
  decisions.push({commentId:r.id,decision:"TRANSITION_OBSERVED",reason:"ADVISORY_ONLY"});
 }
 const hasReview=decisions.some(d=>d.decision==="REVIEW_REQUIRED");
 const taskView=[...tasks].sort((a,b)=>a[0].localeCompare(b[0])).map(([correlation_id,x])=>({correlation_id,...x}));
 return result(hasReview?"REVIEW_REQUIRED":"OBSERVATION_ONLY",hasReview?"UNRESOLVED_INPUT":"NO_EXECUTION_AUTHORITY",{decisions,tasks:taskView,labelsWritable:false,skipScheduledRun:false});
}

function fixtures(){
 const repo="josxtm/SEQTIK-EVENT-DRIVE-LAB",t="2026-12-09T22:15:00Z";
 const policy={scope:"LAB_REPLAY",repo,repoId:1490474731,issueId:6906338941,issueNumber:1,maxHops:12,correlations:["LAB-A","LAB-B"],roleAccounts:{DIRECCION:[101],CODEXJAV:[102],DOTJAV:[102],DOTJOS:[101],ALMACEN_CENTRAL:[103]}};
 const mk=(i,patch={},meta={})=>{
 const s={schema_version:"lab-v2",event_id:"EV-"+i,correlation_id:"LAB-A",prev_event_id:i===1?null:"EV-"+(i-1),hop:i,timestamp_utc:t,from_agent:"DIRECCION",to_agent:"CODEXJAV",action:"HANDOFF",state:"READY_FOR_DEV",artifact:{repo,commit_sha:"a".repeat(40),payload_sha256:"b".repeat(64),evidence_path:"lab/synthetic.txt"},...patch};
 return {repo,repoId:1490474731,issueId:6906338941,issueNumber:1,isPR:false,event:"created",authorType:"User",id:i,authorId:policy.roleAccounts[s.from_agent]?.[0]??999,created:t,updated:t,body:"<!-- EVENT_DRIVE_ZERO:lab-v2\n"+canonical(s)+"\n-->\n\nHuman audit text (not authoritative).",...meta}
 };
 const a=mk(1),b=mk(2,{from_agent:"CODEXJAV",to_agent:"DOTJAV",state:"READY_FOR_VERIFY"}),c=mk(3,{from_agent:"DOTJAV",to_agent:"DOTJOS",state:"READY_FOR_AUDIT"}),d=mk(4,{from_agent:"DOTJOS",to_agent:"ALMACEN_CENTRAL",state:"READY_FOR_ARCHIVE"}),e=mk(5,{from_agent:"ALMACEN_CENTRAL",to_agent:"DIRECCION",state:"ARCHIVE_REPORTED"}),f=mk(6,{from_agent:"DIRECCION",to_agent:"DIRECCION",action:"CLOSE",state:"CLOSED_OBSERVED"});
 return {policy,mk,a,b,c,d,e,f};
}

function testReplay(fn){
 const {policy:p,mk,a,b,c,d,e,f}=fixtures(),tests=[];
 const check=(name,ok)=>tests.push({name,pass:!!ok});
 const run=(arr,policy=p)=>fn(arr,policy),last=r=>r.decisions?.at(-1)?.reason;
 const good=run([a,b,c,d,e,f]);check("six transitions observed",good.tasks[0]?.state==="CLOSED_OBSERVED"&&good.decisions.every(d=>d.decision==="TRANSITION_OBSERVED"));
 check("no authority",good.authority==="NONE"&&!good.dispatch&&!good.labelsWritable&&!good.skipScheduledRun&&good.tasks[0].evidenceVerified===false);
 check("archive not acceptance",run([a,b,c,d,e]).tasks[0].state==="ARCHIVE_REPORTED");
 check("legacy not silently ignored",last(run([{...a,body:"ID: legacy"}]))==="LEGACY_OR_UNRECOGNIZED");
 check("header must begin",last(run([{...a,body:"prefix\n"+a.body}]))==="LEGACY_OR_UNRECOGNIZED");
 check("duplicate header",last(run([{...a,body:a.body+"\n"+a.body}]))==="HEADER_BOUNDARY");
 check("duplicate JSON key",last(run([{...a,body:a.body.replace('{"action":','{"action":"NOOP","action":')}]))==="JSON_NOT_CANONICAL");
 check("unknown field",last(run([mk(1,{max_hops:999})]))==="SCHEMA_OR_ROLE");
 check("boolean hop",last(run([mk(1,{hop:true})]))==="SCHEMA_OR_ROLE");
 check("abbreviated SHA",last(run([mk(1,{artifact:{repo:p.repo,commit_sha:"abc",payload_sha256:"b".repeat(64),evidence_path:"lab/test"}})]))==="ARTIFACT_PIN");
 check("path traversal",last(run([mk(1,{artifact:{repo:p.repo,commit_sha:"a".repeat(40),payload_sha256:"b".repeat(64),evidence_path:"lab/../test"}})]))==="ARTIFACT_PIN");
 check("wrong repo",last(run([{...a,repo:"other/repo"}]))==="ORIGIN_OR_VERSION");
 check("bot",last(run([{...a,authorType:"Bot"}]))==="ORIGIN_OR_VERSION");
 check("wrong actor",last(run([{...a,authorId:999}]))==="SCHEMA_OR_ROLE");
 check("edited",last(run([{...a,updated:"2026-12-09T22:16:00Z"}]))==="ORIGIN_OR_VERSION");
 check("physical duplicate",last(run([a,a]))==="PHYSICAL_ID_REPEATED");
 check("exact event replay",run([a,{...a,id:9}]).decisions.at(-1).decision==="DUPLICATE_OBSERVED");
 check("same id altered content",last(run([a,mk(9,{event_id:"EV-1",hop:1,state:"WRONG"})]))==="EVENT_ID_CONFLICT");
 check("competing same hop",last(run([a,b,mk(9,{hop:2,prev_event_id:"EV-1",from_agent:"CODEXJAV",to_agent:"DOTJAV",state:"READY_FOR_VERIFY"})]))==="PREDECESSOR_OR_SEQUENCE");
 check("out of turn",last(run([a,mk(2,{from_agent:"DOTJAV",to_agent:"DOTJOS",state:"READY_FOR_AUDIT"})]))==="OUT_OF_TURN");
 check("unauthorized correlation",last(run([mk(1,{correlation_id:"UNKNOWN"})]))==="SCHEMA_OR_ROLE");
 check("invalid transition",last(run([a,mk(2,{from_agent:"CODEXJAV",to_agent:"DOTJOS",state:"READY_FOR_AUDIT"})]))==="TRANSITION");
 const block=mk(2,{from_agent:"CODEXJAV",to_agent:"DIRECCION",action:"BLOCKED",state:"BLOCKED"});
 check("block observes only",run([a,block]).tasks[0]?.state==="BLOCKED");
 check("blocked no automatic resume",last(run([a,block,mk(3)]))==="BLOCKED_REQUIRES_MANUAL_REVIEW");
 check("passive no advance",run([a,mk(9,{action:"ACK",from_agent:"CODEXJAV",to_agent:"DIRECCION"}),b]).tasks[0]?.hop===2);
 check("terminal",last(run([a,b,c,d,e,f,mk(7)]))==="TERMINAL");
 check("parallel correlations",run([a,mk(8,{correlation_id:"LAB-B",hop:1,prev_event_id:null})]).tasks.length===2);
 const loop=[a,b];for(let i=3;i<=13;i++)loop.push(mk(i,i%2?{from_agent:"DOTJAV",to_agent:"CODEXJAV",state:"CHANGES_REQUIRED"}:{from_agent:"CODEXJAV",to_agent:"DOTJAV",state:"READY_FOR_VERIFY"}));
 check("fixed budget",last(run(loop))==="LOOP_BUDGET");
 check("production scope blocked",run([a],{...p,scope:"PRODUCTION"}).status==="STOP");
 return tests;
}

if(typeof module!=='undefined') module.exports={machineReplay,fixtures,testReplay};

return module.exports;})();

function sha(s){
    const bytes=Array.from(unescape(encodeURIComponent(s)),c=>c.charCodeAt(0)),bits=bytes.length*8;
    bytes.push(128);while(bytes.length%64!==56)bytes.push(0);
    for(let i=7;i>=0;i--)bytes.push(Math.floor(bits/Math.pow(256,i))&255);
    const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    let h=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];const rr=(x,n)=>(x>>>n)|(x<<(32-n));
    for(let off=0;off<bytes.length;off+=64){const w=[];for(let i=0;i<16;i++){const j=off+4*i;w[i]=(bytes[j]<<24)|(bytes[j+1]<<16)|(bytes[j+2]<<8)|bytes[j+3]}for(let i=16;i<64;i++){const x=w[i-15],y=w[i-2];w[i]=(w[i-16]+(rr(x,7)^rr(x,18)^(x>>>3))+w[i-7]+(rr(y,17)^rr(y,19)^(y>>>10)))|0}let [A,B,C,D,E,F,G,H]=h;for(let i=0;i<64;i++){const t1=(H+(rr(E,6)^rr(E,11)^rr(E,25))+((E&F)^(~E&G))+K[i]+w[i])|0,t2=((rr(A,2)^rr(A,13)^rr(A,22))+((A&B)^(A&C)^(B&C)))|0;H=G;G=F;F=E;E=(D+t1)|0;D=C;C=B;B=A;A=(t1+t2)|0}h=h.map((x,i)=>(x+[A,B,C,D,E,F,G,H][i])|0)}
    return h.map(x=>(x>>>0).toString(16).padStart(8,"0")).join("");
  }
function integrated(input,deps){
 const roles=["DIRECCION","CODEXJAV","DOTJAV","DOTJOS","ALMACEN_CENTRAL"];
 const base={schema:"zero-integrated-lab-v0.1",scope:"LAB_REPLAY",authority:"NONE",dispatch:false,labelsWritable:false,skipScheduledRun:false,modelInvocationAuthorized:false};
 const flags=(reason)=>Object.fromEntries(roles.map(role=>[role,{flag:"REVIEW_REQUIRED",reason,tasks:[],state_hash:null,comparison:"UNKNOWN",maySkip:false}]));
 const stop=(status,reason)=>({...base,status,reason,active_turns:flags(reason),tasks:[],checkpoint:null,eco:{mode:"ACTIVE",reason:"REVIEW_REQUIRED",authority:"NONE",dispatch:false,skipScheduledRun:false}});
 try{
  if(!input||input.scope!=="LAB_REPLAY"||input.synthetic!==true||!input.policy||input.policy.scope!=="LAB_REPLAY"||input.policy.repo!=="josxtm/SEQTIK-EVENT-DRIVE-LAB"||input.policy.repoId!==1490474731||input.policy.issueId!==6906338941||input.policy.issueNumber!==1||input.policy.maxHops!==12)return stop("STOP","SCOPE_OR_POLICY");
  if(deps.sha("")!=="e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"||deps.sha("abc")!=="ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")return stop("STOP","HASH_SELFTEST");
  const normalize=s=>{
   if(!s||s.complete!==true||!Array.isArray(s.records)||s.records.length>200||!/^[a-f0-9]{40}$/.test(s.planBlob||"")||typeof s.planText!=="string"||!s.planText.length||s.planText.length>500000)throw Error("INCOMPLETE_INPUT");
   const ids=new Set();
   for(const r of s.records){if(!r||!Number.isSafeInteger(r.id)||r.id<=0||ids.has(r.id)||!validUtc(r.created)||!validUtc(r.updated)||r.updated<r.created||typeof r.body!=="string"||r.body.length>32768)throw Error("BAD_RECORD");ids.add(r.id);}
   const records=[...s.records].sort((a,b)=>a.id-b.id);
   for(let i=1;i<records.length;i++)if(Date.parse(records[i].created)<Date.parse(records[i-1].created))throw Error("BAD_RECORD");
   return {...s,records};
  };
  const a=normalize(input.a),b=normalize(input.b);
  if(canonical(a)!==canonical(b))return stop("REVIEW_REQUIRED","UNSTABLE_SNAPSHOT");
  const stateInput=s=>({scope:"LAB_REPLAY",complete:s.complete,planBlob:s.planBlob,planText:s.planText,comments:s.records.map(r=>({id:r.id,author:r.authorId,created:r.created,updated:r.updated,body:r.body}))});
  const state=deps.zeroState(stateInput(a),stateInput(b),input.previousCheckpoint??null);
  if(!state.checkpoint||state.status==="REVIEW_REQUIRED")return stop("REVIEW_REQUIRED",state.reason||"STATE_CONFLICT");
  const machine=deps.machineReplay(a.records,input.policy);
  if(machine.status!=="OBSERVATION_ONLY"||machine.authority!=="NONE"||machine.dispatch!==false)return stop("REVIEW_REQUIRED",machine.reason||"HEADER_CONFLICT");
  const policy_hash=deps.sha(canonical(input.policy));
  const snapshot_hash=state.checkpoint.digest;
  const tasks=machine.tasks.map(t=>({...t,state_hash:deps.sha(canonical({scope:base.scope,policy_hash,snapshot_hash,task:t})),authority:"NONE",dispatch:false}));
  const eco=deps.ecoDecision(state,{}); // No caller assertions substitute for verified dependency/identity checks.
  const active_turns=Object.fromEntries(roles.map(role=>{
   const linked=tasks.filter(t=>t.next===role&&t.state!=="CLOSED_OBSERVED");
   const pending=linked.map(t=>({correlation_id:t.correlation_id,state:t.state,state_hash:t.state_hash,last_event_id:t.last}));
   const flag=linked.some(t=>t.state==="BLOCKED")?"BLOCKED_REVIEW":pending.length?"OBSERVED_TASK":"RECHECK_REQUIRED";
   const state_hash=deps.sha(canonical({role,policy_hash,snapshot_hash,flag,pending}));
   const prev=input.lastObservedHashes&&input.lastObservedHashes[role];
   const comparison=typeof prev==="string"&&/^[a-f0-9]{64}$/.test(prev)?(prev===state_hash?"SAME":"CHANGED"):"UNKNOWN";
   return [role,{flag,tasks:pending,state_hash,comparison,maySkip:false,authority:"NONE"}];
  }));
  return {...base,status:state.status,reason:"ADVISORY_ONLY",snapshot_hash,policy_hash,active_turns,tasks,eco,checkpoint:state.checkpoint,delta_count:state.changes.length,source_verification_required:true};
 }catch(e){return stop("REVIEW_REQUIRED",["INCOMPLETE_INPUT","BAD_RECORD"].includes(e.message)?e.message:"PROCESSING_ERROR")}
}
function testIntegrated(run,fixtures){
 const {policy,mk,a,b,c,d,e,f}=fixtures();
 const view=records=>({complete:true,planBlob:"a".repeat(40),planText:"Synthetic plan; no task authorization.",records});
 const input=(records,patch={})=>({scope:"LAB_REPLAY",synthetic:true,policy,a:view(records),b:view(records),...patch});
 const tests=[],check=(name,ok)=>tests.push({name,pass:!!ok});
 const one=run(input([a])),two=run(input([a,b],{previousCheckpoint:one.checkpoint}));
 const saved=Object.fromEntries(Object.entries(one.active_turns).map(([k,v])=>[k,v.state_hash]));
 const repeat=run(input([a],{previousCheckpoint:one.checkpoint,lastObservedHashes:saved}));
 check("initial integrated observation",one.status==="INITIAL_REVIEW"&&one.checkpoint&&one.active_turns.CODEXJAV.flag==="OBSERVED_TASK");
 check("delta from previous cursor",two.status==="DELTA_REVIEW"&&two.delta_count===1&&two.active_turns.DOTJAV.flag==="OBSERVED_TASK");
 check("former recipient must recheck",two.active_turns.CODEXJAV.flag==="RECHECK_REQUIRED"&&two.active_turns.CODEXJAV.maySkip===false);
 check("same hash never suppresses run",repeat.status==="UNCHANGED_RECHECK"&&repeat.active_turns.CODEXJAV.comparison==="SAME"&&!repeat.skipScheduledRun&&repeat.eco.mode==="ACTIVE");
 check("new hash invalidates previous view",run(input([a,b],{lastObservedHashes:saved})).active_turns.CODEXJAV.comparison==="CHANGED");
 check("invalid previous hash unknown",run(input([a],{lastObservedHashes:{CODEXJAV:"bad"}})).active_turns.CODEXJAV.comparison==="UNKNOWN");
 check("independent concurrent task flags",run(input([a,b,mk(9,{correlation_id:"LAB-B",hop:1,prev_event_id:null})])).active_turns.CODEXJAV.tasks.length===1&&run(input([a,b,mk(9,{correlation_id:"LAB-B",hop:1,prev_event_id:null})])).active_turns.DOTJAV.tasks.length===1);
 check("exact repeat observation",run(input([a,{...a,id:9}])).tasks.length===1);
 check("conflict clears advisory flags",run(input([a,mk(9,{event_id:"EV-1",hop:1,state:"WRONG"})])).active_turns.CODEXJAV.flag==="REVIEW_REQUIRED");
 check("legacy cannot silently skip",run(input([a,{...b,body:"ID: legacy"}])).status==="REVIEW_REQUIRED");
 check("missing previous record",run(input([],{previousCheckpoint:one.checkpoint})).reason==="MISSING_PREVIOUS_RECORD");
 check("unstable snapshots",run(input([a],{b:view([a,b])})).reason==="UNSTABLE_SNAPSHOT");
 check("reordered input stable",run(input([a,b],{b:view([b,a])})).status==="INITIAL_REVIEW");
 check("production scope blocked",run(input([a],{scope:"PRODUCTION"})).status==="STOP");
 check("real inputs not admitted",run(input([a],{synthetic:false})).status==="STOP");
 check("wrong scope ID blocked",run(input([a],{policy:{...policy,issueId:1}})).status==="STOP");
 check("incomplete input blocked",run(input([a],{b:{...view([a]),complete:false}})).reason==="INCOMPLETE_INPUT");
 check("physical ID duplicate blocked",run(input([a,a])).reason==="BAD_RECORD");
 check("block requires review",run(input([a,mk(2,{from_agent:"CODEXJAV",to_agent:"DIRECCION",action:"BLOCKED",state:"BLOCKED"})])).active_turns.DIRECCION.flag==="BLOCKED_REVIEW");
 check("closed still not accepted",run(input([a,b,c,d,e,f])).tasks[0].state==="CLOSED_OBSERVED"&&run(input([a,b,c,d,e,f])).active_turns.DIRECCION.flag==="RECHECK_REQUIRED");
 check("empty state not evidence of no work",run(input([])).active_turns.CODEXJAV.flag==="RECHECK_REQUIRED"&&run(input([])).eco.mode==="ACTIVE");
 check("artifacts not verified by hashes alone",two.tasks[0].evidenceVerified===false&&two.tasks[0].roleIdentityVerified===false);
 check("no execution authority", [one,two,repeat,run(input([])),run(input([a],{scope:"PRODUCTION"}))].every(x=>x.authority==="NONE"&&!x.dispatch&&!x.labelsWritable&&!x.skipScheduledRun&&!x.modelInvocationAuthorized));
 return {tests,example:two,repeat,parallel:run(input([a,b,mk(9,{correlation_id:"LAB-B",hop:1,prev_event_id:null})]))};
}
function run(input){return integrated(input,{zeroState:STATE.zeroState,ecoDecision:ECO.ecoDecision,machineReplay:HEADER.machineReplay,sha});}
function runAll(){return {regression:[...STATE.runTests(STATE.zeroState),...ECO.testEco(ECO.ecoDecision),...HEADER.testReplay(HEADER.machineReplay)],integration:testIntegrated(run,HEADER.fixtures)};}
if(typeof module!=='undefined')module.exports={run,runAll};

module.exports.sha=sha;module.exports.fixtures=HEADER.fixtures;module.exports.replay=HEADER.machineReplay;module.exports.eco=ECO.ecoDecision;

function auditTests(deps,prior){
 const {policy,a,b,c,mk}=deps.fixtures();
 const view=records=>({complete:true,planBlob:"a".repeat(40),planText:"Synthetic plan; no task authorization.",records});
 const input=(records,patch={})=>({scope:"LAB_REPLAY",synthetic:true,policy,a:view(records),b:view(records),...patch});
 const tests=[],test=(name,ok)=>tests.push({name,pass:!!ok});
 const reason=x=>deps.replay([x],policy).decisions[0].reason;
 test("future 299s rejected",reason(mk(1,{timestamp_utc:"2026-12-09T22:19:59Z"}))==="SCHEMA_OR_ROLE");
 test("future 5s accepted",reason(mk(1,{timestamp_utc:"2026-12-09T22:15:05Z"}))==="ADVISORY_ONLY");
 test("future 6s rejected",reason(mk(1,{timestamp_utc:"2026-12-09T22:15:06Z"}))==="SCHEMA_OR_ROLE");
 test("past 300s accepted",reason(mk(1,{timestamp_utc:"2026-12-09T22:10:00Z"}))==="ADVISORY_ONLY");
 test("past 301s rejected",reason(mk(1,{timestamp_utc:"2026-12-09T22:09:59Z"}))==="SCHEMA_OR_ROLE");
 const zone={...a,created:"2026-12-09T23:15:00+01:00",updated:"2026-12-09T23:15:00+01:00"};
 test("offset rejected early",deps.run(input([zone])).reason==="BAD_RECORD");
 test("invalid UTC rejected",deps.run(input([{...a,created:"2026-02-30T00:00:00Z",updated:"2026-02-30T00:00:00Z"}])).reason==="BAD_RECORD");
 test("inverted ID chronology rejected",deps.run(input([{...a,created:"2026-12-09T22:15:01Z",updated:"2026-12-09T22:15:01Z"},b])).reason==="BAD_RECORD");
 test("same second uses ID order",deps.run(input([b,a])).status==="INITIAL_REVIEW");
 const state={schema:"zero-state-v0.1",scope:"LAB_REPLAY",authority:"NONE",dispatch:false,status:"UNCHANGED_RECHECK",changes:[],planChanged:false,collisions:[]};
 const checks=Object.fromEntries(["sourceFresh","paginationVerified","planVerified","roleDependenciesVerified","evidenceVerified","priorReviewsReconciled","noWorkDue","noUnresolvedDecision","noUncertainWrite","noActiveConflict"].map(k=>[k,true]));
 const eco=deps.eco(state,checks);
 test("ECO assertions explicitly unverified",eco.mode==="ECO_CANDIDATE"&&eco.unverifiedCallerAssertions===true&&eco.reason==="CALLER_ASSERTED_NO_WORK"&&!eco.skipScheduledRun&&!eco.dispatch);
 test("integrated ECO remains ACTIVE",deps.run(input([a,b])).eco.mode==="ACTIVE");
 test("unchanged valid fixture output",JSON.stringify(deps.run(input([a,b,c])))===JSON.stringify(prior.run(input([a,b,c]))));
 test("SHA known vector",deps.sha("abc")==="ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
 return tests;
}
module.exports.auditTests=auditTests;
