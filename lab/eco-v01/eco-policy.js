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
 return out("ECO_CANDIDATE","VERIFIED_NO_WORK_REPORTED");
}

function testEco(fn){
 const state={schema:"zero-state-v0.1",scope:"LAB_REPLAY",authority:"NONE",dispatch:false,status:"UNCHANGED_RECHECK",changes:[],planChanged:false,collisions:[]};
 const ok={sourceFresh:true,paginationVerified:true,planVerified:true,roleDependenciesVerified:true,evidenceVerified:true,priorReviewsReconciled:true,noWorkDue:true,noUnresolvedDecision:true,noUncertainWrite:true,noActiveConflict:true};
 const cases=[["verified no work",state,ok,"ECO_CANDIDATE"],["no checks",state,{},"ACTIVE"],["new source",{...state,status:"DELTA_REVIEW",changes:[{id:1}]},ok,"ACTIVE"],["plan change",{...state,planChanged:true},ok,"ACTIVE"],["changed source inconsistent",{...state,changes:[{id:1}]},ok,"ACTIVE"],["review required",{...state,status:"REVIEW_REQUIRED"},ok,"ACTIVE"],["collision",{...state,collisions:[[1,2]]},ok,"ACTIVE"],["production",{...state,scope:"PRODUCTION"},ok,"STOP"],["authority",{...state,authority:"GO"},ok,"STOP"],["dispatch",{...state,dispatch:true},ok,"STOP"],["critical",state,{...ok,criticalBlocker:true},"CRITICAL"],["uncertain write",state,{...ok,uncertainWrite:true},"CRITICAL"],["invalid state",{...state,changes:null},ok,"ACTIVE"]];
 for(const k of Object.keys(ok))cases.push(["missing "+k,state,{...ok,[k]:undefined},"ACTIVE"]);
 return cases.map(([name,s,c,want])=>{const r=fn(s,c);return {name,expected:want,actual:r.mode,pass:r.mode===want&&r.authority==="NONE"&&!r.dispatch&&!r.skipScheduledRun&&r.report===true}});
}

if(typeof module!=="undefined") module.exports={ecoDecision,testEco};
