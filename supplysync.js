
'use strict';
/* «Комплектация поставок» в разделе «Стройка». Когда в комплектации у позиции выбрана фирма и указаны даты оплаты и доставки, в Стройке (этап «Комплектация поставок») создаются две связанные задачи:
   «Закуп <позиция> "<фирма>"» в день оплаты и «Доставка <позиция> "<фирма>"» в день доставки. Расстояние между ними держится по датам (связь «после» с задержкой).
   При смене дат, фирмы или названия задачи обновляются; если выбор отменён, позицию удалили или дату стёрли, ненужные задачи удаляются. Задачи помечены в заметке служебной меткой «@пост:», по ней они находятся.
   Закуп создаётся сразу с галочкой «Готово» (дата оплаты поставлена, значит оплата произошла); если галочку снять, задача живёт по обычным правилам. Дата закупа всегда следует за датой оплаты.
   Доставка остаётся без галочки, пока товар не получен. Поставили галочку: задача больше не двигается и не удаляется синхронизацией, дата остаётся фактической.
   Если доставка не отмечена и её дата уже прошла, система переносит её на сегодня; синхронизация этот перенос не откатывает.
   Поля «Ссылка на файл» (докупка) и «Ссылка на смету» (предложение) скрыты: файлы грузятся на Яндекс Диск.
   Синхронизация запускается и при открытии раздела «Комплектация» (не чаще раза в минуту), поэтому задачи появляются даже без правок.
   Докупка: даты оплаты и доставки проставлены по факту, поэтому задачи «Закуп <докупка> "<фирма>"» и «Доставка <докупка> "<фирма>"» создаются сразу с галочкой «Готово» и держат эти даты. */
