// Advisory reference selection only; no network, writes or authority.
function selectEvidence(records,afterId){
 const byId=new Map(),byLogical=new Map(),ambiguous=new Set(),parsed=new Map();
 for(const row of records){
  if(byId.has(row.id))throw Error("DUPLICATE_PHYSICAL");
  byId.set(row.id,row);
  const fields={};let repeated=false;
  for(const line of row.body.replace(/\r\n/g,"\n").split("\n")){
   const m=/^([A-Z][A-Z_]{1,24}):[ \t]*(.*)$/.exec(line);if(!m)break;
   if(Object.prototype.hasOwnProperty.call(fields,m[1]))repeated=true;else fields[m[1]]=m[2].trim();
  }
  parsed.set(row.id,{fields,repeated});
  if(fields.ID){if(byLogical.has(fields.ID))ambiguous.add(fields.ID);else byLogical.set(fields.ID,row.id)}
 }
 const roots=records.filter(r=>r.id>afterId).map(r=>r.id);
 const chosen=new Set(),pending=[...roots],unresolved=new Set(),malformed=new Set(),external=new Set();
 while(pending.length){
  const id=pending.pop();if(chosen.has(id))continue;chosen.add(id);
  const {fields:f,repeated}=parsed.get(id);
  if(repeated||!f.ID||!f.TYPE||!f.FROM||!f.TO||!f.TASK||!f.STATE||!f.ACTION||!f.LIMITS||!f.EVIDENCE||!f.REF||ambiguous.has(f.ID))malformed.add(id);
  if(!f.REF||f.REF==="NONE")continue;
  // This is a conservative reference index, not a semantic authority checker.
  for(const m of f.REF.matchAll(/\bSQ-[A-Za-z0-9._:-]+\b|\b\d{9,12}\b|#\d+\b/g)){
   const token=m[0];
   if(token.startsWith("#")){external.add(token);continue}
   const target=token.startsWith("SQ-")?byLogical.get(token):Number(token);
   if(!target||!byId.has(target)||ambiguous.has(token)||target>=id){unresolved.add(token);continue}
   if(!chosen.has(target))pending.push(target);
  }
  // Reference text not matching supported tokens is left as unresolved semantic context.
  if(!/\bSQ-[A-Za-z0-9._:-]+\b|\b\d{9,12}\b|#\d+\b/.test(f.REF))unresolved.add("UNPARSED_REF");
 }
 return {roots,selected:records.filter(r=>chosen.has(r.id)),unresolvedCount:unresolved.size,malformedCount:malformed.size,externalCount:external.size,authority:"NONE",dispatch:false,requiresFullReview:true};
}
if(typeof module!=='undefined')module.exports={selectEvidence};
