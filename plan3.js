
'use strict';
/* Режим планирования: полный экран, подзадачи пачкой и доп. соглашение в окне полосы.
   - «На весь экран» в панели планирования: график занимает весь экран, панель «Загрузить / Отменить / Выйти» остаётся сверху, выход по Esc.
   - Кнопка «+» у строки (рядом с ✕): окно «Подзадачи» — названия по одному в строке, все на срок родителя или цепочкой. Подзадачи создаются на сервере сразу.
   - В окне полосы (нажатие на этап): переключатель «Это доп. соглашение» с номером, датой и основным этапом. Сумма берётся из поля суммы, запись идёт в выплаты (@Q, x=1), как в форме выплаты. */
(function(){
const D=window.DIO;
if(!D||typeof state==='undefined'||typeof render==='undefined'||typeof call==='undefined'||typeof showForm==='undefined')return;
const E=esc,CT='@дог:',NL=String.fromCharCode(10);
const st=document.createElement('style');
st.textContent='body.p3fs{overflow:hidden}body.p3fs #ganttRoot{position:fixed;left:0;top:0;right:0;bottom:0;z-index:1500;box-sizing:border-box;padding:8px 10px;margin:0;border-radius:0;background:var(--panel-solid,#fff);overflow:auto}#ganttRoot .gantt.pl .glabel{padding-right:64px!important}.plsub{position:absolute;right:34px;top:50%;transform:translateY(-50%);width:24px;height:24px;min-height:0;padding:0;border-radius:50%;line-height:1;font-size:16px;color:var(--accent);border:1px solid var(--line);background:var(--panel);cursor:pointer}.plsub:hover{background:var(--accent);color:#fff}';
document.head.appendChild(st);
const num=v=>{const n=Number(String(v===null||v===undefined?'':v).split(' ').join('').split(',').join('.'));return isFinite(n)?n:0;};
const norm=v=>{const t=String(v||'').split(' ').join('').split(',').join('.');return t===''?'':(isFinite(Number(t))?t:'');};
const msg=e=>String((e&&e.message)||e||'неизвестная ошибка');
const alive=x=>x&&x.deleted!=='true'&&x.deleted!==true;
const jp=s=>{try{return JSON.parse(s||'{}')||{};}catch(e){return {};}};
const cmp=(a,b)=>String(a.start).localeCompare(String(b.start))||String(a.title).localeCompare(String(b.title),'ru');
const kindOfT=t=>(typeof window.kindOf==='function')?window.kindOf(t):(t.kind||(t.parentId?'task':'stage'));
let L={pid:'',types:[],stages:[],orders:[]},LASTBAR='';
const oF=D.fcall;
D.fcall=function(name,params){
 const p=oF.apply(this,arguments);
 if(name==='supplyGet')Promise.resolve(p).then(d=>{if(d&&d.types)L={pid:(params&&params.projectId)||'',types:d.types||[],stages:d.stages||[],orders:d.orders||[]};}).catch(()=>{});
 return p;
};
const sgetP=pid=>D.fcall('supplyGet',{projectId:pid},60000);
const sdo=(pid,op,pl)=>D.fcall('supplyDo',Object.assign({op:op,projectId:pid},pl),60000);
window.addEventListener('pointerdown',e=>{const b=e.target&&e.target.closest?e.target.closest('.bar[data-id]'):null;if(b)LASTBAR=b.dataset.id;},true);

/* ---------- полный экран ---------- */
const FS={on:false};
const planning=()=>!!document.querySelector('.plbar [data-pl="push"]');
function applyFs(){
 document.body.classList.toggle('p3fs',FS.on);
 const sc=document.querySelector('#ganttRoot .gantt-scroll');
 if(!sc)return;
 if(FS.on){
  if(sc.dataset.p3===undefined){sc.dataset.p3='1';sc.dataset.p3h=sc.style.height||'';sc.dataset.p3m=sc.style.maxHeight||'';}
  sc.style.setProperty('max-height','none','important');
  sc.style.setProperty('height',Math.max(200,window.innerHeight-sc.getBoundingClientRect().top-14)+'px','important');
 }else if(sc.dataset.p3!==undefined){
  sc.style.removeProperty('height');sc.style.removeProperty('max-height');
  if(sc.dataset.p3h)sc.style.height=sc.dataset.p3h;
  if(sc.dataset.p3m)sc.style.maxHeight=sc.dataset.p3m;
  delete sc.dataset.p3;delete sc.dataset.p3h;delete sc.dataset.p3m;
 }
}
function paint(){
 if(!planning()){FS.on=false;applyFs();return;}
 const pb=document.querySelector('.plbar');
 if(pb&&!pb.querySelector('[data-p3="fs"]')){
  const b=document.createElement('button');
  b.type='button';b.dataset.p3='fs';b.textContent=FS.on?'Свернуть':'На весь экран';
  pb.insertBefore(b,pb.querySelector('small')||null);
 }
 applyFs();
 document.querySelectorAll('#ganttRoot .gantt.pl .grow').forEach(row=>{
  const bar=row.querySelector('.bar[data-id]'),lb=row.querySelector('.glabel');
  if(!bar||!lb||lb.querySelector('.plsub'))return;
  const t=state.tasks.find(x=>x.id===bar.dataset.id);
  if(!t||kindOfT(t)==='sub')return;
  const b=document.createElement('button');
  b.type='button';b.className='plsub';b.dataset.p3='sub';b.dataset.id=t.id;b.title='Добавить подзадачи (несколько за раз)';b.textContent='+';
  lb.appendChild(b);
 });
}
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&FS.on&&!(document.getElementById('dialog')&&document.getElementById('dialog').open)){FS.on=false;paint();}});
window.addEventListener('resize',()=>{if(FS.on)applyFs();});
const oR=render;
render=function(){const r=oR.apply(this,arguments);try{paint();}catch(e){}return r;};

