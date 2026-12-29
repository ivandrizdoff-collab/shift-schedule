}
function openRvForm(editIndex=null){
 const host=$('rvFormHost'),isMain=$('shift').value==='main';
 const defEndTime=isMain?'17:00':'20:00';
 const record=editIndex===null?{start:'',end:'',startTime:'08:00',endTime:defEndTime,payType:'double'}:{
  start:rvRecords[editIndex].start,
  end:rvRecords[editIndex].end,
  startTime:rvRecords[editIndex].startTime||'08:00',
  endTime:rvRecords[editIndex].endTime||defEndTime,
  payType:rvRecords[editIndex].payType||'double'
 };
 host.innerHTML=`<div id="rvForm">
  <div class="rv-entry">
   <div class="rv-full">
    <label for="rvPayType">Компенсация за РВ</label>
    <select id="rvPayType">
     <option value="double" ${record.payType==='double'?'selected':''}>Двойная оплата</option>
     <option value="single" ${record.payType==='single'?'selected':''}>Одинарная оплата + отгул</option>
    </select>
   </div>
   <div>
    <label for="rvStart">Дата начала</label>
    <input id="rvStart" type="date" value="${record.start}">
    <label for="rvStartTime" style="margin-top:8px">Время начала РВ</label>
    <input id="rvStartTime" type="time" value="${record.startTime}">
   </div>
   <div>
    <label for="rvEnd">Дата окончания</label>
    <input id="rvEnd" type="date" value="${record.end}">
    <label for="rvEndTime" style="margin-top:8px">Время окончания РВ</label>
    <input id="rvEndTime" type="time" value="${record.endTime}">
   </div>
  </div>
  <div class="rv-actions">
   <button id="saveRv" type="button">${editIndex===null?'Добавить':'Сохранить'}</button>
   <button id="cancelRv" class="light" type="button">Отмена</button>
  </div>
  <div class="small" style="margin-top:8px">Часы рассчитываются точно по указанному времени с автоматическим вычетом обеденных перерывов (12:00–12:48 для 5/2; 12:00–12:45 и 00:00–00:45 для сменного графика).</div>
 </div>`;
 $('rvStart').onchange=()=>{
  if(!$('rvEnd').value)$('rvEnd').value=$('rvStart').value;
  if(isMain&&$('rvStart').value){
   let d=parse($('rvStart').value);
   $('rvEndTime').value=d.getDay()===5?'16:00':'17:00';
  }
 };
 $('cancelRv').onclick=()=>{host.innerHTML='<button id="showRvForm" type="button">Добавить запись</button>';renderRv()};
 $('saveRv').onclick=()=>{
  let a=$('rvStart').value,b=$('rvEnd').value,st=$('rvStartTime').value,et=$('rvEndTime').value,pt=$('rvPayType').value;
  if(!a||!b||!st||!et){alert('Укажите даты и время начала и окончания РВ.');return}
  let startDt=parseDateTime(a,st),endDt=parseDateTime(b,et);
  if(endDt<=startDt){alert('Время окончания РВ должно быть позже времени начала.');return}
  if(diffDays(b,a)>1){alert('Для одной записи укажите одну дату или две последовательные даты (при переходе через полночь).');return}
  if(rvRecords.some((r,i)=>i!==editIndex&&r.start===a&&r.end===b&&(r.startTime||'08:00')===st&&(r.endTime||defEndTime)===et&&(r.shift||$('shift').value)===$('shift').value)){alert('Такая запись уже добавлена.');return}
  let newRec={start:a,end:b,startTime:st,endTime:et,payType:pt,shift:$('shift').value};
  if(editIndex===null)rvRecords.push(newRec);else rvRecords[editIndex]=newRec;
  persist();renderRv();render();
 };
}
function renderRv(){
 const host=$('rvFormHost');
 $('rvRecords').innerHTML=rvRecords.map((r,i)=>({r,i})).filter(x=>(x.r.shift||$('shift').value)===$('shift').value).map(({r,i})=>{
   let info=rvRecordInfo(r,+$('salary').value||0);
   let dateLabel=r.end!==r.start?`${ruDate(r.start)} ${info.startTime} — ${ruDate(r.end)} ${info.endTime}`:`${ruDate(r.start)} · ${info.startTime}–${info.endTime}`;
   let payLabel=info.payType==='single'?'Одинарная оплата + отгул':'Двойная оплата';
   return `<div class="rv-card"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b>${dateLabel}</b><span><button class="light" data-rv-edit="${i}" type="button">Изменить</button> <button class="danger" data-rv-del="${i}" type="button">Удалить</button></span></div><div class="rv-summary"><span>${payLabel}</span><span>${fmt(info.hours)} ч</span><b>${money(info.total)}</b></div><div class="small">База (${info.payType==='single'?'1×':'2×'}): ${money(info.basePay)}${info.nightHours?` · ночные (${fmt(info.nightHours)} ч): ${money(info.nightExtra)}`:''} · ставка: ${money(info.rate)}/ч</div></div>`;
 }).join('');
 document.querySelectorAll('[data-rv-del]').forEach(b=>b.onclick=()=>{rvRecords.splice(+b.dataset.rvDel,1);persist();renderRv();render()});
 document.querySelectorAll('[data-rv-edit]').forEach(b=>b.onclick=()=>openRvForm(+b.dataset.rvEdit));
 if(!host.querySelector('#rvForm')) host.innerHTML='<button id="showRvForm" type="button">Добавить запись</button>';
 const show=$('showRvForm');if(show)show.onclick=()=>openRvForm();
}
function renderAbsences(){
 $('absenceList').innerHTML=absences.length?absences.map((a,i)=>`<div class="absence-row"><div><label>Вид</label><input value="${a.type}" disabled></div><div><label>С</label><input value="${a.start}" disabled></div><div><label>По</label><input value="${a.end}" disabled></div><button class="danger" data-del="${i}">Удалить</button></div>`).join(''):'<div class="small">Пока отсутствия не добавлены.</div>';
 document.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{absences.splice(+b.dataset.del,1);renderAbsences();render()});
}
function persist(){let o={salary:$('salary').value,bonus:$('bonus').value,harm:$('harm').value,nightCoef:$('nightCoef').value,tax:$('tax').value,absences,rvRecords};localStorage.setItem('shiftAppSettings',JSON.stringify(o))}
function load(){try{let o=JSON.parse(localStorage.getItem('shiftAppSettings')||'{}');['salary','bonus','harm','nightCoef','tax'].forEach(k=>{if(o[k]!==undefined)$(k).value=o[k]});absences=o.absences||[];rvRecords=(o.rvRecords||[]).map(r=>({...r,shift:r.shift||$('shift').value}))}catch(e){}renderAbsences();renderRv()}
function init(){
 for(let y=2026;y<=2035;y++)$('year').add(new Option(y,y));
 for(let m=0;m<12;m++){$('monthPick').add(new Option(MONTHS[m],m));$('payMonth').add(new Option(MONTHS[m],m))}
 $('year').value='2027';$('shift').value='1';$('monthPick').value='all';$('payMonth').value='0';
 load();
 ['year','shift','payMonth','salary','bonus','harm','nightCoef','tax'].forEach(id=>$(id).addEventListener('change',()=>{render();renderRv()}));
 $('monthPick').addEventListener('change',()=>{if($('monthPick').value!=='all')$('payMonth').value=$('monthPick').value;render();renderRv()});
 $('saveBtn').onclick=()=>{persist();alert('Настройки сохранены в этом браузере.')};
 $('resetBtn').onclick=()=>{if(confirm('Сбросить сохранённые персональные настройки?')){localStorage.removeItem('shiftAppSettings');absences=[];rvRecords=[];['salary','bonus','harm','nightCoef','tax'].forEach((k,i)=>$(k).value=['','0','0','1.55','13'][i]);renderAbsences();renderRv();render()}};
 $('calcBtn').onclick=()=>{persist();render()};
 $('addAbs').onclick=()=>{let type=$('absType').value,start=$('absStart').value,end=$('absEnd').value;if(!start||!end||end<start){alert('Проверьте даты отсутствия.');return}absences.push({type,start,end});renderAbsences();persist();render();$('absStart').value='';$('absEnd').value=''};
 render();
}
init();