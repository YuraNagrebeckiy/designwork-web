
'use strict';
/* Значок «смета загружена» рядом с этапом в Ганте. Если у договора этапа есть файлы сметы (кнопка «Смета (N)»), у названия этапа появляется значок 📋 с числом файлов, если их больше одного. Клик по значку открывает файлы сметы. */
(function(){
if(typeof document==='undefined'||typeof state==='undefined')return;
const st=document.createElement('style');
st.textContent='.gsm{display:inline-flex;align-items:center;justify-content:center;margin-left:6px;padding:0 5px;min-width:20px;height:18px;box-sizing:border-box;border-radius:9px;border:1px solid var(--accent,#9b1c24);color:var(--accent,#9b1c24);background:var(--panel,#fff);font:600 11px/1 Arial,sans-serif;cursor:pointer;vertical-align:middle;white-space:nowrap}.gsm:hover{background:var(--accent,#9b1c24);color:#fff}';
document.head.appendChild(st);
function smetas(){
 const c=document.getElementById('content'),out=new Map();
 if(!c||typeof projectId==='undefined'||!projectId)return out;
 const sm=state.sections||{},ts=(state.tasks||[]).filter(t=>t.projectId===projectId);
 c.querySelectorAll('.fz-c').forEach(card=>{
  const b=card.querySelector('[data-fzf="s"]'),tg=card.querySelector('.fz-ct > .fz-tag');
  if(!b||!tg)return;
  const m=/\((\d+)\)/.exec(b.textContent),n=m?Number(m[1]):0;
  if(!n)return;
  const title=tg.textContent.replace(/^Ганг: ?/,'').trim();
  const stg=ts.find(t=>!t.parentId&&sm[t.id]==='build'&&t.title===title);
  if(stg)out.set(stg.id,{n:n,btn:b});
 });
 return out;
}
function apply(){
 const c=document.getElementById('content'),g=c&&c.querySelector('.gantt');
 if(!g||typeof view==='undefined'||view!=='projects')return;
 const want=smetas();
 g.querySelectorAll('.gsm').forEach(x=>{const w=want.get(x.dataset.sid);if(!w||x.dataset.n!==String(w.n))x.remove();});
 want.forEach((w,id)=>{
  const bar=g.querySelector('.bar[data-id="'+id+'"]'),row=bar&&bar.closest('.grow'),lab=row&&row.querySelector('.glabel');
  if(!lab||lab.querySelector('.gsm'))return;
  const s=document.createElement('span');
  s.className='gsm';s.dataset.sid=id;s.dataset.n=String(w.n);
  s.title='Смета загружена: файлов '+w.n+'. Нажмите, чтобы открыть';
  s.setAttribute('role','button');
  s.textContent='\uD83D\uDCCB'+(w.n>1?' '+w.n:'');
  const sm2=lab.querySelector('small');
  if(sm2)lab.insertBefore(s,sm2);else lab.appendChild(s);
 });
}
document.addEventListener('click',e=>{
 const s=e.target&&e.target.closest?e.target.closest('.gsm'):null;
 if(!s)return;
 e.preventDefault();e.stopPropagation();
 const w=smetas().get(s.dataset.sid);
 if(w&&w.btn)w.btn.click();
},true);
let raf=0;
new MutationObserver(()=>{
 if(raf)return;
 raf=requestAnimationFrame(()=>{raf=0;try{apply();}catch(e){}});
}).observe(document.body,{childList:true,subtree:true,characterData:true});
try{apply();}catch(e){}
})();
