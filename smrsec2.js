'use strict';
/* Дополнение к smrsec.js: в форме «Строительно-монтажные работы» можно сразу задать этапы раздела (аванс, промежуточные платежи, расчёт и приёмка) со сроками и суммами.
   Порядок создания: 1) раздел (этап в Ганте); 2) шапка подрядчика и файлы (шаг smrsec.js); 3) этапы раздела цепочкой; 4) суммы выплат. Каждый шаг работает отдельно: если один не удался, предыдущие сохраняются, а причина показывается текстом. */
(function(){
if(typeof showForm==='undefined'||typeof call==='undefined'||!window.DIO)return;
const D=window.DIO,E=esc,oF=D.fcall,oShow=showForm;
const st=document.createElement('style');
st.textContent='.fzr{border:1px solid var(--line);border-radius:10px;padding:8px 10px;margin:6px 0}.fzr-l{font-size:12px;color:var(--muted);margin-bottom:2px}.fzr-h{display:flex;gap:6px}.fzr-h input{flex:1;min-width:0}.fzr-x{min-height:34px;padding:2px 10px}.fzr-bt{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}';
document.head.appendChild(st);
const num=v=>{const n=Number(String(v===null||v===undefined?'':v).split(' ').join('').split(',').join('.'));return isFinite(n)?n:0;};
const norm=v=>{const t=String(v||'').split(' ').join('').split(',').join('.');return t===''?'':(isFinite(Number(t))?t:'');};
const money=v=>Number(v).toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽';
const addDays=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*864e5).toISOString().slice(0,10);
const msg=e=>String((e&&e.message)||e||'неизвестная ошибка');
const tpl=nm=>`<div class='fzr'><div class='fzr-l'></div><div class='fzr-h'><input class='fzr-n' maxlength='200' value='${E(nm)}'><button type='button' class='fzr-x' data-fzr='del' title='Убрать этап'>✕</button></div><div class='formgrid'><label>Начало<input type='date' class='fzr-a'></label><label>Окончание<input type='date' class='fzr-b'></label></div><label>Сумма выплаты, ₽<input class='fzr-s' inputmode='decimal'></label></div>`;
const BLOCK=`<h3>Этапы и выплаты</h3><label class='check'><input type='checkbox' id='fz_rcr' checked><span>Сразу создать этапы раздела в Ганте</span></label><div id='fz_rbox'><div id='fz_rows'>${tpl('Аванс')}${tpl('Промежуточный платёж')}${tpl('Расчёт и приёмка')}</div><div class='fzr-bt'><button type='button' id='fz_radd'>+ Промежуточный этап</button><button type='button' id='fz_rsp'>Распределить сроки поровну</button></div><p class='notice' id='fz_rlog'></p><p class='notice'>Первый этап — аванс, последний — расчёт и приёмка: его сумма считается сама (договор минус остальные выплаты). Этапы идут в Ганте цепочкой друг за другом. Сроки раздела вычисляются по этапам. Всё можно изменить позже в Ганте и кнопкой «+ Этап» в шапке раздела.</p></div>`;
function readRows(){
 const c=$('fz_rcr');
 if(!c||!c.checked)return [];
 const el=[...document.querySelectorAll('#fz_rows .fzr')];
 return el.map((e,i)=>({n:e.querySelector('.fzr-n').value.trim(),a:e.querySelector('.fzr-a').value,b:e.querySelector('.fzr-b').value,s:norm(e.querySelector('.fzr-s').value),last:i===el.length-1})).filter(r=>r.n);
}
function setup(){
 const rb=$('fz_rows');
 if(!rb)return;
 const rowsEl=()=>[...rb.querySelectorAll('.fzr')];
 const relabel=()=>{
  const r=rowsEl(),n=r.length;
  r.forEach((e,i)=>{
   const last=i===n-1;
   e.querySelector('.fzr-l').textContent=n===1?'Оплата':(i===0?'Аванс':(last?'Расчёт и приёмка (сумма считается сама)':'Промежуточный платёж'));
   const s=e.querySelector('.fzr-s');
   s.disabled=last;
   s.placeholder=last?'остаток договора':'';
   if(last)s.value='';
   e.querySelector('[data-fzr="del"]').style.display=n>1?'':'none';
  });
 };
 const spread=()=>{
  const s1=$('fz_s1').value,s2=$('fz_s2').value;
  if(!s1||!s2||s2<s1)return;
  const r=rowsEl(),n=r.length,total=Math.round((Date.parse(s2)-Date.parse(s1))/864e5)+1,seg=Math.max(1,Math.floor(total/n));
  r.forEach((e,i)=>{
   if(e.dataset.man)return;
   const a=addDays(s1,Math.min(i*seg,total-1)),b=i===n-1?s2:addDays(s1,Math.min((i+1)*seg-1,total-1));
   e.querySelector('.fzr-a').value=a;
   e.querySelector('.fzr-b').value=b;
  });
 };
 $('fz_radd').onclick=()=>{
  const r=rowsEl(),d=document.createElement('div');
  d.innerHTML=tpl('Промежуточный платёж');
  r[r.length-1].before(d.firstChild);
  relabel();spread();
 };
 $('fz_rsp').onclick=()=>{rowsEl().forEach(e=>{delete e.dataset.man;});spread();};
 rb.addEventListener('click',e=>{
  const x=e.target.closest?e.target.closest('[data-fzr="del"]'):null;
  if(!x||rowsEl().length<2)return;
  x.closest('.fzr').remove();
  relabel();spread();
 });
 rb.addEventListener('input',e=>{
  if(e.target.classList&&(e.target.classList.contains('fzr-a')||e.target.classList.contains('fzr-b')))e.target.closest('.fzr').dataset.man='1';
 });
 rb.addEventListener('keydown',e=>{if(e.key==='Enter')e.preventDefault();});
 $('fz_s1').addEventListener('change',spread);
 $('fz_s2').addEventListener('change',spread);
 $('fz_sec').addEventListener('change',()=>setTimeout(spread,0));
 $('fz_q').addEventListener('keydown',e=>{if(e.key==='Enter')setTimeout(spread,0);});
 $('fz_rcr').addEventListener('change',()=>{$('fz_rbox').style.display=$('fz_rcr').checked?'':'none';});
 if($('fz_s1').value&&$('fz_s1').value===$('fz_s2').value)$('fz_s2').value=addDays($('fz_s1').value,29);
 relabel();spread();
}
async function submit(fn,self,args){
 const rows=readRows();
 if(!rows.length)return fn.apply(self,args);
 rows.forEach(r=>{if(!r.a||!r.b||r.b<r.a)throw Error('Проверьте сроки этапа «'+r.n+'» — укажите начало и окончание');});
 const name=$('fz_name').value.trim();
 if(!name)throw Error('Укажите название раздела');
 const hv={};
 ['fz_co','fz_rep','fz_ph','fz_sum','fz_d1'].forEach(id=>{const e=$(id);hv[id]=e?e.value:'';});
 const base=num(norm($('fz_sum').value)),planned=rows.filter(r=>!r.last).reduce((s,r)=>s+num(r.s),0);
 if(base&&planned>base&&!confirm('Сумма выплат ('+money(planned)+') больше суммы договора ('+money(base)+'). Продолжить?'))return;
 const say=t=>{const e=$('fz_rlog');if(e)e.textContent=t;try{toast(t);}catch(x){}};
 const sel=$('fz_sec'),v=sel.value,pid=projectId;
 let sid=v.indexOf('t:')===0?v.slice(2):'';
 if(!sid){
  say('Шаг 1 из 4: создаю раздел в Ганте…');
  const s1=rows.map(r=>r.a).reduce((a,b)=>b<a?b:a),s2=rows.map(r=>r.b).reduce((a,b)=>b>a?b:a);
  try{
   sid=await call('taskCreate',{projectId:pid,parentId:'',section:'build',title:name,start:s1,end:s2,assigneeId:'',deps:[],lag:0,kind:'stage',calendarEnabled:false});
   await call('sectionSet',{id:sid,section:'build'});
   await reload();
  }catch(e){throw Error('Шаг 1 (раздел в Ганте): '+msg(e));}
  if(!taskById0(sid))throw Error('Шаг 1: раздел создан, но не появился в списке задач. Обновите страницу.');
  const o=document.createElement('option');
  o.value='t:'+sid;o.textContent=name;
  sel.appendChild(o);sel.value='t:'+sid;
 }
 Object.keys(hv).forEach(id=>{const e=$(id);if(e&&e.value!==hv[id])e.value=hv[id];});
 const nm=$('fz_name');
 if(nm&&nm.value!==name)nm.value=name;
 say('Шаг 2 из 4: сохраняю шапку подрядчика и файлы…');
 try{await fn.apply(self,args);}
 catch(e){throw Error('Раздел создан, но шапка подрядчика не сохранилась. Шаг 2: '+msg(e));}
 const errs=[];
 let prev=null;
 const made=[];
 say('Шаг 3 из 4: создаю этапы раздела…');
 for(const r of rows){
  try{
   const id=await call('taskCreate',{projectId:pid,parentId:sid,section:'build',title:r.n,start:r.a,end:r.b,assigneeId:'',deps:prev?[prev]:[],lag:0,kind:'task',calendarEnabled:false});
   made.push({t:id,s:r.s,last:r.last});
   prev=id;
  }catch(e){errs.push('этап «'+r.n+'»: '+msg(e));break;}
 }
 try{await reload();}catch(e){}
 const pays=made.filter(m=>m.s&&!m.last);
 if(pays.length){
  say('Шаг 4 из 4: записываю суммы выплат…');
  try{
   const d=await oF.call(D,'supplyGet',{projectId:pid},60000);
   const alive=x=>x&&x.deleted!=='true'&&x.deleted!==true;
   const h=(d.orders||[]).filter(o=>alive(o)&&o.title==='@H').find(o=>{try{return (JSON.parse(o.note||'{}')||{}).g===sid;}catch(e){return false;}});
   if(!h)throw Error('не найдена шапка раздела');
   for(const m of pays)await oF.call(D,'supplyDo',{op:'orderAdd',projectId:pid,stageId:h.stageId,title:'@Q',note:JSON.stringify({t:m.t,x:0,pd:0,pa:''}),amount:m.s,discount:'',partner:'',payDate:'',deliveryDate:'',fileUrl:''},60000);
  }catch(e){errs.push('суммы выплат: '+msg(e));}
 }
 setTimeout(()=>{try{reload();}catch(e){}},46000);
 if(errs.length){
  throw Error('Раздел и шапка сохранены, но не всё получилось — '+errs.join('; ')+'. Недостающее можно добавить кнопкой «+ Этап» в шапке раздела.');
 }
 say('Готово: раздел, шапка, этапы и выплаты созданы. Суммы в плашках этапов появятся в течение минуты.');
}
function taskById0(id){return (state.tasks||[]).find(t=>t.id===id);}
showForm=function(html,fn){
 if(typeof html==='string'&&html.indexOf("id='fz_sec'")>=0&&html.indexOf('fz_rows')<0&&typeof fn==='function'){
  const k=html.indexOf('<label>Договор: файлы');
  if(k>=0)html=html.slice(0,k)+BLOCK+html.slice(k);
  const wrapped=async function(){return submit(fn,this,arguments);};
  const r=oShow.call(this,html,wrapped);
  try{setup();}catch(e){}
  return r;
 }
 return oShow.apply(this,arguments);
};
})();
