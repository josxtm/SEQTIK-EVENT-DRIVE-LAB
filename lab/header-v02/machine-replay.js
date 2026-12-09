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
 const canonical=x=>x===null||typeof x!=="object"?JSON.stringify(x):Array.isArray(x)?"["+x.map(canonical).join(",")+"]":"{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canonical(x[k])).join(",")+"}";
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
  if(!exact(s,keys)||s.schema_version!=="lab-v2"||!id(s.event_id)||!id(s.correlation_id)||!policy.correlations.includes(s.correlation_id)||!(s.prev_event_id===null||id(s.prev_event_id))||!Number.isSafeInteger(s.hop)||s.hop<1||!time(s.timestamp_utc)||Math.abs(Date.parse(s.timestamp_utc)-Date.parse(r.created))>300000||!roles.includes(s.from_agent)||!roles.includes(s.to_agent)||!Array.isArray(policy.roleAccounts[s.from_agent])||!policy.roleAccounts[s.from_agent].includes(r.authorId)||!["HANDOFF","ACK","NOOP","BLOCKED","CLOSE"].includes(s.action)||typeof s.state!=="string"){reject("SCHEMA_OR_ROLE");continue}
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
 const canonical=x=>x===null||typeof x!=="object"?JSON.stringify(x):Array.isArray(x)?"["+x.map(canonical).join(",")+"]":"{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canonical(x[k])).join(",")+"}";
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
