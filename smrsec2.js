'use strict';
/* Дополнение к smrsec.js: в форме «Строительно-монтажные работы» можно сразу задать этапы раздела (аванс, промежуточные платежи, расчёт и приёмка) со сроками и суммами. Все этапы создаются в Ганте одной цепочкой, суммы выплат записываются сразу.
   Исправления: каждый созданный этап явно помечается как «Стройка» (иначе он попадает в «Проектирование»), данные шапки запоминаются до начала создания и восстанавливаются перед сохранением, сроки нового раздела берутся из сроков этапов. */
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
let PEND=null;
const tpl=nm=>`<div class='fzr'><div class='fzr-l'></div><div class='fzr-h'><input class='fzr-n' maxlength='200' value='${E(nm)}'><button type='button' class='fzr-x' data-fzr='del' title='Убрать этап'>✕</button></div><div class='formgrid'><label>Начало<input type='date' class='fzr-a'></label><label>Окончание<input type='date' class='fzr-b'></label></div><label>Сумма выплаты, ₽<input class='fzr-s' inputmode='decimal'></label></div>`;
const BLOCK=`<h3>Этапы и выплаты</h3><label class='check'><input type='checkbox' id='fz_rcr' checked><span>Сразу создать этапы раздела в Ганте</span></label><div id='fz_rbox'><div id='fz_rows'>${tpl('Аванс')}${tpl('Промежуточный платёж')}${tpl('Расчёт и приёмка')}</div><div class='fzr-bt'><button type='button' id='fz_radd'>+ Промежуточный этап</button><button type='button' id='fz_rsp'>Распределить сроки поровну</button></div><p class='notice'>Первый этап — аванс, последний — расчёт и приёмка: его сумма считается сама (договор минус остальные выплаты). Этапы идут в Ганте цепочкой друг за другом. Сроки раздела вычисляются по этапам. Всё можно изменить позже в Ганте и кнопкой «+ Этап» в шапке раздела.</p></div>`;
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
 PEND=null;
 const rows=readRows();
 if(!rows.length)return fn.apply(self,args);
 rows.forEach(r=>{if(!r.a||!r.b||r.b<r.a)throw Error('Проверьте сроки этапа «'+r.n+'»');});
 const name=$('fz_name').value.trim();
 if(!name)throw Error('Укажите название раздела');
 const hv={};
 ['fz_co','fz_rep','fz_ph','fz_sum','fz_d1'].forEach(id=>{const e=$(id);hv[id]=e?e.value:'';});
 const base=num(norm($('fz_sum').value)),planned=rows.filter(r=>!r.last).reduce((s,r)=>s+num(r.s),0);
 if(base&&planned>base&&!confirm('Сумма выплат ('+money(planned)+') больше суммы договора ('+money(base)+'). Продолжить?'))return;
 const sel=$('fz_sec'),v=sel.value,pid=projectId;
 let sid=v.indexOf('t:')===0?v.slice(2):'';
 if(!sid){
  const s1=rows.map(r=>r.a).reduce((a,b)=>b<a?b:a),s2=rows.map(r=>r.b).reduce((a,b)=>b>a?b:a);
  sid=await call('taskCreate',{projectId:pid,parentId:'',section:'build',title:name,start:s1,end:s2,assigneeId:'',deps:[],lag:0,kind:'stage',calendarEnabled:false});
  await call('sectionSet',{id:sid,section:'build'});
  await reload();
  const o=document.createElement('option');
  o.value='t:'+sid;o.textContent=name;
  sel.appendChild(o);sel.value='t:'+sid;
 }
 let prev=null;
 const made=[];
 for(const r of rows){
  const id=await call('taskCreate',{projectId:pid,parentId:sid,section:'build',title:r.n,start:r.a,end:r.b,assigneeId:'',deps:prev?[prev]:[],lag:0,kind:'task',calendarEnabled:false});
  made.push({t:id,s:r.s,last:r.last});
  prev=id;
 }
 for(const m of made){try{await call('sectionSet',{id:m.t,section:'build'});}catch(e){}}
 await reload();
 const sm=state.sections||{},miss=made.filter(m=>sm[m.t]!=='build');
 for(const m of miss){try{await call('sectionSet',{id:m.t,section:'build'});}catch(e){}}
 if(miss.length){try{await reload();}catch(e){}}
 Object.keys(hv).forEach(id=>{const e=$(id);if(e&&e.value!==hv[id])e.value=hv[id];});
 const nm=$('fz_name');
 if(nm&&nm.value!==name)nm.value=name;
 const sl=$('fz_sec');
 if(sl&&sl.value!=='t:'+sid){if(![...sl.options].some(o=>o.value==='t:'+sid)){const o2=document.createElement('option');o2.value='t:'+sid;o2.textContent=name;sl.appendChild(o2);}sl.value='t:'+sid;}
 PEND={pays:made.filter(m=>m.s&&!m.last)};
 return fn.apply(self,args);
}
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
D.fcall=async function(name,params){
 const r=await oF.apply(this,arguments);
 if(PEND&&name==='supplyDo'&&params&&params.title==='@H'&&(params.op==='orderAdd'||params.op==='orderEdit')){
  const p=PEND;
  PEND=null;
  try{
   let stageId=params.stageId;
   if(!stageId){
    const d=await oF.call(D,'supplyGet',{projectId:params.projectId},60000);
    const o=(d.orders||[]).find(x=>x.id===params.id);
    stageId=o&&o.stageId;
   }
   if(stageId)for(const m of p.pays)await oF.call(D,'supplyDo',{op:'orderAdd',projectId:params.projectId,stageId:stageId,title:'@Q',note:JSON.stringify({t:m.t,x:0,pd:0,pa:''}),amount:m.s,discount:'',partner:'',payDate:'',deliveryDate:'',fileUrl:''},60000);
  }catch(e){toast('Этапы созданы, но суммы выплат не записались: '+(e.message||String(e)));}
 }
 return r;
};
const dlg=document.getElementById('dialog');
if(dlg)dlg.addEventListener('close',()=>{PEND=null;});
})();
