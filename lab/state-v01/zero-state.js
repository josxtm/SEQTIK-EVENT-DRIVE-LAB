// ZERO STATE v0.1 — offline only; no external calls or authority.
function zeroState(a,b,previous=null){
  // Read-only projection. Neither a hash nor a claimed role conveys authority.
  const fail=reason=>({schema:"zero-state-v0.1",status:"REVIEW_REQUIRED",reason,authority:"NONE",dispatch:false,checkpoint:null});
  const validTime=s=>typeof s==="string"&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s.replace("Z",".000Z");
  function sha(s){
    const bytes=Array.from(unescape(encodeURIComponent(s)),c=>c.charCodeAt(0)),bits=bytes.length*8;
    bytes.push(128);while(bytes.length%64!==56)bytes.push(0);
    for(let i=7;i>=0;i--)bytes.push(Math.floor(bits/Math.pow(256,i))&255);
    const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    let h=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];const rr=(x,n)=>(x>>>n)|(x<<(32-n));
    for(let off=0;off<bytes.length;off+=64){const w=[];for(let i=0;i<16;i++){const j=off+4*i;w[i]=(bytes[j]<<24)|(bytes[j+1]<<16)|(bytes[j+2]<<8)|bytes[j+3]}for(let i=16;i<64;i++){const x=w[i-15],y=w[i-2];w[i]=(w[i-16]+(rr(x,7)^rr(x,18)^(x>>>3))+w[i-7]+(rr(y,17)^rr(y,19)^(y>>>10)))|0}let [A,B,C,D,E,F,G,H]=h;for(let i=0;i<64;i++){const t1=(H+(rr(E,6)^rr(E,11)^rr(E,25))+((E&F)^(~E&G))+K[i]+w[i])|0,t2=((rr(A,2)^rr(A,13)^rr(A,22))+((A&B)^(A&C)^(B&C)))|0;H=G;G=F;F=E;E=(D+t1)|0;D=C;C=B;B=A;A=(t1+t2)|0}h=h.map((x,i)=>(x+[A,B,C,D,E,F,G,H][i])|0)}
    return h.map(x=>(x>>>0).toString(16).padStart(8,"0")).join("");
  }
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
