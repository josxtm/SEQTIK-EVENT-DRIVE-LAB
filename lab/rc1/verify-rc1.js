// Run from the repository root with Node.js. Offline, no writes, no external calls.
"use strict";
const PINS=[
  [
    "lab/integrated-v02/zero-engine.js",
    "451844b26040e3da110f92d9de70a4b2ff2490ca",
    "e8ce5cf540e1fac040f43bfad69680aeb75b8ed1"
  ],
  [
    "lab/git-first-v03/git-first.js",
    "09dc4585889d0724a67273b90e8487e42424baba",
    "213d533d01762bf1f0475732aa13f88f876a5045"
  ],
  [
    "lab/integrated-v01/zero-engine.js",
    "dcc527068d712d05e3e94ccc794a09062a0d93f4",
    "b67234a535c17f3567c1372818cc2286615f4cdd"
  ],
  [
    "lab/rc1/review-gate.js",
    "3c8d350f5b1ed89945002bfc39443a035bf8e045",
    "3b17a630121c525ac6c5fd42d0b133c2a1567c73"
  ],
  [
    "lab/rc1/state.synthetic.json",
    "80c756917d2392552bc8b841d7927606911668d3",
    "627888cb1b15b8225f0c910ac753949b2954fae5"
  ],
  [
    "lab/rc1/receipt.synthetic.json",
    "995181aada4d7c49f502a7a801f1d298473ce252",
    "98de0c9e00a48b18cafa115a80c0b7739492338f"
  ]
];
function verify(pins,read,blobHash,load){
 const require=(ok,msg)=>{if(!ok)throw Error(msg)};
 const files=pins.map(([path,ref,expected])=>{const s=read(path);require(typeof s==="string"&&blobHash(s)===expected,"BLOB_MISMATCH "+path);return s});
 const engine=load(files[0]),git=load(files[1]),prior=load(files[2]),gate=load(files[3]);
 const run=(i,s,f)=>git.gitFirst(i,s,f,engine);
 const er=engine.runAll(),ea=engine.auditTests(engine,prior),gr=git.tests(run,engine.fixtures,engine.sha),ga=git.adversarial(run,engine.fixtures,engine.sha);
 const {policy,a,b,c}=engine.fixtures();
 const view=records=>({complete:true,planBlob:"a".repeat(40),planText:"Synthetic plan; no task authorization.",records});
 const input=records=>({scope:"LAB_REPLAY",synthetic:true,policy,expectedRecordCount:records.length,a:view(records),b:view(records)});
 const base=gr.v1,advanced=gr.v2;
 const floor=x=>({revision:x.revision,digest:x.digest});
 const mkReceipt=s=>({schema:"zero-rc1-receipt-v1",scope:"LAB_REPLAY",authority:"NONE",dispatch:false,engineBlob:pins[0][2],gitFirstBlob:pins[1][2],revision:s.revision,digest:s.digest,sourceCount:s.payload.checkpoint.index.length});
 const receipt=mkReceipt(base),r2=mkReceipt(advanced);
 require(files[4]===JSON.stringify(advanced,null,2)+"\n","STATE_REPRODUCTION_MISMATCH");
 require(files[5]===JSON.stringify(r2,null,2)+"\n","RECEIPT_REPRODUCTION_MISMATCH");
 const req=(i,s)=>({scope:"LAB_REPLAY",synthetic:true,input:i,current:s});
 const check=(name,pass)=>({name,pass:!!pass});
 const g=gate.reviewGate;
 const outcomes=[
 check("receipt missing blocks",g(req(input([a,b]),base),null,run).reason==="RECEIPT_REQUIRED"),
 check("matching receipt cannot authorize publication",g(req(input([a,b,c]),base),receipt,run).status==="REVIEW_REQUIRED"),
 check("next candidate observed only",g(req(input([a,b,c]),base),receipt,run).observation==="ADVANCE_CANDIDATE"),
 check("matching receipt unchanged still requires review",g(req(input([a,b]),base),receipt,run).observation==="UNCHANGED"),
 check("old state vs newer receipt blocks",g(req(input([a,b,c]),base),r2,run).reason==="RECEIPT_MISMATCH"),
 check("current state vs old receipt blocks",g(req(input([a,b,c]),advanced),receipt,run).reason==="RECEIPT_MISMATCH"),
 check("wrong engine version blocks",g(req(input([a,b]),base),{...receipt,engineBlob:"0".repeat(40)},run).reason==="VERSION_PIN"),
 check("unknown receipt field blocks",g(req(input([a,b]),base),{...receipt,verified:true},run).reason==="RECEIPT_SCHEMA"),
 check("old source count blocks",g(req(input([a,b]),advanced),r2,run).reason==="SOURCE_COUNT_REGRESSION"),
 check("production scope blocks",g({...req(input([a,b]),base),scope:"PRODUCTION"},receipt,run).reason==="SCOPE"),
 check("joint old receipt and state still cannot authorize",g(req(input([a,b]),base),receipt,run).status==="REVIEW_REQUIRED"),
 check("unsafe dependency output blocks",g(req(input([a,b]),base),receipt,()=>({authority:"GO",dispatch:true})).reason==="ENGINE_BOUNDARY")];
 const migration=[
 check("old engine envelope rejected",run(input([a,b,c]),{...base,schema:"zero-git-first-lab-v0.1",engineBlob:pins[2][2]},floor(base)).reason==="CURRENT_SCHEMA"),
 check("wrong floor rejected",run(input([a,b,c]),advanced,floor(base)).reason==="TRUSTED_FLOOR_MISMATCH"),
 check("new version inert",base.engineBlob===pins[0][2]&&base.authority==="NONE"&&!base.dispatch&&!base.skipScheduledRun)];
 const all=[...er.regression,...er.integration.tests,...ea,...gr.tests,...ga,...migration,...outcomes];
 require(all.length===146&&all.every(x=>x.pass===true),"REGRESSION_FAILED");
 return {status:"LAB_CHECKS_EXPECTED",pinsVerified:files.length,tests:all.length,passed:all.filter(x=>x.pass).length,stateExact:true,receiptExact:true,authority:"NONE",dispatch:false,production:"NO_GO",receiptAuthenticityVerified:false};
}
if(require.main===module){
 const fs=require("node:fs"),crypto=require("node:crypto"),path=require("node:path");
 const root=path.resolve(__dirname,"../..");
 const read=p=>{const b=fs.readFileSync(path.join(root,p));const s=b.toString("utf8");if(!Buffer.from(s,"utf8").equals(b))throw Error("INVALID_UTF8 "+p);return s;};
 const hash=s=>{const b=Buffer.from(s,"utf8");return crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");};
 const load=s=>{const m={exports:{}};new Function("module",s)(m);return m.exports;};
 try{console.log(JSON.stringify(verify(PINS,read,hash,load),null,2));}catch(e){console.error(String(e));process.exitCode=1;}
}
module.exports={verify,PINS};
