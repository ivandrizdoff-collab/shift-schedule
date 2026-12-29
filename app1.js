const CYCLE=['D','D','O','N','N','R','O','O'];
const ANCHOR_INDEX={1:2,2:6,3:4,4:0};
const ANCHOR='2026-12-29';
const MONTHS=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
const DOW=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
const HOLIDAY_MMDD=['01-01','01-02','01-03','01-04','01-05','01-06','01-07','01-08','02-23','03-08','05-01','05-09','06-12','11-04'];
const HOLIDAYS_2027=new Set(['2027-01-01','2027-01-02','2027-01-03','2027-01-04','2027-01-05','2027-01-06','2027-01-07','2027-01-08','2027-02-23','2027-03-08','2027-05-01','2027-05-09','2027-06-12','2027-11-04']);
const TRANSFER_2026_OFF=new Set(['2026-01-09','2026-03-09','2026-05-11','2026-12-31']);
const SHORT_2026=new Set(['2026-04-30','2026-05-08','2026-06-11','2026-11-03']);
const TRANSFER_2027_WORK=new Set(['2027-02-20']);
const TRANSFER_2027_OFF=new Set(['2027-02-22','2027-11-05','2027-12-31','2027-05-03','2027-05-10','2027-06-14']);
const SHORT_2027=new Set(['2027-02-20','2027-04-30','2027-06-11','2027-11-03']);
const $=id=>document.getElementById(id);
const fmt=n=>Number(n||0).toLocaleString('ru-RU',{maximumFractionDigits:2});
const money=n=>Number(n||0).toLocaleString('ru-RU',{style:'currency',currency:'RUB',maximumFractionDigits:0});
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const parse=s=>{let [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d,12)};
const parseDateTime=(dStr,tStr)=>{let [y,m,d]=dStr.split('-').map(Number),[hh,mm]=(tStr||'08:00').split(':').map(Number);return new Date(y,m-1,d,hh,mm,0,0)};
const ruDate=s=>{let [y,m,d]=s.split('-');return `${d}.${m}.${y}`};
const plusDays=(d,n)=>{let x=new Date(d);x.setDate(x.getDate()+n);return x};
const diffDays=(a,b)=>Math.round((parse(a)-parse(b))/86400000);
let absences=[];
let rvRecords=[];
function stateOn(date,shift){if(shift==='main')return mainScheduleHours(date)>0?'D':'O';let idx=((diffDays(iso(date),ANCHOR)+ANCHOR_INDEX[shift])%8+8)%8;return CYCLE[idx]}
function isHoliday(date){let s=iso(date);return HOLIDAYS_2027.has(s)|| (date.getFullYear()!==2027&&HOLIDAY_MMDD.includes(s.slice(5)))}
function normForDate(d){
 const y=d.getFullYear(),s=iso(d),dow=d.getDay();
 if(y===2026){
   if(isHoliday(d)||TRANSFER_2026_OFF.has(s)) return 0;
   if(dow===0||dow===6)return 0;
   return SHORT_2026.has(s)?7:8;
 }
 if(y===2027){
   if(isHoliday(d)||TRANSFER_2027_OFF.has(s)) return 0;
   if(TRANSFER_2027_WORK.has(s)) return SHORT_2027.has(s)?7:8;
   if(dow===0||dow===6)return 0;
   return SHORT_2027.has(s)?7:8;
 }
 if(isHoliday(d))return 0;
 if(dow===0||dow===6)return 0;
 return 8;
}
function isShortWorkday(d){let s=iso(d),y=d.getFullYear();return (y===2026&&SHORT_2026.has(s))||(y===2027&&SHORT_2027.has(s))}
function mainScheduleHours(d){
 if(normForDate(d)<=0)return 0;
 let h=d.getDay()===5?7.2:8.2;
 if(isShortWorkday(d))h-=1;
 return Math.max(0,h);
}
function mainRvHours(d){let h=d.getDay()===5?7.2:8.2;if(isShortWorkday(d))h-=1;return Math.max(0,h)}
function overlap(a,b,c,d){return a<d&&b>c}
function absentAt(t){let day=iso(t);return absences.some(x=>day>=x.start&&day<=x.end)}
function addIntervalPieces(start,end,breakStart,breakEnd,nightStart,nightEnd,shiftDate,kind){
 let pieces=[];
 const cuts=[new Date(start),new Date(end)];
 for(let t=new Date(start);t<end;t=plusDays(t,1)){let mid=new Date(t);mid.setHours(24,0,0,0);if(mid>start&&mid<end)cuts.push(mid)}
 cuts.sort((a,b)=>a-b);
 for(let i=0;i<cuts.length-1;i++){
   let a=cuts[i],b=cuts[i+1],day=new Date(a);day.setHours(12,0,0,0);
   let workMs=b-a;
   let br=Math.max(0,Math.min(b,breakEnd)-Math.max(a,breakStart));
   let workHours=(workMs-br)/3600000;
   let na=Math.max(a,nightStart),nb=Math.min(b,nightEnd);
   let nightMs=Math.max(0,nb-na);
   let nbreak=Math.max(0,Math.min(nb,breakEnd)-Math.max(na,breakStart));
   let nightHours=Math.max(0,(nightMs-nbreak)/3600000);
   let absent=absentAt(a);
   pieces.push({date:iso(day),hours:absent?0:workHours,scheduled:workHours,night:absent?0:nightHours,holiday:isHoliday(day),holidayHours:absent||!isHoliday(day)?0:workHours,kind,shiftDate:iso(shiftDate),absent:absent});
 }
 return pieces;
}
function shiftPieces(date,kind){
 let start=new Date(date);start.setHours(kind==='D'?8:20,0,0,0);
 let end=kind==='D'?new Date(date):plusDays(date,1);
 if(kind==='D')end.setHours(20,0,0,0);else end.setHours(8,0,0,0);
 let bs=new Date(date),be=new Date(date),ns=new Date(date),ne=new Date(date);
 if(kind==='D'){bs.setHours(12,0,0,0);be.setHours(12,45,0,0);ns.setHours(22,0,0,0);ne=plusDays(date,1);ne.setHours(6,0,0,0)}
 else {bs=plusDays(date,1);bs.setHours(0,0,0,0);be=plusDays(date,1);be.setHours(0,45,0,0);ns=new Date(date);ns.setHours(22,0,0,0);ne=plusDays(date,1);ne.setHours(6,0,0,0)}
 return addIntervalPieces(start,end,bs,be,ns,ne,date,kind);
}
function getYearData(y,shift){
 let start=new Date(y,0,1,12),end=new Date(y+1,0,1,12),daily={},shifts=[];
 if(shift==='main'){
  for(let d=new Date(y,0,1,12);d<end;d=plusDays(d,1)){
   let scheduled=mainScheduleHours(d);if(!scheduled)continue;
   let absent=absentAt(d),worked=absent?0:scheduled;
   daily[iso(d)]={scheduled,hours:worked,night:0,holiday:0,holidayHours:0,absence:absent?scheduled:0};
   shifts.push({date:iso(d),state:'D',pieces:[{date:iso(d),scheduled,hours:worked,night:0,holiday:false,holidayHours:0,kind:'D',shiftDate:iso(d),absent}]});
  }
  return {daily,shifts};
 }
 for(let d=plusDays(start,-1);d<end;d=plusDays(d,1)){
  let st=stateOn(d,shift);
  if(st==='D'||st==='N'){
   let pcs=shiftPieces(d,st);shifts.push({date:iso(d),state:st,pieces:pcs});
   pcs.forEach(p=>{if(!daily[p.date])daily[p.date]={scheduled:0,hours:0,night:0,holiday:0,holidayHours:0,absence:0};let x=daily[p.date];x.scheduled+=p.scheduled;x.hours+=p.hours;x.night+=p.night;x.holiday+=p.holidayHours;x.absence+=p.absent?p.scheduled:0;});
  }
 }
 return {daily,shifts};
}
function monthData(y,m,yd){
 let days=new Date(y,m+1,0).getDate(),norm=0,scheduled=0,worked=0,night=0,holiday=0,absence=0;
 for(let day=1;day<=days;day++){
  let d=new Date(y,m,day,12),s=iso(d);norm+=normForDate(d);
  let x=yd.daily[s];if(x){scheduled+=x.scheduled;worked+=x.hours;night+=x.night;holiday+=x.holiday;absence+=x.absence;}
 }
 return {norm,scheduled,worked,night,holiday,absence,balance:worked-norm};
}
function quarterFor(m){return Math.floor(m/3)}
function render(){
 let y=+$('year').value,shiftRaw=$('shift').value,shift=shiftRaw==='main'?'main':+shiftRaw,yd=getYearData(y,shift),chosen=$('monthPick').value;
 let totals={norm:0,scheduled:0,worked:0,night:0,holiday:0,absence:0};
 let months=Array.from({length:12},(_,m)=>{let v=monthData(y,m,yd);Object.keys(totals).forEach(k=>totals[k]+=v[k]||0);return v});
 let isAll=chosen==='all';
 let summaryData=isAll?totals:months[+chosen];
 let shiftLabel=shift==='main'?'Основной график':`Смена №${shift}`;
 $('summaryTitle').textContent=isAll?`${shiftLabel} · ${y} год`:`${shiftLabel} · ${MONTHS[+chosen]} ${y}`;