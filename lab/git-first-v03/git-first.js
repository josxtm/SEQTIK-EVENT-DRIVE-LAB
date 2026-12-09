// ZERO GIT-FIRST v0.3: LAB only. New engine pin; no implicit state migration. Expected count and floor must be supplied by independently verified callers; the function cannot authenticate them.
function gitFirst(input,current,floor,deps){
 const base={scope:"LAB_REPLAY",authority:"NONE",dispatch:false,labelsWritable:false,skipScheduledRun:false,modelInvocationAuthorized:false};
 const result=(status,reason,extra={})=>({...base,status,reason,...extra});
 const canonical=x=>x===null||typeof x!=="object"?JSON.stringify(x):Array.isArray(x)?"["+x.map(canonical).join(",")+"]":"{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canonical(x[k])).join(",")+"}";
 const hash=x=>deps.sha(canonical(x));
 const exact=(x,keys)=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).sort().join("|")===keys.slice().sort().join("|");
 const hex=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
 const pin="e8ce5cf540e1fac040f43bfad69680aeb75b8ed1";
 const require=(ok,reason)=>{if(!ok)throw Error(reason)};
 const safe=x=>x&&x.scope==="LAB_REPLAY"&&x.authority==="NONE"&&x.dispatch===false&&x.labelsWritable===false&&x.skipScheduledRun===false&&x.modelInvocationAuthorized===false;
 const view=(a,b)=>deps.run({scope:"LAB_REPLAY",synthetic:true,policy:input.policy,a,b,previousCheckpoint:null});
 const make=(rev,parent,payload)=>{
  const body={schema:"zero-git-first-lab-v0.3",scope:"LAB_REPLAY",authority:"NONE",dispatch:false,labelsWritable:false,skipScheduledRun:false,modelInvocationAuthorized:false,engineBlob:pin,revision:rev,parent,payload};
  return {...body,digest:hash(body)};
 };
 try{
  require(input&&input.scope==="LAB_REPLAY"&&input.synthetic===true,"SCOPE");
  require(input.a&&input.b&&input.a.complete===true&&input.b.complete===true,"INCOMPLETE");
  require(Number.isSafeInteger(input.expectedRecordCount)&&input.expectedRecordCount>=0&&input.expectedRecordCount<=200,"SOURCE_COUNT_UNVERIFIED");
  require(Array.isArray(input.a.records)&&Array.isArray(input.b.records)&&input.a.records.length===input.expectedRecordCount&&input.b.records.length===input.expectedRecordCount,"SOURCE_COUNT_MISMATCH");
  require(deps.sha("abc")==="ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad","HASH_SELFTEST");
  const next=view(input.a,input.b);
  require(safe(next)&&next.status==="INITIAL_REVIEW"&&next.checkpoint&&next.eco.mode==="ACTIVE","ENGINE_REVIEW");
  require(Array.isArray(next.checkpoint.index)&&next.checkpoint.index.length<=200,"INDEX");
  if(current===null){
   require(input.initialize===true&&floor===null,"MISSING_CURRENT");
   const candidate=make(1,null,next);
   return result("INITIAL_CANDIDATE","MANUAL_PUBLICATION_ONLY",{candidate});
  }
  require(input.initialize!==true,"NO_REINITIALIZE");
  require(exact(current,["schema","scope","authority","dispatch","labelsWritable","skipScheduledRun","modelInvocationAuthorized","engineBlob","revision","parent","payload","digest"]),"CURRENT_ENVELOPE_KEYS");
  require(safe(current)&&current.schema==="zero-git-first-lab-v0.3"&&current.engineBlob===pin&&Number.isSafeInteger(current.revision)&&current.revision>=1&&current.revision<10000&&hex(current.digest),"CURRENT_SCHEMA");
  const {digest,...body}=current;
  require(hash(body)===digest,"CURRENT_DIGEST");
  require(exact(floor,["revision","digest"])&&Number.isSafeInteger(floor.revision)&&hex(floor.digest)&&floor.revision===current.revision&&floor.digest===current.digest,"TRUSTED_FLOOR_MISMATCH");
  require(current.revision===1?current.parent===null:hex(current.parent),"PARENT");
  const prev=current.payload;
  require(safe(prev)&&prev.checkpoint&&Array.isArray(prev.checkpoint.index),"CURRENT_PAYLOAD");
  const old=prev.checkpoint.index,now=next.checkpoint.index;
  require(prev.policy_hash===next.policy_hash&&prev.checkpoint.planBlob===next.checkpoint.planBlob&&prev.checkpoint.planHash===next.checkpoint.planHash,"POLICY_OR_PLAN_CHANGED");
  require(now.length>=old.length&&canonical(now.slice(0,old.length))===canonical(old),"SOURCE_NOT_APPEND_ONLY");
  const ids=new Set(old.map(x=>x.id));
  const prefix=s=>({...s,records:s.records.filter(x=>ids.has(x.id))});
  const reproduced=view(prefix(input.a),prefix(input.b));
  require(canonical(reproduced)===canonical(prev),"PREVIOUS_NOT_REPRODUCIBLE");
  if(now.length===old.length){
   require(canonical(next)===canonical(prev),"SAME_SOURCE_DIFFERENT_VIEW");
   return result("UNCHANGED","RECHECK_STILL_REQUIRED");
  }
  return result("ADVANCE_CANDIDATE","MANUAL_CAS_AND_READBACK_REQUIRED",{candidate:make(current.revision+1,current.digest,next)});
 }catch(e){return result("REVIEW_REQUIRED",String(e.message).slice(0,120))}
}

