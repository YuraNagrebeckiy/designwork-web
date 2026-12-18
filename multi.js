
'use strict';
/* Новая задача: несколько задач за раз. Под датами первой задачи кнопка «+ Добавить задачу»: у каждой строки название и даты.
   Объект, уровень, этап работ, исполнитель и календарь берутся из этой же формы. Остальные задачи создаются после первой при сохранении. */
(function(){
if(typeof showForm==='undefined'||typeof call==='undefined'||typeof state==='undefined')return;
const E=esc;
const st=document.createElement('style');
st.textContent='#m3_box{margin:10px 0;padding:10px;border:1px dashed var(--line);border-radius:12px}#m3_box h4{margin:0 0 6px;font-size:13px}.m3r{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr) minmax(0,1fr) 34px;gap:6px;margin:6px 0;align-items:end}.m3r label{margin:0}.m3r input{width:100%;box-sizing:border-box}.m3x{min-height:34px;padding:0;border-radius:50%;color:#d64545}#m3_add{margin-top:4px}@media(max-width:560px){.m3r{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 34px}.m3r label:first-child{grid-column:1/-1}}';
document.head.appendChild(st);
const msg=e=>String((e&&e.message)||e||'неизвестная ошибка');
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const val=id=>{const e=document.getElementById(id);return e?e.value:'';};
function calBox(){
 const d=document.getElementById('dialog');
 if(!d)return null;
 const l=[...d.querySelectorAll('label')].find(x=>/календар/i.test(x.textContent)&&x.querySelector('input[type=checkbox]'));
 return l?l.querySelector('input[type=checkbox]'):null;
}
function rowHtml(a,b){
 return '<div class="m3r"><label>Название<input class="m3n" maxlength="200" placeholder="Название задачи"></label><label>Начало<input type="date" class="m3a" value="'+E(a||'')+'"></label><label>Окончание<input type="date" class="m3b" value="'+E(b||'')+'"></label><button type="button" class="m3x" title="Убрать строку">✕</button></div>';
}
function inject(){
 const pl=document.getElementById('f_parent'),lab=pl&&pl.closest('label');
 if(!lab||document.getElementById('m3_box'))return;
 const box=document.createElement('div');
 box.id='m3_box';
 box.innerHTML='<h4>Ещё задачи</h4><div id="m3_rows"></div><button type="button" id="m3_add">+ Добавить задачу</button><p class="notice">Название и даты для каждой. Объект, уровень, этап работ и исполнитель берутся из этой формы. Если у первой задачи указаны часы, остальные берут те же часы и день из поля «Начало».</p>';
 lab.before(box);
 const rows=document.getElementById('m3_rows');
 document.getElementById('m3_add').addEventListener('click',()=>{
  const a=val('f_start'),b=val('f_end')||a;
  rows.insertAdjacentHTML('beforeend',rowHtml(a,b));
  const last=rows.lastElementChild.querySelector('.m3n');
  if(last)last.focus();
 });
 rows.addEventListener('click',e=>{const x=e.target.closest?e.target.closest('.m3x'):null;if(x)x.closest('.m3r').remove();});
 rows.addEventListener('change',e=>{
  const r=e.target.closest?e.target.closest('.m3r'):null;
  if(!r)return;
  if(e.target.classList.contains('m3a')){const b=r.querySelector('.m3b');if(b&&(!b.value||b.value<e.target.value))b.value=e.target.value;}
 });
}
function collect(){
 const rows=[...document.querySelectorAll('#m3_rows .m3r')].map(r=>({n:r.querySelector('.m3n').value.trim(),a:r.querySelector('.m3a').value,b:r.querySelector('.m3b').value})).filter(x=>x.n);
 const h=document.getElementById('f_usehrs'),useH=!!(h&&h.checked),hours=useH?val('f_hours'):'';
 rows.forEach(x=>{
  if(!x.a)throw Error('Укажите дату у задачи «'+x.n+'»');
  if(useH)x.b=x.a;
  if(!x.b)x.b=x.a;
  if(x.b<x.a)throw Error('У задачи «'+x.n+'» окончание раньше начала');
 });
 const cb=calBox(),as=val('f_assignee');
 return {rows:rows,hours:hours,ctx:{projectId:val('f_project'),parentId:val('f_parent'),kind:val('f_kind'),assigneeId:as,cal:!!(cb&&cb.checked&&as)}};
}
const oSF=showForm;
showForm=function(body,fn){
 let on=false;
 try{
  if(typeof body==='string'&&typeof fn==='function'&&/id=["']f_title["']/.test(body)&&/id=["']f_parent["']/.test(body)){
   on=true;
   const f0=fn;
   fn=async function(){
    const pk=document.getElementById('m3_box')?collect():{rows:[],ctx:{}};
    const r=await f0.apply(this,arguments);
    if(pk.rows.length){
     let n=0;const errs=[];
     for(const x of pk.rows){
      try{
       toast('Создаю '+(n+1)+' из '+pk.rows.length+': '+x.n);
       const pl={projectId:pk.ctx.projectId,parentId:pk.ctx.parentId||'',title:cap(x.n),assigneeId:pk.ctx.assigneeId||'',start:x.a,end:x.b,deps:[],lag:0,kind:pk.ctx.kind||'task',calendarEnabled:pk.ctx.cal};
       if(pk.hours)pl.hours=pk.hours;
       await call('taskCreate',pl);
       n++;
      }catch(e){errs.push('«'+x.n+'»: '+msg(e));}
     }
     try{await reload();}catch(e){}
     try{render();}catch(e){}
     toast(errs.length?('Создано '+n+' из '+pk.rows.length+'. Ошибки: '+errs.join('; ')):('Создано дополнительных задач: '+n));
    }
    return r;
   };
  }
 }catch(e){on=false;}
 const args=Array.prototype.slice.call(arguments);
 args[1]=fn;
 const res=oSF.apply(this,args);
 if(on){try{const h=document.querySelector('#dialog h2');if(h&&/^Нов/.test(h.textContent.trim()))inject();}catch(e){}}
 return res;
};
})();