/* ---------- подзадачи пачкой ---------- */
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
function openSub(id){
 const par=state.tasks.find(x=>x.id===id);
 if(!par)return;
 const child=kindOfT(par)==='stage'?'task':'sub';
 showForm('<h2>Подзадачи: '+E(par.title)+'</h2><p class="notice">Срок родителя: '+E(par.start)+' – '+E(par.end)+'. Подзадачи создаются на сервере сразу, остальные правки остаются в черновике.</p>'
  +'<label>Названия (по одной в строке)<textarea id="p3_t" rows="6" required></textarea></label>'
  +'<label>Как расставить<select id="p3_m"><option value="all">Все на весь срок родителя</option><option value="seq">Цепочкой, одна за другой</option></select></label>'
  +'<div class="formgrid"><label>Начало цепочки<input id="p3_s" type="date" value="'+E(par.start)+'"></label><label>Дней на каждую<input id="p3_d" inputmode="numeric" value="1"></label></div>',async()=>{
  const lines=$('p3_t').value.split(NL).map(x=>x.trim()).filter(Boolean).slice(0,40);
  if(!lines.length)throw Error('Укажите хотя бы одно название');
  const seq=$('p3_m').value==='seq',d=Math.max(1,Math.round(num($('p3_d').value))||1);
  let cur=$('p3_s').value||par.start;
  if(cur<par.start)cur=par.start;
  if(cur>par.end)cur=par.end;
  let prev='',n=0;
  for(const title of lines){
   let ns=par.start,ne=par.end;
   if(seq){ns=cur;ne=plus(cur,d-1);if(ne>par.end)ne=par.end;if(ns>ne)ns=ne;cur=plus(ne,1);if(cur>par.end)cur=par.end;}
   toast('Создаю '+(n+1)+' из '+lines.length+': '+title);
   const nid=await call('taskCreate',{projectId:par.projectId,parentId:par.id,title:cap(title),start:ns,end:ne,assigneeId:par.assigneeId||'',deps:(seq&&prev)?[prev]:[],lag:0,kind:child,calendarEnabled:false});
   prev=(typeof nid==='string')?nid:'';
   n++;
  }
  try{$('dialog').close();}catch(e){}
  try{await reload();}catch(e){}
  try{render();}catch(e){}
  toast('Добавлено подзадач: '+n);
 });
}