function tests(run,fixtures,sha){
 const {policy,a,b,c,d}=fixtures();
 const view=records=>({complete:true,planBlob:"a".repeat(40),planText:"Synthetic plan; no task authorization.",records});
 const input=(records,patch={})=>({scope:"LAB_REPLAY",synthetic:true,policy,expectedRecordCount:records.length,a:view(records),b:view(records),...patch});
 const init=run(input([a,b],{initialize:true}),null,null),v1=init.candidate;
 const floor=x=>({revision:x.revision,digest:x.digest});
 const next=run(input([a,b,c]),v1,floor(v1)),v2=next.candidate;
 const t=[],check=(name,ok)=>t.push({name,pass:!!ok});
 check("initialize explicitly",init.status==="INITIAL_CANDIDATE"&&v1?.revision===1);
 check("advance actual engine prefix",next.status==="ADVANCE_CANDIDATE"&&v2?.revision===2&&v2.parent===v1.digest&&v2.payload.tasks[0].next==="DOTJOS");
 check("same source no revision",run(input([a,b,c]),v2,floor(v2)).status==="UNCHANGED");
 check("rollback source rejected",run(input([a,b]),v2,floor(v2)).reason==="SOURCE_NOT_APPEND_ONLY");
 check("stale floor rejected",run(input([a,b,c]),v2,floor(v1)).reason==="TRUSTED_FLOOR_MISMATCH");
 check("missing current blocked",run(input([a,b]),null,null).reason==="MISSING_CURRENT");
 check("no reinitialize",run(input([a,b],{initialize:true}),v1,floor(v1)).reason==="NO_REINITIALIZE");
 check("changed body blocked",run(input([a,{...b,body:b.body+"\nchanged"},c]),v1,floor(v1)).reason==="SOURCE_NOT_APPEND_ONLY");
 check("missing earlier record blocked",run(input([a,c]),v1,floor(v1)).status==="REVIEW_REQUIRED");
 check("unstable snapshot blocked",run(input([a,b,c],{b:view([a,b])}),v1,floor(v1)).reason==="SOURCE_COUNT_MISMATCH");
 check("incomplete blocked",run(input([a,b],{b:{...view([a,b]),complete:false}}),v1,floor(v1)).reason==="INCOMPLETE");
 check("production blocked",run(input([a,b],{scope:"PRODUCTION"}),v1,floor(v1)).reason==="SCOPE");
 check("tampered digest blocked",run(input([a,b,c]),{...v1,digest:"0".repeat(64)},floor(v1)).reason==="CURRENT_DIGEST");
 const forged=JSON.parse(JSON.stringify(v1));forged.payload.reason="forged";delete forged.digest;
 const canon=x=>x===null||typeof x!=="object"?JSON.stringify(x):Array.isArray(x)?"["+x.map(canon).join(",")+"]":"{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canon(x[k])).join(",")+"}";
 forged.digest=sha(canon(forged));
 check("self-rehashed altered payload rejected",run(input([a,b,c]),forged,floor(forged)).reason==="PREVIOUS_NOT_REPRODUCIBLE");
 check("same source reordered",run(input([c,b,a]),v2,floor(v2)).status==="UNCHANGED");
 check("plan changed requires review",run(input([a,b,c],{a:{...view([a,b,c]),planBlob:"b".repeat(40)},b:{...view([a,b,c]),planBlob:"b".repeat(40)}}),v1,floor(v1)).reason==="POLICY_OR_PLAN_CHANGED");
 check("known joint rollback risk",run(input([a,b]),v1,floor(v1)).status==="UNCHANGED");
 check("all outputs inert",[init,next,run(input([a,b,c]),v2,floor(v2))].every(x=>x.authority==="NONE"&&!x.dispatch&&!x.modelInvocationAuthorized&&!x.skipScheduledRun&&!x.labelsWritable));
 return {tests:t,v1,v2};
}
if(typeof module!=='undefined')module.exports={gitFirst,tests};

