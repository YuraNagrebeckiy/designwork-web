'use strict';
/* Планирование на графике «Весь проект» (только админ и руководитель).
   Кнопка «Планирование» рядом с «Весь проект». Все правки идут в черновик, на сервер ничего не уходит, пока не нажата «Загрузить»:
   - потянуть полосу: сдвиг (вместе со вложенными), потянуть край: срок;
   - потянуть кружок у края полосы на другую строку: связь (строка подсвечивается при наведении, связь ставится сама);
     повторное соединение уже связанных этапов убирает связь;
   - кнопка ✕ в названии строки: убрать лишний этап (вместе со вложенными);
   - нажать полосу: окно со сроками, связями, паузой и суммой выплаты.
   «Загрузить» записывает черновик на сервер за один проход и выходит из режима: дальше всё работает как обычно. */
(function(){
const D=window.DIO;
if(!D||typeof state==='undefined'||typeof render==='undefined'||typeof call==='undefined')return;
const E=esc,CT='@дог:';
const st=document.createElement('style');
st.textContent='.pl-ch{outline:2px dashed var(--accent);outline-offset:1px}.plbar{display:inline-flex;flex-wrap:wrap;align-items:center;gap:6px;margin-left:6px}.plbar small{color:var(--muted)}.plbar button.primary{min-height:30px}#ganttRoot .bar[data-pl]{cursor:grab;touch-action:none}#ganttRoot .bar[data-pl] .yh{position:absolute;top:0;bottom:0;width:6px;cursor:ew-resize;background:rgba(0,0,0,.25)}#ganttRoot .bar[data-pl] .yh.l{left:0}#ganttRoot .bar[data-pl] .yh.r{right:0}.plk{position:absolute;top:11px;width:12px;height:12px;box-sizing:border-box;border-radius:50%;background:var(--panel);border:2px solid var(--accent);z-index:6;cursor:crosshair;touch-action:none}.plk:hover,.plk.on{background:var(--accent);transform:scale(1.35)}.grow.pl-hot .bar{outline:3px solid #2a9d8f;outline-offset:1px}.grow.pl-bad .bar{outline:3px solid #d64545;outline-offset:1px}#ganttRoot .gantt.pl .glabel{position:relative;padding-right:34px!important}.pldel{position:absolute;right:4px;top:50%;transform:translateY(-50%);width:24px;height:24px;min-height:0;padding:0;border-radius:50%;line-height:1;font-size:14px;color:#d64545;border:1px solid var(--line);background:var(--panel);cursor:pointer}.pldel:hover{background:#d64545;color:#fff}#pltip{position:fixed;z-index:2147483000;background:var(--ink);color:var(--panel);padding:3px 8px;border-radius:6px;font-size:12px;pointer-events:none}#pllk{position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:2147482000}#plprog{position:fixed;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom) + 12px);z-index:2147483000;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:12px;padding:10px 12px;box-shadow:0 4px 18px rgba(0,0,0,.25);font-size:14px}#plprog i{display:block;height:6px;border-radius:99px;background:var(--accent);width:0;margin-top:6px;transition:width .2s}';
document.head.appendChild(st);
const num=v=>{const n=Number(String(v===null||v===undefined?'':v).split(' ').join('').split(',').join('.'));return isFinite(n)?n:0;};
const norm=v=>{const t=String(v||'').split(' ').join('').split(',').join('.');return t===''?'':(isFinite(Number(t))?t:'');};
const ruD=d=>d?String(d).slice(8,10)+'.'+String(d).slice(5,7)+'.'+String(d).slice(0,4):'';
const msg=e=>String((e&&e.message)||e||'неизвестная ошибка');
const alive=x=>x&&x.deleted!=='true'&&x.deleted!==true;
const jp=s=>{try{return JSON.parse(s||'{}')||{};}catch(e){return {};}};
const role=()=>(state&&state.me)?(state.me.roleReal||state.me.role||''):'';
const canPlan=()=>role()==='admin'||role()==='manager';
const kindOfT=t=>(typeof window.kindOf==='function')?window.kindOf(t):(t.kind||(t.parentId?'task':'stage'));
const PL={on:false,pid:''};
const DR=new Map(),DEL=new Set(),DELR=new Set();
const cur=t=>({start:t.start,end:t.end,deps:arr(t.deps).slice(),lag:Number(t.lag||0)});
const same=(a,b)=>a.start===b.start&&a.end===b.end&&a.lag===b.lag&&JSON.stringify(a.deps.slice().sort())===JSON.stringify(b.deps.slice().sort());
const changed=d=>!same(d.o,d.f);
const isAll=()=>{const b=document.querySelector('#ganttRoot .gtb b');return !!b&&b.textContent==='Весь проект';};
const inPlan=()=>PL.on&&isAll()&&canPlan();
const nChanges=()=>[...DR.entries()].filter(([id,d])=>!DEL.has(id)&&(changed(d)||d.amt!==undefined)).length+DELR.size;
function resetAll(){DR.clear();DEL.clear();DELR.clear();}
function resetIfOtherProject(){if(PL.pid!==projectId){resetAll();PL.pid=projectId;PL.on=false;}}
function applyDraft(){
 if(!state)return;
 if(DR.size)DR.forEach((d,id)=>{const t=state.tasks.find(x=>x.id===id);if(!t)return;t.start=d.f.start;t.end=d.f.end;t.deps=JSON.stringify(d.f.deps);t.lag=String(d.f.lag);});
 if(DEL.size)state.tasks.forEach(t=>{const a=arr(t.deps);if(a.some(i=>DEL.has(i)))t.deps=JSON.stringify(a.filter(i=>!DEL.has(i)));});
}
function setF(t,patch){
 let d=DR.get(t.id);
 if(!d){d={o:cur(t),f:cur(t),amt:undefined};DR.set(t.id,d);}
 Object.assign(d.f,patch);
 t.start=d.f.start;t.end=d.f.end;t.deps=JSON.stringify(d.f.deps);t.lag=String(d.f.lag);
 if(!changed(d)&&d.amt===undefined)DR.delete(t.id);
}
const tasksOf=t=>state.tasks.filter(x=>x.projectId===t.projectId&&!DEL.has(x.id));
function descOf(t,ts){const o=[],q=[t.id];while(q.length){const c=q.shift();ts.forEach(x=>{if(x.parentId===c){o.push(x);q.push(x.id);}});}return o;}
function isAnc(x,y,ts){let p=x.parentId?ts.find(z=>z.id===x.parentId):null,n=0;while(p&&n++<10){if(p.id===y.id)return true;p=p.parentId?ts.find(z=>z.id===p.parentId):null;}return false;}
function moveBy(t,dd){
 if(!dd)return;
 const ts=tasksOf(t);
 [t].concat(descOf(t,ts)).forEach(x=>setF(x,{start:plus(x.start,dd),end:plus(x.end,dd)}));
}
function clampKids(p){
 const ts=tasksOf(p),q=[p];
 while(q.length){
  const c=q.shift();
  ts.filter(k=>k.parentId===c.id).forEach(k=>{
   if(days(k.start,k.end)>days(c.start,c.end))setF(k,{start:c.start,end:c.end});
   else if(k.start<c.start)moveBy(k,days(k.start,c.start));
   else if(k.end>c.end)moveBy(k,-days(c.end,k.end));
   q.push(k);
  });
 }
}
function settle(pid){
 const ts=state.tasks.filter(x=>x.projectId===pid&&!DEL.has(x.id)),by=new Map(ts.map(x=>[x.id,x]));
 for(let it=0;it<80;it++){
  let ch=false;
  ts.forEach(x=>arr(x.deps).forEach(did=>{
   const y=by.get(did);
   if(!y||y.id===x.id||isAnc(x,y,ts)||isAnc(y,x,ts))return;
   const s=plus(y.end,1+Number(x.lag||0));
   if(s>x.start){moveBy(x,days(x.start,s));ch=true;}
  }));
  ts.forEach(x=>{
   const p=x.parentId?by.get(x.parentId):null;
   if(!p)return;
   if(x.start<p.start){setF(p,{start:x.start});ch=true;}
   if(x.end>p.end){setF(p,{end:x.end});ch=true;}
  });
  if(!ch)break;
 }
}
function dependsOn(a,b,ts,seen){
 seen=seen||new Set();
 if(seen.has(a.id))return false;seen.add(a.id);
 return arr(a.deps).some(id=>{if(id===b.id)return true;const x=ts.find(z=>z.id===id);return x?dependsOn(x,b,ts,seen):false;});
}
function editDates(t,ns,ne){
 const dur=days(t.start,t.end),nd=days(ns,ne);
 if(nd===dur)moveBy(t,days(t.start,ns));
 else{setF(t,{start:ns,end:ne});clampKids(t);}
}
function linkOk(srcId,tgtId){
 if(!srcId||!tgtId||srcId===tgtId)return false;
 const s=state.tasks.find(x=>x.id===srcId),t=state.tasks.find(x=>x.id===tgtId);
 if(!s||!t||s.projectId!==t.projectId)return false;
 const ts=tasksOf(s);
 if(kindOfT(s)!==kindOfT(t)||isAnc(s,t,ts)||isAnc(t,s,ts))return false;
 return !dependsOn(s,t,ts);
}
function toggleLink(srcId,tgtId){
 const s=state.tasks.find(x=>x.id===srcId),t=state.tasks.find(x=>x.id===tgtId);
 if(!s||!t)return;
 const deps=arr(t.deps);
 if(deps.indexOf(srcId)>=0){setF(t,{deps:deps.filter(x=>x!==srcId)});toast('Связь убрана: «'+s.title+'» → «'+t.title+'»');}
 else{setF(t,{deps:deps.concat(srcId)});settle(t.projectId);toast('Связь: «'+s.title+'» → «'+t.title+'»');}
 render();
}
function markDelete(id){
 const t=state.tasks.find(x=>x.id===id);
 if(!t)return;
 const ts=tasksOf(t),ds=descOf(t,ts);
 if(ds.length&&!confirm('Убрать «'+t.title+'» вместе с вложенными ('+ds.length+')? Это попадёт на сервер после «Загрузить».'))return;
 [t].concat(ds).forEach(x=>DEL.add(x.id));
 DELR.add(t.id);
 render();
}

/* ---------- панель на графике ---------- */
function paint(){
 resetIfOtherProject();
 document.querySelectorAll('.plbar').forEach(x=>x.remove());
 document.querySelectorAll('#ganttRoot .plk,#ganttRoot .pldel').forEach(x=>x.remove());
 const b=document.querySelector('#ganttRoot .gtb b'),tb=b&&b.closest('.gtb');
 if(!tb||!isAll()||!canPlan()){return;}
 const n=nChanges();
 const sp=document.createElement('span');
 sp.className='plbar';
 if(!PL.on)sp.innerHTML='<button type="button" data-pl="on" title="Сроки, связи, суммы и удаление этапов копятся в черновике и отправляются одной кнопкой">Планирование'+(n?' ('+n+')':'')+'</button>';
 else sp.innerHTML='<button type="button" class="primary" data-pl="push"'+(n?'':' disabled')+'>Загрузить'+(n?' ('+n+')':'')+'</button><button type="button" data-pl="reset"'+(n?'':' disabled')+'>Отменить</button>'+(DELR.size?'<button type="button" data-pl="undel">Вернуть удалённые ('+DELR.size+')</button>':'')+'<button type="button" data-pl="off">Выйти</button><small>Тяните полосу и край, кружок у полосы на другую строку: связь, ✕: убрать этап, нажатие: сроки и сумма. Пока не нажата «Загрузить», на сервер ничего не уходит.</small>';
 tb.appendChild(sp);
 const g=document.querySelector('#ganttRoot .gantt');
 if(g)g.classList.toggle('pl',PL.on);
 if(!PL.on)return;
 document.querySelectorAll('#ganttRoot .gantt .grow').forEach(row=>{
  const bar=row.querySelector('.bar[data-id]');
  if(!bar)return;
  bar.dataset.pl='1';
  const id=bar.dataset.id,d=DR.get(id);
  bar.classList.toggle('pl-ch',!!(d&&(changed(d)||d.amt!==undefined)));
  if(!bar.querySelector('.yh')&&parseFloat(bar.style.width)>14)['l','r'].forEach(s=>{const h=document.createElement('span');h.className='yh '+s;bar.appendChild(h);});
  const tr=bar.parentElement,l=parseFloat(bar.style.left)||0,w=parseFloat(bar.style.width)||0;
  if(tr){
   [['l',l-16],['r',l+w+4]].forEach(a=>{const k=document.createElement('span');k.className='plk';k.dataset.id=id;k.dataset.s=a[0];k.style.left=a[1]+'px';k.title=a[0]==='r'?'Потяните на этап, который идёт после этого':'Потяните на этап, после которого идёт этот';tr.appendChild(k);});
  }
  const lb=row.querySelector('.glabel');
  if(lb){const x=document.createElement('button');x.type='button';x.className='pldel';x.dataset.del=id;x.title='Убрать этап';x.textContent='✕';lb.appendChild(x);}
 });
}
const oRender=render;
render=function(){
 resetIfOtherProject();
 applyDraft();
 const full=state?state.tasks:null,hide=!!(full&&DEL.size);
 if(hide)state.tasks=full.filter(t=>!DEL.has(t.id));
 let r;
 try{r=oRender.apply(this,arguments);}finally{if(hide)state.tasks=full;}
 try{paint();}catch(e){}
 return r;
};

/* ---------- перетаскивание полос ---------- */
function dayPx(){
 const bars=[...document.querySelectorAll('#ganttRoot .gantt .bar[data-id]')];
 for(const b of bars){
  const t=state.tasks.find(x=>x.id===b.dataset.id),w=parseFloat(b.style.width);
  if(t&&w>20){const k=days(t.start,t.end)+1;if(k>0)return w/k;}
 }
 return 0;
}
let dg=null,noClick=0,lk=null;
function tip(x,y,s){let t=document.getElementById('pltip');if(!t){t=document.createElement('div');t.id='pltip';document.body.appendChild(t);}t.textContent=s;t.style.left=(x+12)+'px';t.style.top=(y-30)+'px';}
function untip(){const t=document.getElementById('pltip');if(t)t.remove();}
document.addEventListener('pointerdown',e=>{
 if(!inPlan())return;
 const dot=e.target&&e.target.closest?e.target.closest('.plk'):null;
 if(dot){
  e.preventDefault();e.stopPropagation();
  const r=dot.getBoundingClientRect();
  lk={id:dot.dataset.id,side:dot.dataset.s,x0:r.left+r.width/2,y0:r.top+r.height/2,hot:null,dot:dot};
  dot.classList.add('on');
  try{dot.setPointerCapture(e.pointerId);}catch(x){}
  drawLink(e.clientX,e.clientY,false);
  return;
 }
 const b=e.target&&e.target.closest?e.target.closest('.bar[data-pl]'):null;
 if(!b)return;
 const t=state.tasks.find(x=>x.id===b.dataset.id),px=dayPx();
 if(!t||!px)return;
 const h=e.target.closest('.yh');
 dg={b:b,t:t,px:px,mode:h?(h.classList.contains('l')?'l':'r'):'m',x:e.clientX,l0:parseFloat(b.style.left),w0:parseFloat(b.style.width),moved:false,ns:t.start,ne:t.end};
 try{b.setPointerCapture(e.pointerId);}catch(x){}
},true);
function drawLink(x,y,ok){
 let s=document.getElementById('pllk');
 if(!s){s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.id='pllk';document.body.appendChild(s);}
 s.innerHTML='<line x1="'+lk.x0+'" y1="'+lk.y0+'" x2="'+x+'" y2="'+y+'" stroke="'+(ok?'#2a9d8f':'#9b6bd3')+'" stroke-width="3" stroke-dasharray="'+(ok?'':'6 4')+'" stroke-linecap="round"/><circle cx="'+x+'" cy="'+y+'" r="5" fill="'+(ok?'#2a9d8f':'#9b6bd3')+'"/>';
}
function endLink(){
 const s=document.getElementById('pllk');if(s)s.remove();
 document.querySelectorAll('.pl-hot,.pl-bad').forEach(r=>r.classList.remove('pl-hot','pl-bad'));
 if(lk&&lk.dot)lk.dot.classList.remove('on');
}
function hitRow(x,y){
 const els=document.elementsFromPoint?document.elementsFromPoint(x,y):[];
 for(const el of els){
  const row=el.closest?el.closest('#ganttRoot .grow'):null;
  if(row){const b=row.querySelector('.bar[data-id]');if(b)return {row:row,bar:b};}
 }
 return null;
}
document.addEventListener('pointermove',e=>{
 if(lk){
  const h=hitRow(e.clientX,e.clientY);
  document.querySelectorAll('.pl-hot,.pl-bad').forEach(r=>r.classList.remove('pl-hot','pl-bad'));
  lk.hot=null;
  let x=e.clientX,y=e.clientY,ok=false;
  if(h&&h.bar.dataset.id!==lk.id){
   const src=lk.side==='r'?lk.id:h.bar.dataset.id,tgt=lk.side==='r'?h.bar.dataset.id:lk.id;
   ok=linkOk(src,tgt);
   h.row.classList.add(ok?'pl-hot':'pl-bad');
   if(ok){
    lk.hot={src:src,tgt:tgt};
    const r=h.bar.getBoundingClientRect();
    x=lk.side==='r'?r.left:r.right;y=r.top+r.height/2;
   }
  }
  drawLink(x,y,ok);
  return;
 }
 if(!dg)return;
 const dx=e.clientX-dg.x;
 if(Math.abs(dx)>4)dg.moved=true;
 if(!dg.moved)return;
 const dd=Math.round(dx/dg.px),t=dg.t;
 let ns=t.start,ne=t.end;
 if(dg.mode==='m'){ns=plus(t.start,dd);ne=plus(t.end,dd);}
 else if(dg.mode==='l'){ns=plus(t.start,dd);if(ns>t.end)ns=t.end;}
 else{ne=plus(t.end,dd);if(ne<t.start)ne=t.start;}
 dg.ns=ns;dg.ne=ne;
 const k=days(t.start,ns),m=days(t.end,ne);
 dg.b.style.left=(dg.l0+k*dg.px)+'px';
 dg.b.style.width=Math.max(4,dg.w0+(m-k)*dg.px)+'px';
 tip(e.clientX,e.clientY,ruD(ns)+' — '+ruD(ne));
},true);
document.addEventListener('pointerup',()=>{
 if(lk){
  const x=lk;lk=null;endLink();noClick=Date.now()+400;
  if(x.hot)toggleLink(x.hot.src,x.hot.tgt);
  return;
 }
 if(!dg)return;
 const x=dg;dg=null;untip();
 if(!x.moved)return;
 noClick=Date.now()+400;
 if(x.ns!==x.t.start||x.ne!==x.t.end){
  if(x.mode==='m')moveBy(x.t,days(x.t.start,x.ns));
  else{setF(x.t,{start:x.ns,end:x.ne});clampKids(x.t);}
  settle(x.t.projectId);
 }
 render();
},true);
document.addEventListener('pointercancel',()=>{
 if(lk){lk=null;endLink();return;}
 if(dg){dg=null;untip();render();}
},true);

/* ---------- окно этапа ---------- */
const sgetP=pid=>D.fcall('supplyGet',{projectId:pid},60000);
const sdo=(pid,op,pl)=>D.fcall('supplyDo',Object.assign({op:op,projectId:pid},pl),60000);
async function curAmount(t){
 if(t.parentId)return '';
 try{
  const d=await sgetP(t.projectId);
  const ct=new Set((d.types||[]).filter(x=>alive(x)&&String(x.title).indexOf(CT)===0).map(x=>x.id)),sid=new Map((d.stages||[]).filter(alive).map(s=>[s.id,s.typeId]));
  const o=(d.orders||[]).find(q=>alive(q)&&q.title==='@Q'&&ct.has(sid.get(q.stageId))&&jp(q.note).t===t.id);
  return o?(o.amount||''):'';
 }catch(e){return '';}
}
async function openSheet(id){
 const t=state.tasks.find(x=>x.id===id);
 if(!t)return;
 const ts=tasksOf(t),k=kindOfT(t),ban=new Set([t.id].concat(descOf(t,ts).map(x=>x.id)));
 const d=DR.get(id);
 const real=await curAmount(t),amt=(d&&d.amt!==undefined)?d.amt:real;
 const opts=ts.filter(x=>!ban.has(x.id)&&kindOfT(x)===k&&!dependsOn(x,t,ts)).sort((a,b)=>String(a.start).localeCompare(String(b.start))).map(x=>'<option value="'+E(x.id)+'" '+(arr(t.deps).indexOf(x.id)>=0?'selected':'')+'>'+E(x.title)+' · '+ruD(x.start)+' – '+ruD(x.end)+'</option>').join('');
 showForm(`<h2>${E(t.title)}</h2><p class='notice'>Правки идут в черновик. На сервер они попадут после кнопки «Загрузить» на графике.</p><div class='formgrid'><label>Начало<input id='pl_s' type='date' value='${E(t.start)}'></label><label>Окончание<input id='pl_e' type='date' value='${E(t.end)}'></label></div><label>Идёт после (можно несколько)<select id='pl_d' multiple size='6'>${opts}</select></label><label>Пауза после предыдущего, дней<input id='pl_l' inputmode='numeric' value='${Number(t.lag||0)}'></label>${t.parentId?'':`<label>Сумма выплаты этапа, ₽ (аванс и промежуточные; у последнего этапа сумма считается сама)<input id='pl_a' inputmode='decimal' value='${E(amt)}'></label>`}`,async()=>{
  const ns=$('pl_s').value,ne=$('pl_e').value;
  if(!ns||!ne||ne<ns)throw Error('Проверьте сроки');
  const deps=[...$('pl_d').selectedOptions].map(o=>o.value),lag=Math.max(0,Math.round(num($('pl_l').value)));
  setF(t,{deps:deps,lag:lag});
  if(ns!==t.start||ne!==t.end)editDates(t,ns,ne);
  settle(t.projectId);
  if(!t.parentId&&$('pl_a')){
   const v=norm($('pl_a').value);
   let dd=DR.get(t.id);
   if(!dd){dd={o:cur(t),f:cur(t),amt:undefined};DR.set(t.id,dd);}
   dd.amt=(v===String(real))?undefined:v;
   if(!changed(dd)&&dd.amt===undefined)DR.delete(t.id);
  }
  try{$('dialog').close();}catch(e){}
  render();
 });
}
window.addEventListener('click',e=>{
 const t=e.target;
 if(!t||!t.closest)return;
 const del=t.closest('.pldel');
 if(del&&inPlan()){e.stopImmediatePropagation();e.preventDefault();markDelete(del.dataset.del);return;}
 if(t.closest('.plk')){e.stopImmediatePropagation();e.preventDefault();return;}
 const pb=t.closest('[data-pl]');
 if(pb&&pb.dataset.pl!=='1'){
  e.stopImmediatePropagation();e.preventDefault();
  const a=pb.dataset.pl;
  if(a==='on'){PL.on=true;render();}
  else if(a==='off'){
   const n=nChanges();
   if(n&&!confirm('В черновике есть несохранённые правки ('+n+'). Выйти и сбросить их?'))return;
   if(n){resetAll();reload().then(()=>render()).catch(()=>render());}
   PL.on=false;render();
  }
  else if(a==='reset'){if(confirm('Сбросить все правки черновика?')){resetAll();reload().then(()=>render()).catch(()=>render());}}
  else if(a==='undel'){DEL.clear();DELR.clear();render();}
  else if(a==='push')pushAll();
  return;
 }
 const bar=t.closest('.bar[data-pl]');
 if(bar&&inPlan()){
  e.stopImmediatePropagation();e.preventDefault();
  if(Date.now()<noClick)return;
  openSheet(bar.dataset.id).catch(err=>toast('Не удалось открыть: '+msg(err)));
 }
},true);

/* ---------- загрузка на сервер ---------- */
function panel(txt,pct){
 let p=document.getElementById('plprog');
 if(!p){p=document.createElement('div');p.id='plprog';p.innerHTML='<div id="plprog_t"></div><i id="plprog_b"></i>';document.body.appendChild(p);}
 document.getElementById('plprog_t').textContent=txt;
 document.getElementById('plprog_b').style.width=Math.round(pct)+'%';
}
const unpanel=()=>{const p=document.getElementById('plprog');if(p)p.remove();};
function groupOfStage(t,ts){
 const roots=ts.filter(x=>!x.parentId&&x.projectId===t.projectId&&((state.sections||{})[x.id]==='build'));
 const par=new Map(roots.map(x=>[x.id,x.id])),by=new Map(ts.map(x=>[x.id,x]));
 const find=x=>{while(par.get(x)!==x)x=par.get(x);return x;};
 const top=id=>{let c=by.get(id),n=0;while(c&&c.parentId&&n<12){c=by.get(c.parentId);n++;}return c?c.id:null;};
 ts.forEach(x=>{const a=top(x.id);if(!a||!par.has(a))return;arr(x.deps).forEach(dd=>{const b=top(dd);if(!b||!par.has(b))return;const ra=find(a),rb=find(b);if(ra!==rb)par.set(ra,rb);});});
 const me=find(t.id);
 return roots.filter(x=>find(x.id)===me).map(x=>x.id);
}
async function pushAll(){
 if(!canPlan()){toast('Загружать правки могут админ и руководитель');return;}
 const items=[...DR.entries()].filter(([id])=>!DEL.has(id)).map(([id,d])=>({id:id,d:d,t:state.tasks.find(x=>x.id===id)})).filter(x=>x.t);
 const upd=items.filter(x=>changed(x.d)),amts=items.filter(x=>x.d.amt!==undefined&&!x.t.parentId);
 const dels=[...DELR].map(id=>state.tasks.find(x=>x.id===id)).filter(Boolean);
 if(!upd.length&&!amts.length&&!dels.length)return;
 if(!confirm('Загрузить на сервер: изменений сроков и связей — '+upd.length+', сумм — '+amts.length+', удалить этапов — '+dels.length+' (вместе с вложенными: '+DEL.size+')?'))return;
 const depth=t=>{let n=0,c=t;while(c&&c.parentId&&n<8){c=state.tasks.find(x=>x.id===c.parentId);n++;}return n;};
 upd.sort((a,b)=>String(a.d.f.start).localeCompare(String(b.d.f.start))||depth(a.t)-depth(b.t));
 const total=upd.length+(amts.length?1:0)+dels.length;let done=0;const errs=[];
 const pid=(upd[0]||amts[0]||{t:dels[0]}).t.projectId;
 for(const u of upd){
  panel('Загружаю '+(done+1)+' из '+total+': '+u.t.title,done/total*100);
  const pl={id:u.id,start:u.d.f.start,end:u.d.f.end,deps:u.d.f.deps.filter(i=>!DEL.has(i)),lag:u.d.f.lag};
  let ok=false,last='';
  for(let k=0;k<2&&!ok;k++){
   try{
    const t=state.tasks.find(x=>x.id===u.id);
    await call('taskUpdate',Object.assign({version:t?t.version:u.t.version},pl));
    ok=true;
   }catch(e){last=msg(e);if(k===0){try{await reload();}catch(x){}}}
  }
  if(!ok)errs.push('«'+u.t.title+'»: '+last);
  done++;
 }
 if(amts.length){
  panel('Записываю суммы выплат ('+amts.length+')…',done/total*100);
  try{
   const d=await sgetP(pid),ts=state.tasks.filter(x=>x.projectId===pid);
   const tmap=new Map((d.types||[]).filter(alive).map(x=>[x.id,x])),smap=new Map((d.stages||[]).filter(alive).map(s=>[s.id,s]));
   const Hs=(d.orders||[]).filter(o=>alive(o)&&o.title==='@H').map(o=>{const s=smap.get(o.stageId),ty=s&&tmap.get(s.typeId);return (ty&&String(ty.title).indexOf(CT)===0)?{o:o,j:jp(o.note)}:null;}).filter(Boolean);
   for(const a of amts){
    const ids=groupOfStage(a.t,ts),H=Hs.find(h=>ids.indexOf(h.j.g)>=0);
    if(!H){errs.push('сумма «'+a.t.title+'»: нет шапки подрядчика');continue;}
    const q=(d.orders||[]).find(o=>alive(o)&&o.title==='@Q'&&o.stageId===H.o.stageId&&jp(o.note).t===a.id);
    try{
     if(q)await sdo(pid,'orderEdit',{id:q.id,title:q.title,note:q.note||'',amount:a.d.amt,discount:q.discount||'',partner:q.partner||'',payDate:q.payDate||'',deliveryDate:q.deliveryDate||'',fileUrl:q.fileUrl||''});
     else await sdo(pid,'orderAdd',{stageId:H.o.stageId,title:'@Q',note:JSON.stringify({t:a.id,x:0,pd:0,pa:''}),amount:a.d.amt,discount:'',partner:'',payDate:'',deliveryDate:'',fileUrl:''});
    }catch(e){errs.push('сумма «'+a.t.title+'»: '+msg(e));}
   }
  }catch(e){errs.push('суммы: '+msg(e));}
  done++;
 }
 for(const x of dels){
  panel('Убираю '+(done+1)+' из '+total+': '+x.title,done/total*100);
  let ok=false,last='';
  for(let k=0;k<2&&!ok;k++){
   try{
    const t=state.tasks.find(z=>z.id===x.id);
    await call('taskDelete',{id:x.id,version:t?t.version:x.version});
    ok=true;
   }catch(e){last=msg(e);if(k===0){try{await reload();}catch(y){}}}
  }
  if(!ok)errs.push('удаление «'+x.title+'»: '+last);
  done++;
 }
 resetAll();
 PL.on=false;
 panel('Обновляю график…',100);
 try{await reload();}catch(e){}
 try{if(typeof window.fzReload==='function')await window.fzReload();}catch(e){}
 unpanel();
 try{render();}catch(e){}
 if(errs.length)toast('Загружено с ошибками: '+errs.join('; '));
 else toast('Готово: всё сохранено, график работает в обычном режиме');
}
})();