/* ---------- доп. соглашение в окне полосы ---------- */
function groupIds(t,ts){
 const sm=state.sections||{},roots=ts.filter(x=>!x.parentId&&sm[x.id]==='build');
 const par=new Map(roots.map(x=>[x.id,x.id])),by=new Map(ts.map(x=>[x.id,x]));
 const find=x=>{while(par.get(x)!==x)x=par.get(x);return x;};
 const top=id=>{let c=by.get(id),n=0;while(c&&c.parentId&&n<12){c=by.get(c.parentId);n++;}return c?c.id:null;};
 ts.forEach(x=>{const a=top(x.id);if(!a||!par.has(a))return;arr(x.deps).forEach(dd=>{const b=top(dd);if(!b||!par.has(b))return;const ra=find(a),rb=find(b);if(ra!==rb)par.set(ra,rb);});});
 if(!par.has(t.id))return [];
 const me=find(t.id);
 return roots.filter(x=>find(x.id)===me).map(x=>x.id);
}
function qOf(tid){return L.orders.find(o=>alive(o)&&o.title==='@Q'&&jp(o.note).t===tid)||null;}
function dsBlock(t){
 const q=qOf(t.id),j=q?jp(q.note):{},on=!!j.x;
 const xs=new Set(L.orders.filter(o=>alive(o)&&o.title==='@Q'&&jp(o.note).x).map(o=>jp(o.note).t));
 const sm=state.sections||{};
 const opts=state.tasks.filter(x=>x.projectId===t.projectId&&!x.parentId&&sm[x.id]==='build'&&x.id!==t.id&&!xs.has(x.id)).sort(cmp)
  .map(x=>'<option value="'+E(x.id)+'"'+(j.b===x.id?' selected':'')+'>'+E(x.title)+'</option>').join('');
 return {on:on,html:'<label class="check"><input type="checkbox" id="p3_x"'+(on?' checked':'')+'><span>Это доп. соглашение (сумма из поля выше прибавляется к стоимости договора, в аванс и расчёт не входит)</span></label>'
  +'<div id="p3_xb" class="'+(on?'':'hidden')+'"><div class="formgrid"><label>Номер доп. соглашения<input id="p3_n" maxlength="40" value="'+E(j.n||'')+'"></label><label>Дата доп. соглашения<input id="p3_nd" type="date" value="'+E(j.nd||today())+'"></label></div>'
  +'<label>К какому этапу относится (необязательно)<select id="p3_b"><option value="">— не выбрано —</option>'+opts+'</select></label>'
  +'<label>Сумма этого этапа по основному договору, ₽ (справочно)<input id="p3_bs" inputmode="decimal" value="'+E(j.bs||'')+'"></label>'
  +'<p class="notice">Доп. соглашение записывается на сервер сразу при сохранении этого окна. Сроки доп. работ берутся из этапа, сумма из поля выше.</p></div>'};
}
async function saveDs(tid,v){
 const t0=state.tasks.find(x=>x.id===tid);
 if(!t0)throw Error('этап не найден');
 const pid=t0.projectId,d=await sgetP(pid);
 const tmap=new Map((d.types||[]).filter(alive).map(x=>[x.id,x])),smap=new Map((d.stages||[]).filter(alive).map(s=>[s.id,s]));
 const Hs=(d.orders||[]).filter(o=>alive(o)&&o.title==='@H').map(o=>{const s=smap.get(o.stageId),ty=s&&tmap.get(s.typeId);return (ty&&String(ty.title).indexOf(CT)===0)?{o:o,j:jp(o.note)}:null;}).filter(Boolean);
 const ids=groupIds(t0,state.tasks.filter(x=>x.projectId===pid)),H=Hs.find(h=>ids.indexOf(h.j.g)>=0);
 if(!H)throw Error('нет шапки подрядчика: заполните «✎ Данные» в разделе');
 const q=(d.orders||[]).find(o=>alive(o)&&o.title==='@Q'&&o.stageId===H.o.stageId&&jp(o.note).t===tid);
 const base={discount:'',partner:'',payDate:'',deliveryDate:'',fileUrl:''};
 if(v.on){
  const note=Object.assign({},q?jp(q.note):{},{t:tid,x:1,n:v.n,nd:v.nd,ds:t0.start,de:t0.end});
  if(v.b)note.b=v.b;else delete note.b;
  if(v.bs!=='')note.bs=v.bs;else delete note.bs;
  if(!('pd' in note))note.pd=0;
  if(q)await sdo(pid,'orderEdit',Object.assign({id:q.id,title:q.title,note:JSON.stringify(note),amount:v.amt,discount:q.discount||'',partner:q.partner||'',payDate:q.payDate||'',deliveryDate:q.deliveryDate||'',fileUrl:q.fileUrl||''}));
  else await sdo(pid,'orderAdd',Object.assign({stageId:H.o.stageId,title:'@Q',note:JSON.stringify(note),amount:v.amt},base));
 }else if(q){
  const note=jp(q.note);
  note.x=0;['n','nd','ds','de','b','bs'].forEach(k=>{delete note[k];});
  await sdo(pid,'orderEdit',{id:q.id,title:q.title,note:JSON.stringify(note),amount:q.amount||'',discount:q.discount||'',partner:q.partner||'',payDate:q.payDate||'',deliveryDate:q.deliveryDate||'',fileUrl:q.fileUrl||''});
 }
 try{if(typeof window.fzReload==='function')await window.fzReload();}catch(e){}
 try{render();}catch(e){}
 toast(v.on?'Доп. соглашение записано':'Отметка доп. соглашения снята');
}
const oSF=showForm;
showForm=function(body,fn){
 let wired=null;
 try{
  if(typeof body==='string'&&typeof fn==='function'&&body.indexOf("id='pl_s'")>=0&&body.indexOf("id='pl_d'")>=0&&body.indexOf("id='pl_a'")>=0){
   const t=state.tasks.find(x=>x.id===LASTBAR);
   if(t&&!t.parentId&&(state.sections||{})[t.id]==='build'){
    const blk=dsBlock(t),f0=fn,had=blk.on;
    body=body+blk.html;
    wired=true;
    fn=async function(){
     const x=document.getElementById('p3_x');
     const v=x?{on:x.checked,n:($('p3_n')||{}).value||'',nd:($('p3_nd')||{}).value||'',b:($('p3_b')||{}).value||'',bs:norm(($('p3_bs')||{}).value),amt:norm(($('pl_a')||{}).value)}:null;
     if(v&&v.on&&!v.amt)throw Error('Укажите сумму доп. соглашения в поле «Сумма выплаты этапа»');
     const r=await f0.apply(this,arguments);
     if(v&&(v.on||had)){try{await saveDs(t.id,v);}catch(e){toast('Доп. соглашение не записалось: '+msg(e));}}
     return r;
    };
   }
  }
 }catch(e){wired=null;}
 const args=Array.prototype.slice.call(arguments);
 args[0]=body;args[1]=fn;
 const res=oSF.apply(this,args);
 if(wired){
  try{const x=document.getElementById('p3_x');if(x)x.addEventListener('change',()=>{const b=document.getElementById('p3_xb');if(b)b.classList.toggle('hidden',!x.checked);});}catch(e){}
 }
 return res;
};

/* ---------- нажатия ---------- */
window.addEventListener('click',e=>{
 const t=e.target;
 if(!t||!t.closest)return;
 const b=t.closest('[data-p3]');
 if(!b)return;
 e.stopImmediatePropagation();e.preventDefault();
 if(b.dataset.p3==='fs'){FS.on=!FS.on;paint();b.textContent=FS.on?'Свернуть':'На весь экран';}
 else if(b.dataset.p3==='sub')openSub(b.dataset.id);
},true);
try{paint();}catch(e){}
})();