(function(){
if(typeof document==='undefined'||!window.DIO||typeof transport==='undefined'||typeof state==='undefined')return;
const D=window.DIO,oF=D.fcall;
try{const sty=document.createElement('style');sty.textContent='label:has(#or_u),label:has(#so_url){display:none!important}';document.head.appendChild(sty);}catch(e){}
const STAGE='Комплектация поставок',MK='@пост:';
const days=(a,b)=>Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/864e5);
const dj=v=>{try{return JSON.stringify(JSON.parse(v||'[]'));}catch(e){return '[]';}};
const srv=async(a,p)=>{
 const r=await transport({action:a,payload:p||{},token:token});
 if(!r||!r.ok){const m=String(r&&r.error||'Сервер не ответил');if(m.indexOf('AUTH:')===0)signoutLocal();throw Error(m);}
 return r.data;
};
let busy=false,pid0=null,timer=0;
function schedule(pid){pid0=pid;clearTimeout(timer);timer=setTimeout(run,1500);}
async function run(){
 if(busy){timer=setTimeout(run,1500);return;}
 const pid=pid0;pid0=null;
 if(!pid||!state)return;
 if(typeof manage==='function'&&!manage(pid))return;
 busy=true;
 try{
  const r=await sync(pid);
  if(r.n){
   try{await reload();}catch(e){}
   try{render();}catch(e){}
   toast('Комплектация поставок: создано '+r.c+', обновлено '+r.u+', удалено '+r.d);
  }
 }catch(e){toast('Комплектация поставок: '+(e.message||String(e)));}
 finally{busy=false;}
}
async function sync(pid){
 const res={c:0,u:0,d:0,n:0};
 const d=await oF('supplyGet',{projectId:pid},60000);
 const items=d.items||[],offers=d.offers||[],want=[];
 items.forEach(i=>{
  const ch=offers.find(o=>o.id===i.chosen&&o.itemId===i.id);
  if(!ch)return;
  const co=String(ch.company||'').trim(),lab=String(i.title||'').trim()+(co?' "'+co+'"':'');
  const pay=String(i.payDate||'').slice(0,10),del=String(i.deliveryDate||'').slice(0,10);
  if(pay)want.push({key:i.id+':b',title:'Закуп '+lab,date:pay,after:'',buy:true});
  if(del)want.push({key:i.id+':d',title:'Доставка '+lab,date:del,after:pay?i.id+':b':''});
  const ty=(d.types||[]).find(x=>String(x.title)==='@поз:'+i.id);
  if(ty){
   const sids=new Set((d.stages||[]).filter(x=>x.typeId===ty.id).map(x=>x.id));
   (d.orders||[]).filter(o=>sids.has(o.stageId)&&String(o.title||'').charAt(0)!=='@').forEach(o=>{
    const nm=String(o.title).trim()+(co?' "'+co+'"':''),pd=String(o.payDate||'').slice(0,10),dd=String(o.deliveryDate||'').slice(0,10);
    if(pd)want.push({key:o.id+':q',title:'Закуп '+nm,date:pd,after:'',buy:true});
    if(dd)want.push({key:o.id+':a',title:'Доставка '+nm,date:dd,after:'',buy:true});
   });
  }
 });
 let s=await srv('state',{});
 const mine=()=>s.tasks.filter(t=>t.projectId===pid);
 const marks=mine().filter(t=>String(t.note||'').indexOf(MK)===0);
 if(!want.length&&!marks.length)return res;
 const rootStage=()=>mine().find(t=>!t.parentId&&t.title===STAGE);
 let stage=rootStage();
 if(!stage){
  const ds=want.map(w=>w.date).sort();
  await srv('taskCreate',{projectId:pid,title:STAGE,start:ds[0],end:ds[ds.length-1],assigneeId:'',deps:[],lag:0,kind:'stage',section:'build',calendarEnabled:false});
  res.n++;
  s=await srv('state',{});stage=rootStage();
  if(!stage)throw Error('не удалось создать этап «'+STAGE+'»');
 }
 if((s.sections||{})[stage.id]!=='build'){await srv('sectionSet',{id:stage.id,section:'build'});res.n++;}
 const byKey=new Map(),ids=new Map(),dates=new Map(),newBuy=[],today=new Date().toLocaleDateString('sv-SE');
 marks.forEach(t=>byKey.set(String(t.note).slice(MK.length).split('\n')[0].trim(),t));
 for(const w of want){
  let t=byKey.get(w.key)||mine().find(x=>x.parentId===stage.id&&x.title===w.title);
  let eff=w.date;
  if(t&&!w.buy&&t.status!=='Готово'&&w.date<today&&t.start>=w.date)eff=t.start;
  let deps=[],lag=0;
  if(w.after&&ids.has(w.after)){
   const diff=days(dates.get(w.after),eff);
   if(diff>=1){deps=[ids.get(w.after)];lag=diff-1;}
  }
  if(!t){
   const id=await srv('taskCreate',{projectId:pid,parentId:stage.id,title:w.title,note:MK+w.key,start:w.date,end:w.date,assigneeId:'',deps:deps,lag:lag,kind:'task',calendarEnabled:false,section:'build'});
   ids.set(w.key,id);dates.set(w.key,w.date);if(w.buy)newBuy.push(id);res.c++;res.n++;
   continue;
  }
  if(t.status==='Готово'&&!w.buy){ids.set(w.key,t.id);dates.set(w.key,t.start);continue;}
  ids.set(w.key,t.id);dates.set(w.key,eff);
  const diffs=t.title!==w.title||t.start!==eff||t.end!==eff||dj(t.deps)!==JSON.stringify(deps)||Number(t.lag||0)!==lag;
  if(diffs){
   s=await srv('state',{});
   const t2=s.tasks.find(x=>x.id===t.id)||t;
   await srv('taskUpdate',{id:t.id,version:t2.version,projectId:pid,parentId:stage.id,title:w.title,start:eff,end:eff,assigneeId:t2.assigneeId||'',deps:deps,lag:lag,status:t2.status||'В работе',calendarEnabled:t2.calendarEnabled==='true'});
   res.u++;res.n++;
  }
 }
 const keep=new Set(want.map(w=>w.key));
 for(const t of marks){
  const k=String(t.note).slice(MK.length).split('\n')[0].trim();
  if(keep.has(k)||(t.status==='Готово'&&/:d$/.test(k)))continue;
  s=await srv('state',{});
  const t2=s.tasks.find(x=>x.id===t.id);
  if(!t2)continue;
  await srv('taskDelete',{id:t.id,version:t2.version});
  res.d++;res.n++;
 }
 if(newBuy.length){
  s=await srv('state',{});
  for(const id of newBuy){
   const t2=s.tasks.find(x=>x.id===id);if(!t2)continue;
   await srv('taskUpdate',{id:id,version:t2.version,projectId:pid,parentId:stage.id,title:t2.title,start:t2.start,end:t2.end,assigneeId:t2.assigneeId||'',deps:[],lag:0,status:'Готово',calendarEnabled:t2.calendarEnabled==='true'});res.n++;
  }
 }
 s=await srv('state',{});
 const sec=s.sections||{};
 for(const id of ids.values()){
  if(sec[id]!=='build'){try{await srv('sectionSet',{id:id,section:'build'});res.n++;}catch(e){}}
 }
 const st2=s.tasks.find(x=>x.id===stage.id),kids=s.tasks.filter(x=>x.parentId===stage.id);
 if(st2&&kids.length){
  const a=kids.map(x=>x.start).sort()[0],b=kids.map(x=>x.end).sort().pop();
  if(st2.start!==a||st2.end!==b){
   try{await srv('taskUpdate',{id:st2.id,version:st2.version,projectId:pid,parentId:'',title:st2.title,start:a,end:b,assigneeId:st2.assigneeId||'',deps:[],lag:Number(st2.lag||0),status:st2.status||'В работе',calendarEnabled:st2.calendarEnabled==='true'});res.n++;}catch(e){}
  }
 }
 return res;
}
const lastOpen={};
D.fcall=function(name,params){
 const r=oF.apply(this,arguments);
 if(name==='supplyGet'&&params&&params.projectId&&Date.now()-(lastOpen[params.projectId]||0)>60000){
  lastOpen[params.projectId]=Date.now();
  Promise.resolve(r).then(()=>schedule(params.projectId)).catch(()=>{});
 }
 if(name==='supplyDo'&&params&&params.projectId&&/item|choose|offer|order/i.test(String(params.op||''))){
  Promise.resolve(r).then(()=>schedule(params.projectId)).catch(()=>{});
 }
 return r;
};
})();
