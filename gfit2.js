'use strict';
/* «Мои задачи» и графики: неделя и месяц на всю ширину, подписи месяцев не наползают друг на друга,
   галочка выполнения стоит на своей задаче, связи двигаются вместе с полосами при смене ширины колонки названий,
   при этом ширина графика, линия «сегодня» и сетка выходных пересчитываются (дни не обрезаются),
   пояснения к задачам показываются и в карточках «Моих задач».
   Подпись месяца подбирается по ширине его участка: «ноябрь 2026», «ноябрь», «ноя» или пусто (полное название в подсказке). */
(function(){
if(typeof document==='undefined'||typeof render==='undefined'||typeof state==='undefined')return;
const WD=['вс','пн','вт','ср','чт','пт','сб'];
const NL=String.fromCharCode(10);
const st=document.createElement('style');
st.textContent='.gantt .gmon{box-sizing:border-box;overflow:hidden;text-overflow:clip;white-space:nowrap}.ppage .card .tnote{margin:6px 0 0}';
document.head.appendChild(st);
const px=v=>{const n=parseFloat(v);return isFinite(n)?n:null;};
const dow=d=>new Date(d+'T00:00:00Z').getUTCDay();
function syncChecks(g){
 g.querySelectorAll('.bar').forEach(b=>{
  const n=b.nextElementSibling;
  if(n&&n.classList&&n.classList.contains('dchk')){
   const l=px(b.style.left);
   if(l!==null)n.style.left=(l+5)+'px';
  }
 });
}
function fitOne(g){
 if(g.dataset.gfit)return;
 const sc=g.closest('.gantt-scroll'),minD=g.dataset.min,old=Number(g.dataset.day)||0;
 if(!sc||!minD||!old||!sc.clientWidth)return;
 g.dataset.gfit='1';
 const lab=g.querySelector('.glabel'),tr=g.querySelector('.ghead .track');
 if(!lab||!tr)return;
 const lw=lab.offsetWidth||230,w0=px(tr.style.width),n=Math.round(w0/old);
 if(!n)return;
 let nd=Math.floor((sc.clientWidth-lw-2)/n);
 nd=Math.min(nd,Math.max(old,150));
 if(nd<=old+1)return;
 const f=nd/old;
 g.querySelectorAll('.day').forEach(el=>{
  const l=px(el.style.left);
  if(l===null)return;
  const i=Math.round(l/old),d=(function(){const t=Date.parse(minD+'T00:00:00Z')+i*864e5;return new Date(t).toISOString().slice(0,10);})();
  const first=el.innerHTML.split('<br>')[0];
  el.style.left=(l*f)+'px';
  el.style.width=nd+'px';
  if(nd>=40)el.innerHTML=first+'<br>'+WD[dow(d)];
 });
 g.querySelectorAll('.gmon,.bar,.hl').forEach(el=>{
  const l=px(el.style.left),w=px(el.style.width);
  if(l!==null)el.style.left=(l*f)+'px';
  if(w!==null)el.style.width=(w*f)+'px';
 });
 g.querySelectorAll('.holl').forEach(el=>{const w=px(el.style.width);if(w!==null)el.style.width=(w*f)+'px';});
 g.querySelectorAll('.track').forEach(el=>{const w=px(el.style.width);if(w!==null)el.style.width=(w*f)+'px';});
 g.querySelectorAll('.todayline').forEach(el=>{const l=px(el.style.left);if(l!==null)el.style.left=(lw+(l-lw)*f)+'px';});
 g.style.width=(lw+n*nd)+'px';
 g.dataset.day=String(nd);
 g.__lw=lw;
 syncChecks(g);
}
function syncWidth(){
 document.querySelectorAll('.ppage .gantt[data-min]').forEach(g=>{
  const lab=g.querySelector('.glabel'),tr=g.querySelector('.ghead .track');
  if(!lab||!tr)return;
  const lw=Math.round(lab.getBoundingClientRect().width),tw=px(tr.style.width);
  if(!lw||tw===null)return;
  if(g.__lw===undefined){g.__lw=lw;return;}
  if(Math.abs(lw-g.__lw)<1)return;
  const old=g.__lw;
  g.__lw=lw;
  g.style.width=(lw+tw)+'px';
  const nd=Number(g.dataset.day)||0,minD=g.dataset.min;
  g.querySelectorAll('.todayline').forEach(el=>{
   if(nd&&minD&&typeof days==='function')el.style.left=(lw+days(minD,today())*nd)+'px';
  });
  g.querySelectorAll('.holl').forEach(el=>{
   const l=px(el.style.left);
   if(l!==null&&Math.abs(l-old)<=1)el.style.left=lw+'px';
  });
 });
}
function fixMonths(){
 document.querySelectorAll('.gantt .ghead .track').forEach(tr=>{
  const ms=[...tr.querySelectorAll('.gmon')].sort((a,b)=>(px(a.style.left)||0)-(px(b.style.left)||0));
  const end=px(tr.style.width)||tr.offsetWidth;
  ms.forEach((m,i)=>{
   if(!m.dataset.full)m.dataset.full=m.textContent.trim();
   const full=m.dataset.full,sp=full.lastIndexOf(' '),name=(sp>0&&/^[0-9]{4}$/.test(full.slice(sp+1)))?full.slice(0,sp):full;
   const l=px(m.style.left)||0,nx=i+1<ms.length?(px(ms[i+1].style.left)||end):end,w=Math.max(0,nx-l);
   m.style.width=w+'px';
   let t='';
   if(w>=full.length*7.4+10)t=full;
   else if(w>=name.length*7.4+10)t=name;
   else if(w>=34)t=name.slice(0,3);
   if(m.textContent!==t)m.textContent=t;
   m.title=full;
  });
 });
}
function syncLinks(){
 document.querySelectorAll('.mygantt .gantt').forEach(g=>{
  const svg=g.querySelector('svg.mylinks'),b=g.querySelector('.bar');
  if(!svg||!b)return;
  const cur=b.getBoundingClientRect().left-g.getBoundingClientRect().left;
  if(svg.__gb===undefined){svg.__gb=cur;return;}
  const dx=Math.round((cur-svg.__gb)*10)/10;
  const v=dx?'translateX('+dx+'px)':'';
  if(svg.style.transform!==v)svg.style.transform=v;
 });
}
function syncAll(){
 try{syncWidth();}catch(e){}
 try{syncLinks();}catch(e){}
}
let sq=0;
function schedSync(){
 if(sq)return;
 sq=requestAnimationFrame(()=>{sq=0;syncAll();});
}
['pointermove','pointerup','mouseup','touchmove','touchend'].forEach(n=>document.addEventListener(n,schedSync,true));
setInterval(syncAll,400);
function noteText(t){
 return String(t.note||'').split(NL).filter(l=>l.indexOf('Начало: ')!==0&&l.indexOf('Слот: ')!==0&&l.indexOf('☐ ')!==0).join(NL).trim();
}
function notes(){
 if(!state||!state.tasks)return;
 const by=new Map(state.tasks.map(t=>[t.id,t]));
 document.querySelectorAll('.ppage .card[data-drag]').forEach(c=>{
  if(c.querySelector('.tnote'))return;
  const t=by.get(c.dataset.drag);
  if(!t)return;
  const tx=noteText(t);
  if(!tx)return;
  const p=document.createElement('p');
  p.className='tnote';
  p.textContent=tx;
  p.addEventListener('click',()=>p.classList.toggle('open'));
  const a=c.querySelector('.actions');
  if(a)c.insertBefore(p,a);else c.appendChild(p);
 });
}
function run(){
 try{document.querySelectorAll('.ppage .gantt[data-min]').forEach(g=>{fitOne(g);if(g.dataset.gfit)syncChecks(g);});}catch(e){}
 try{fixMonths();}catch(e){}
 try{notes();}catch(e){}
 syncAll();
}
const oR=render;
render=function(){const r=oR.apply(this,arguments);run();return r;};
try{new MutationObserver(()=>{clearTimeout(run.__t);run.__t=setTimeout(run,80);}).observe(document.getElementById('content'),{childList:true,subtree:true});}catch(e){}
run();
})();
