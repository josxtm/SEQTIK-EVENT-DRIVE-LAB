// RC1 advisory review gate. No network, writes, execution authority or custody attestation.
function reviewGate(request,receipt,run){
 const stop=reason=>({status:"REVIEW_REQUIRED",reason,scope:"LAB_REPLAY",authority:"NONE",dispatch:false,labelsWritable:false,skipScheduledRun:false,modelInvocationAuthorized:false});
 try{
  if(!request||request.scope!=="LAB_REPLAY"||request.synthetic!==true||request.input?.scope!=="LAB_REPLAY"||request.input?.synthetic!==true)return stop("SCOPE");
  // A receipt is evidence to be verified by a human custodian, not a proof of custody.
  if(!receipt||receipt.schema!=="zero-rc1-receipt-v1"||receipt.scope!=="LAB_REPLAY"||receipt.authority!=="NONE"||receipt.dispatch!==false)return stop("RECEIPT_REQUIRED");
  const keys=["schema","scope","authority","dispatch","engineBlob","gitFirstBlob","revision","digest","sourceCount"];
  if(Object.keys(receipt).sort().join("|")!==keys.sort().join("|"))return stop("RECEIPT_SCHEMA");
  if(receipt.engineBlob!=="e8ce5cf540e1fac040f43bfad69680aeb75b8ed1"||receipt.gitFirstBlob!=="213d533d01762bf1f0475732aa13f88f876a5045")return stop("VERSION_PIN");
  if(!Number.isSafeInteger(receipt.revision)||receipt.revision<1||!/^[a-f0-9]{64}$/.test(receipt.digest||"")||!Number.isSafeInteger(receipt.sourceCount)||receipt.sourceCount<0||receipt.sourceCount>200)return stop("RECEIPT_FIELDS");
  const current=request.current;
  if(!current||current.revision!==receipt.revision||current.digest!==receipt.digest||current.payload?.checkpoint?.index?.length!==receipt.sourceCount)return stop("RECEIPT_MISMATCH");
  if(request.input.initialize===true)return stop("NO_REINITIALIZE");
  if(!Number.isSafeInteger(request.input.expectedRecordCount)||request.input.expectedRecordCount<receipt.sourceCount)return stop("SOURCE_COUNT_REGRESSION");
  const outcome=run(request.input,current,{revision:receipt.revision,digest:receipt.digest});
  if(!outcome||outcome.authority!=="NONE"||outcome.dispatch!==false||outcome.labelsWritable!==false||outcome.skipScheduledRun!==false||outcome.modelInvocationAuthorized!==false)return stop("ENGINE_BOUNDARY");
  // No candidate may be published by this gate. Even matching receipt is not authenticated here.
  return {...stop("HUMAN_CUSTODY_AND_SOURCE_REVIEW_REQUIRED"),observation:outcome.status,observationReason:outcome.reason,proposedRevision:outcome.candidate?.revision??null,proposedDigest:outcome.candidate?.digest??null,receiptAuthenticityVerified:false};
 }catch(e){return stop("PROCESSING_ERROR")}
}
if(typeof module!=='undefined')module.exports={reviewGate};