function adversarial(run,fixtures,sha){
 const {policy,a,b,c}=fixtures();const view=records=>({complete:true,planBlob:"a".repeat(40),planText:"Synthetic plan; no task authorization.",records});const input=(records,patch={})=>({scope:"LAB_REPLAY",synthetic:true,policy,expectedRecordCount:records.length,a:view(records),b:view(records),...patch});const init=run(input([a,b],{initialize:true}),null,null),v=init.candidate;
 const floor={revision:v.revision,digest:v.digest};const t=[];const test=(name,ok)=>t.push({name,pass:!!ok});
 const canon=x=>x===null||typeof x!=="object"?JSON.stringify(x):Array.isArray(x)?"["+x.map(canon).join(",")+"]":"{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canon(x[k])).join(",")+"}";
 const recalc=x=>{const {digest,...body}=x;return {...body,digest:sha(canon(body))}};
 const forged=recalc({...v,extra:"unexpected"});
 test("unknown outer key rejected even if rehashed",run(input([a,b,c]),forged,{revision:forged.revision,digest:forged.digest}).reason==="CURRENT_ENVELOPE_KEYS");
 test("unexpected floor key rejected",run(input([a,b,c]),v,{...floor,extra:true}).reason==="TRUSTED_FLOOR_MISMATCH");
 test("count missing fails closed",run(input([a,b],{expectedRecordCount:undefined}),v,floor).reason==="SOURCE_COUNT_UNVERIFIED");
 test("missing tail with separately supplied count detected",run(input([a,b],{expectedRecordCount:3}),v,floor).reason==="SOURCE_COUNT_MISMATCH");
 test("invalid count rejected",run(input([a,b],{expectedRecordCount:2.5}),v,floor).reason==="SOURCE_COUNT_UNVERIFIED");
 const badRev=recalc({...v,revision:99,parent:"f".repeat(64)});
 test("known forged-floor limitation remains",run(input([a,b,c]),badRev,{revision:badRev.revision,digest:badRev.digest}).status==="ADVANCE_CANDIDATE");
 test("known false-count limitation remains",run(input([a,b],{expectedRecordCount:2}),v,floor).status==="UNCHANGED");
 return t;
}
if(typeof module!=='undefined')module.exports.adversarial=adversarial;
