function render(){
 let y=+$('year').value,shiftRaw=$('shift').value,shift=shiftRaw==='main'?'main':+shiftRaw,yd=getYearData(y,shift),chosen=$('monthPick').value;
 let totals={norm:0,scheduled:0,worked:0,night:0,holiday:0,absence:0};
 let months=Array.from({length:12},(_,m)=>{let v=monthData(y,m,yd);Object.keys(totals).forEach(k=>totals[k]+=v[k]||0);return v});
 let isAll=chosen==='all';
 let summaryData=isAll?totals:months[+chosen];
 let shiftLabel=shift==='main'?'Основной график':`Смена №${shift}`;
 $('summaryTitle').textContent=isAll?`${shiftLabel} · ${y} год`:`${shiftLabel} · ${MONTHS[+chosen]} ${y}`;
 if(shift==='main'){$('calendarLegend').innerHTML='<span class="tag day">Рабочий день · Пн–Чт 08:00–17:00</span><span class="tag day">Пятница · 08:00–16:00</span><span class="tag off">Выходной</span><span class="tag holiday">Праздничный день</span>'; $('balanceHint').textContent='Основной график 5/2: Пн–Чт 08:00–17:00, Пт 08:00–16:00, обед 48 минут. Предпраздничные рабочие дни сокращены на 1 час. Норма сравнивается с производственным календарём 40-часовой недели.';}else{$('calendarLegend').innerHTML='<span class="tag day">День · 08:00–20:00</span><span class="tag night">Ночь · 20:00–08:00</span><span class="tag rest">Отсыпной</span><span class="tag off">Выходной</span><span class="tag holiday">Работа в праздник</span>'; $('balanceHint').textContent='Норма рассчитана для 40-часовой недели. Фактические часы распределяются по календарным датам, включая часть ночной смены после полуночи.';}
 $('yearKpis').innerHTML=[
  ['По графику',fmt(summaryData.scheduled)+' ч'],['Фактически',fmt(summaryData.worked)+' ч'],['Ночные',fmt(summaryData.night)+' ч'],['Праздничные',fmt(summaryData.holiday)+' ч']
 ].map(x=>`<div class="kpi"><span class="small">${x[0]}</span><b>${x[1]}</b></div>`).join('');
 $('calendar').innerHTML='';
 for(let m=0;m<12;m++){
  if(chosen!=='all'&&+chosen!==m)continue;
  let first=new Date(y,m,1,12),offset=(first.getDay()+6)%7,days=new Date(y,m+1,0).getDate(),cells='';
  for(let i=0;i<offset;i++)cells+='<div class="date empty"></div>';
  for(let day=1;day<=days;day++){
   let d=new Date(y,m,day,12),st=stateOn(d,shift),x=yd.daily[iso(d)],cl=st==='D'?'d':st==='N'?'n':st==='R'?'r':'',h=isHoliday(d)&&x&&x.holiday>0;
   let label=shift==='main'?(st==='D'?'Р':'В'):(st==='D'?'Д':st==='N'?'Н':st==='R'?'ОТ':'В');
   cells+=`<div class="date ${cl} ${h?'h':''}" title="${iso(d)}${h?' · есть праздничные часы':''}"><span class="n">${day}</span><span class="s">${label}${h?' ★':''}</span></div>`;
  }
  let v=months[m];
  $('calendar').insertAdjacentHTML('beforeend',`<div class="month"><div class="monthhead"><span>${MONTHS[m]}</span><span class="small">${fmt(v.worked)} ч</span></div><div class="days">${DOW.map(x=>`<div class="weekday">${x}</div>`).join('')}${cells}</div><div class="monthstats"><span>Норма ${fmt(v.norm)}</span><span class="${v.balance>=0?'positive':'negative'}">${v.balance>=0?'+':''}${fmt(v.balance)} ч</span></div><div class="monthstats"><span>Ночь ${fmt(v.night)} ч</span><span>Праздник ${fmt(v.holiday)} ч</span></div></div>`);
 }
 $('balanceTable').querySelector('tbody').innerHTML=months.map((v,m)=>`<tr><td>${MONTHS[m]}</td><td>${fmt(v.norm)}</td><td>${fmt(v.scheduled)}</td><td>${fmt(v.absence)}</td><td>${fmt(v.worked)}</td><td class="${v.balance>=0?'positive':'negative'}">${v.balance>=0?'+':''}${fmt(v.balance)}</td><td>${fmt(v.night)}</td><td>${fmt(v.holiday)}</td></tr>`).join('');
 let qrows=[0,1,2,3].map(q=>{let a=months.slice(q*3,q*3+3),v={};['norm','scheduled','worked','absence'].forEach(k=>v[k]=a.reduce((s,x)=>s+x[k],0));v.balance=v.worked-v.norm;return v});
 $('quarterTable').querySelector('tbody').innerHTML=qrows.map((v,q)=>`<tr><td>${q+1} квартал</td><td>${fmt(v.norm)}</td><td>${fmt(v.scheduled)}</td><td>${fmt(v.absence)}</td><td>${fmt(v.worked)}</td><td class="${v.balance>=0?'positive':'negative'}">${v.balance>=0?'+':''}${fmt(v.balance)} ч</td></tr>`).join('');
 renderSalary(y,shift,yd,months);
}
function calcRvHours(startDt,endDt,isMain){
 let totalMs=Math.max(0,endDt-startDt);
 let breakMs=0;
 let startDay=new Date(startDt.getFullYear(),startDt.getMonth(),startDt.getDate(),12);
 let endDay=new Date(endDt.getFullYear(),endDt.getMonth(),endDt.getDate(),12);
 for(let d=new Date(startDay);d<=endDay;d=plusDays(d,1)){
  let bs=new Date(d),be=new Date(d);
  if(isMain){bs.setHours(12,0,0,0);be.setHours(12,48,0,0);}
  else{bs.setHours(12,0,0,0);be.setHours(12,45,0,0);}
  breakMs+=Math.max(0,Math.min(endDt,be)-Math.max(startDt,bs));
  if(!isMain){
   let nbs=new Date(d),nbe=new Date(d);
   nbs.setHours(0,0,0,0);nbe.setHours(0,45,0,0);
   breakMs+=Math.max(0,Math.min(endDt,nbe)-Math.max(startDt,nbs));
  }
 }
 let nightMs=0;
 if(!isMain){
  for(let d=plusDays(startDay,-1);d<=endDay;d=plusDays(d,1)){
   let ns=new Date(d);ns.setHours(22,0,0,0);
   let ne=plusDays(d,1);ne.setHours(6,0,0,0);
   let na=Math.max(startDt,ns),nb=Math.min(endDt,ne);
   if(nb>na){
    let nbs=plusDays(d,1);nbs.setHours(0,0,0,0);
    let nbe=plusDays(d,1);nbe.setHours(0,45,0,0);
    let nbr=Math.max(0,Math.min(nb,nbe)-Math.max(na,nbs));
    nightMs+=(nb-na)-nbr;
   }
  }
 }
 return {hours:Math.max(0,(totalMs-breakMs)/3600000),nightHours:Math.max(0,nightMs/3600000)};
}
function rvRecordInfo(record,salary){
 let recordShift=record.shift||$('shift').value,isMain=recordShift==='main';
 let start=parse(record.start);
 let startTime=record.startTime||(isMain?'08:00':(diffDays(record.end,record.start)===1?'20:00':'08:00'));
 let endTime=record.endTime||(isMain?(start.getDay()===5?'16:00':'17:00'):(diffDays(record.end,record.start)===1?'08:00':'20:00'));
 let startDt=parseDateTime(record.start,startTime);
 let endDt=parseDateTime(record.end,endTime);
 let payType=record.payType||'double';
 let year=start.getFullYear(),month=start.getMonth();
 let monthSchedule=monthData(year,month,getYearData(year,recordShift));
 let rate=monthSchedule.scheduled?salary/monthSchedule.scheduled:0;
 let calc=calcRvHours(startDt,endDt,isMain);
 let mult=payType==='single'?1:2;
 let basePay=rate*calc.hours*mult;
 let coef=Math.max(1,+$('nightCoef').value||1.55);
 let nightExtra=rate*calc.nightHours*(coef-1);
 return {hours:calc.hours,nightHours:calc.nightHours,rate,basePay,nightExtra,total:basePay+nightExtra,payType,startTime,endTime,monthSchedule};
}
function isPayWorkday(d,shift){
 if(shift==='main')return normForDate(d)>0;
 let st=stateOn(d,shift);
 return st==='D'||st==='N';
}
function paydayFor(y,m,dayNum,shift){
 let orig=new Date(y,m,dayNum,12);
 let d=new Date(orig);
 let moved=false;
 while(!isPayWorkday(d,shift)){d.setDate(d.getDate()-1);moved=true}
 return {d,orig,moved};
}
function renderSalary(y,shift,yd,months){
 let m=+$('payMonth').value||0,v=months[m],salary=+$('salary').value||0,bonus=+$('bonus').value||0,harm=+$('harm').value||0,coef=Math.max(1,+$('nightCoef').value||1.55),tax=Math.min(100,Math.max(0,+$('tax').value||0));
 let rate=v.scheduled?salary/v.scheduled:0,base=rate*v.worked,bonusPay=salary*bonus/100*(v.scheduled?v.worked/v.scheduled:0),harmPay=rate*v.worked*harm/100,nightExtra=rate*v.night*(coef-1),holidayExtra=rate*v.holiday;
 let monthRv=rvRecords.filter(r=>{let d=parse(r.start);return d.getFullYear()===y&&d.getMonth()===m&&(r.shift||String(shift))===String(shift)});
 let rvBase=0,rvNight=0,rvHours=0;
 monthRv.forEach(r=>{let info=rvRecordInfo(r,salary);rvBase+=info.basePay;rvNight+=info.nightExtra;rvHours+=info.hours});
 let rvTotal=rvBase+rvNight,gross=base+bonusPay+harmPay+nightExtra+holidayExtra+rvTotal,net=gross*(1-tax/100);
 $('salaryTitle').textContent=`Предварительный расчёт · ${MONTHS[m]} ${y}`;
 let rows=[['Окладная часть',money(base)],['Премия (пропорционально факту)',money(bonusPay)],['Вредность',money(harmPay)],['Ночная доплата по графику',money(nightExtra)],['Доплата за праздничные часы',money(holidayExtra)],['Оплата за работу в выходной (РВ)',money(rvBase)],['Ночная доплата за РВ',money(rvNight)],['Начислено ориентировочно',money(gross)],['После НДФЛ '+tax+'%',money(net)]];
 $('salaryResult').innerHTML=rows.map((x,i)=>`<div class="kpi"><span class="small">${x[0]}</span><b style="${i>=7?'color:var(--green)':''}">${x[1]}</b></div>`).join('');
 $('salaryResult').insertAdjacentHTML('beforeend',`<div class="kpi"><span class="small">Часовая ставка</span><b>${money(rate)}</b></div><div class="kpi"><span class="small">График / факт</span><b>${fmt(v.scheduled)} / ${fmt(v.worked)} ч</b></div><div class="kpi"><span class="small">Часы РВ в месяце</span><b>${fmt(rvHours)} ч</b></div>`);
 let firstHalf=0;
 for(let day=1;day<=15;day++){let x=yd.daily[iso(new Date(y,m,day,12))];if(x)firstHalf+=x.hours}
 rvRecords.forEach(r=>{let d=parse(r.start);if(d.getFullYear()===y&&d.getMonth()===m&&d.getDate()<=15&&(r.shift||String(shift))===String(shift))firstHalf+=rvRecordInfo(r,salary).hours});
 let av=paydayFor(y,m,21,shift),nm=m===11?0:m+1,ny=m===11?y+1:y,zp=paydayFor(ny,nm,7,shift);
 let avPay=Math.min(gross,rate*firstHalf),zpPay=Math.max(0,gross-avPay);
 let pd=d=>`${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()}`;
 if($('paySplit')){$('paySplit').innerHTML=[[`Аванс · ${pd(av.d)}${av.moved?` (перенесено с ${pd(av.orig)})`:''}`,money(avPay)],[`Зарплата · ${pd(zp.d)}${zp.moved?` (перенесено с ${pd(zp.orig)})`:''}`,money(zpPay)]].map(x=>`<div class="kpi"><span class="small">${x[0]}</span><b>${x[1]}</b></div>`).join('')}
}