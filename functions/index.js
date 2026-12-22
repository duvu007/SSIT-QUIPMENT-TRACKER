const {onSchedule} = require("firebase-functions/v2/scheduler");
const {logger} = require("firebase-functions");
const admin = require("firebase-admin");
const XLSX = require("xlsx");

admin.initializeApp();
const db = admin.firestore();

function asDate(value) {
  if (!value) return "";
  return new Date(value).toLocaleString("vi-VN", {timeZone:"Asia/Ho_Chi_Minh"});
}
function workbookBuffer(rows, sheetName) {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{Thong_bao:"Không có dữ liệu trong kỳ"}]);
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  return XLSX.write(wb, {bookType:"xlsx", type:"buffer"});
}
async function saveReport(path, buffer, metadata) {
  const bucket = admin.storage().bucket();
  const file = bucket.file(path);
  await file.save(buffer, {resumable:false, contentType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", metadata:{metadata}});
  await db.collection("reportFiles").add({...metadata, path, createdAt:Date.now()});
}
async function shiftReport() {
  const now = new Date();
  const localParts = new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Ho_Chi_Minh",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(now);
  const p = Object.fromEntries(localParts.map(x=>[x.type,x.value]));
  const endLocal = new Date(Date.UTC(Number(p.year),Number(p.month)-1,Number(p.day),Number(p.hour)-7,Number(p.minute)));
  const end = endLocal.getTime();
  const start = end - 12*60*60*1000;
  const snap = await db.collection("incidents").get();
  const rows = [];
  snap.forEach(doc => {
    const x=doc.data(), started=Number(x.startAt||0), ended=Number(x.endAt||0);
    if ((started>=start && started<end) || (ended>=start && ended<end) || (started<start && !ended)) {
      rows.push({Thiet_bi:x.equipmentLabel||x.equipmentId||"",Block:x.block||"",Loai:x.kind||"",Ten_su_co_cong_viec:x.incidentName||"",Bat_dau:asDate(started),Ket_thuc:ended?asDate(ended):"Chưa kết thúc",Nguoi_ghi_nhan:x.startBy||"",Nguoi_ket_thuc:x.endedBy||""});
    }
  });
  const label = new Date(end).toISOString().replace(/[:.]/g,"-");
  const path = `reports/breakdown-cm/SSIT_Breakdown_CM_${label}.xlsx`;
  const metadata = {reportType:"breakdown-cm-shift",periodStart:start,periodEnd:end,timezone:"Asia/Ho_Chi_Minh",rowCount:rows.length};
  await saveReport(path,workbookBuffer(rows,"Breakdown CM"),metadata);
  logger.info("Created shift incident report",metadata);
}
exports.shiftIncidentReport = onSchedule({schedule:"30 6,18 * * *",timeZone:"Asia/Ho_Chi_Minh",region:"asia-southeast1",memory:"256MiB"},shiftReport);

async function movementReport(period) {
  const now=Date.now();
  let start=0;
  if(period==="weekly") start=now-7*86400000;
  if(period==="monthly") {const d=new Date();start=new Date(d.getFullYear(),d.getMonth(),1).getTime();}
  if(period==="yearly") {const d=new Date();start=new Date(d.getFullYear(),0,1).getTime();}
  const snap=await db.collection("events").where("ts",">=",start).get();
  const byDevice={},byDispatcher={};
  const detail=[];
  snap.forEach(doc=>{
    const x=doc.data(), device=x.label||"Không rõ", dispatcher=x.dispatcher||"Không rõ";
    byDevice[device]=(byDevice[device]||0)+1;byDispatcher[dispatcher]=(byDispatcher[dispatcher]||0)+1;
    detail.push({Thiet_bi:device,Tu_block:x.fromBlock||"",Den_block:x.toBlock||"",Dispatcher:dispatcher,Thoi_gian:asDate(x.ts)});
  });
  const rank=o=>Object.entries(o).map(([name,count])=>({Ten:name,So_lan:count})).sort((a,b)=>b.So_lan-a.So_lan);
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(detail.length?detail:[{Thong_bao:"Không có dữ liệu"}]),"Lich su");
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rank(byDevice)),"Thiet bi");
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rank(byDispatcher)),"Dispatcher");
  const buffer=XLSX.write(wb,{bookType:"xlsx",type:"buffer"});
  const path=`reports/movements/${period}/SSIT_Movement_${period}_${new Date().toISOString().slice(0,10)}.xlsx`;
  await saveReport(path,buffer,{reportType:"movement-"+period,periodStart:start,periodEnd:now,rowCount:detail.length,timezone:"Asia/Ho_Chi_Minh"});
}
exports.weeklyMovementReport=onSchedule({schedule:"0 6 * * 1",timeZone:"Asia/Ho_Chi_Minh",region:"asia-southeast1",memory:"256MiB"},()=>movementReport("weekly"));
exports.monthlyMovementReport=onSchedule({schedule:"0 6 1 * *",timeZone:"Asia/Ho_Chi_Minh",region:"asia-southeast1",memory:"256MiB"},()=>movementReport("monthly"));
exports.yearlyMovementReport=onSchedule({schedule:"0 6 1 1 *",timeZone:"Asia/Ho_Chi_Minh",region:"asia-southeast1",memory:"256MiB"},()=>movementReport("yearly"));
