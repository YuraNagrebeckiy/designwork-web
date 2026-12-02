'use strict';
/* Договоры подрядчиков прямо в Ганте: полоса над этапом, к которому привязан договор.
   Три вида: свёрнуто (одна строка), сведения (шапка и итоги), финансы (плюс этапы и платежи). Клик по названию подрядчика сворачивает и разворачивает.
   Готовая карточка из smrfin.js просто переносится в Гант, все кнопки работают как раньше. Стрелки связей перерисовываются по реальным положениям строк.
   Если что-то пойдёт не так: кнопка «В Ганте: вкл/выкл» в блоке «Подрядчики и платежи» возвращает прежний вид. */
(function(){
if(typeof document==='undefined'||typeof render==='undefined'||typeof state==='undefined')return;
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){}return null;};
const on=()=>LS('dwFzG')!=='off';
let V={};
try{V=JSON.parse(LS('dwFzV')||'{}')||{};}catch(e){V={};}
const saveV=()=>LS('dwFzV',JSON.stringify(V));
const vOf=cid=>V[cid]||'i';
const st=document.createElement('style');
st.textContent=`.fzg{position:sticky;left:0;box-sizing:border-box;margin:6px 0;border:1px solid var(--line);border-left:4px solid var(--accent);border-radius:10px;background:var(--panel);z-index:3}
.fzg .fz-c{border:0;margin:0;padding:8px 12px;background:transparent}
.fzg [data-fz='toggle']{display:none}
.fzg .fz-ct{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;cursor:pointer;min-width:0}
.fzg .fz-ct b{font-size:15px}
.fzg-arr{display:inline-block;width:14px;color:var(--accent);transition:transform .15s}
.fzg.c .fzg-arr{transform:rotate(-90deg)}
.fzg-chip{color:var(--muted);font-size:13px;font-weight:400;overflow-wrap:anywhere}
.fzg:not(.c) .fzg-chip{display:none}
.fzg.c .fz-meta,.fzg.c .fz-sums,.fzg.c .fz-e,.fzg.c .fz-ca{display:none}
.fzg.i .fz-e{display:none}
.fzg .fz-ch{align-items:center}
.fzg .fz-meta{margin-top:4px}
.fzg .fz-sums{margin-top:6px}
.fzg-fin{margin-left:auto;min-height:30px;padding:2px 12px}
.fzg.f .fzg-fin{background:var(--accent);border-color:var(--accent);color:#fff}
.fz-top .fzg-sw{min-height:32px;padding:3px 10px}`;
document.head.appendChild(st);
function controls(card){
 const ct=card.querySelector('.fz-ct');
 if(!ct)return;
 if(!ct.querySelector('.fzg-arr')){
  const a=document.createElement('span');
  a.className='fzg-arr';a.textContent='\u25be';
  ct.insertBefore(a,ct.firstChild);
 }
 if(!ct.querySelector('.fzg-chip')){
  const meta=card.querySelector('.fz-meta'),parts=meta?meta.textContent.split(' \u00b7 ').map(s=>s.trim()):[];
  const pick=parts.filter(s=>/^(Подрядчик|Представитель):/.test(s)).map(s=>s.replace(/^[^:]+: ?/,''));
  const chip=document.createElement('span');
  chip.className='fzg-chip';chip.textContent=pick.join(' \u00b7 ');
  ct.appendChild(chip);
 }
 if(!ct.querySelector('[data-fzg="fin"]')){
  const b=document.createElement('button');
  b.type='button';b.className='fzg-fin';b.dataset.fzg='fin';
  b.textContent=card.querySelector('.fz-sums')?'Финансы':'Этапы';
  ct.appendChild(b);
 }
}
function redraw(g){
 const svg=g.querySelector('svg.depsvg');
 if(!svg||!g.querySelector('.fzg'))return;
 try{
  const by=new Map((state.tasks||[]).map(t=>[t.id,t])),items=[];
  g.querySelectorAll('.grow').forEach(r=>{
   if(r.classList.contains('ghead'))return;
   const b=r.querySelector('.bar[data-id]'),t=b&&by.get(b.dataset.id);
   if(t)items.push({r:r,b:b,t:t,id:t.id,vis:r.offsetParent!==null});
  });
  const sig=g.querySelectorAll('.fzg').length+'|'+items.map(x=>(x.vis?x.r.offsetTop:'h')+':'+x.b.style.left+':'+x.b.style.width).join(',');
  if(svg.dataset.fzs===sig&&svg.querySelector('[data-fzm]'))return;
  const top=parseFloat(getComputedStyle(svg).top)||0,pos=new Map();
  const kindOfT=t=>(typeof window.kindOf==='function')?window.kindOf(t):(t.kind||(t.parentId?'task':'stage'));
  items.filter(x=>x.vis).forEach(x=>{
   const y=x.r.offsetTop-top;
   pos.set(x.id,{t:x.t,k:kindOfT(x.t),y:y+x.r.offsetHeight/2,yb:y+x.r.offsetHeight-6,l:parseFloat(x.b.style.left)||0,w:parseFloat(x.b.style.width)||x.b.offsetWidth});
  });
  let paths='';
  pos.forEach(c=>{
   const par=c.t.parentId&&pos.get(c.t.parentId);
   if(!par||par.y>=c.y)return;
   const stage=par.k==='stage',x1=par.l+6,x2=Math.max(c.l,x1+10);
   paths+='<path d="M '+x1+' '+par.yb+' V '+c.y+' H '+x2+'" fill="none" stroke="'+(stage?'var(--accent)':'var(--muted)')+'" stroke-width="'+(stage?1.8:1.4)+'" stroke-dasharray="'+(stage?'6 3':'2 3')+'" marker-end="url(#'+(stage?'fa2':'fa')+')"/>';
  });
  pos.forEach(b=>{
   arr(b.t.deps).forEach(did=>{
    const a=pos.get(did);
    if(!a)return;
    const stage=a.k==='stage'&&b.k==='stage',x1=a.l+a.w,x2=b.l,xm=x1+Math.max(0,Math.min(8,(x2-x1)/2));
    paths+='<path d="M '+x1+' '+a.y+' H '+xm+' V '+b.y+' H '+Math.max(x2,xm)+'" fill="none" stroke="'+(stage?'#9b6bd3':'var(--muted)')+'" stroke-width="'+(stage?2.6:1.4)+'" marker-end="url(#'+(stage?'fa3':'fa')+')"/>';
   });
  });
  const mk=(id,c)=>'<marker id="'+id+'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" fill="'+c+'"/></marker>';
  svg.style.height=Math.max(0,g.scrollHeight-top)+'px';
  svg.innerHTML='<defs>'+mk('fa','var(--muted)')+mk('fa2','var(--accent)')+mk('fa3','#9b6bd3')+'</defs><g data-fzm="1"></g>'+paths;
  svg.dataset.fzs=sig;
 }catch(e){}
}
function apply(){
 const c=document.getElementById('content'),g=c&&c.querySelector('.gantt');
 if(!on()||!g||typeof view==='undefined'||view!=='projects'||typeof projectId==='undefined'||!projectId)return;
 const box=document.getElementById('finbox'),sc=g.closest('.gantt-scroll'),w=sc?Math.max(320,sc.clientWidth-4):600;
 const sm=state.sections||{};
 if(box){
  box.querySelectorAll('.fz-c').forEach(card=>{
   const tg=card.querySelector('.fz-ct > .fz-tag');
   if(!tg)return;
   const tg2=card.querySelector('[data-fz="toggle"]'),cid=tg2&&tg2.dataset.cid;
   if(!cid)return;
   const title=tg.textContent.replace(/^Ганг: ?/,'').trim();
   const stg=(state.tasks||[]).find(t=>t.projectId===projectId&&!t.parentId&&sm[t.id]==='build'&&t.title===title);
   const bar=stg&&g.querySelector('.bar[data-id="'+stg.id+'"]'),row=bar&&bar.closest('.grow');
   if(!row)return;
   let band=g.querySelector('.fzg[data-cid="'+cid+'"]');
   if(!band){band=document.createElement('div');band.dataset.cid=cid;}
   band.textContent='';
   band.appendChild(card);
   band.className='fzg '+vOf(cid);
   controls(card);
   row.before(band);
  });
 }
 g.querySelectorAll('.fzg').forEach(b=>{
  const ww=w+'px';
  if(b.style.width!==ww)b.style.width=ww;
  const nx=b.nextElementSibling,hide=nx&&nx.classList.contains('grow')&&nx.offsetParent===null?'none':'';
  if(b.style.display!==hide)b.style.display=hide;
 });
 redraw(g);
 const top=box&&box.querySelector('.fz-top');
 if(top&&!top.querySelector('.fzg-sw')){
  const s=document.createElement('button');
  s.type='button';s.className='fzg-sw';s.dataset.fzg='sw';s.textContent='В Ганте: вкл';
  s.title='Показывать договоры прямо в Ганте над своими этапами';
  top.appendChild(s);
 }
}
function setView(band,cid,v){
 V[cid]=v;saveV();
 band.className='fzg '+v;
 const b=band.querySelector('.fzg-fin');
 if(b)b.blur();
 const g=band.closest('.gantt');
 if(g){const svg=g.querySelector('svg.depsvg');if(svg)svg.dataset.fzs='';redraw(g);}
}
document.addEventListener('click',e=>{
 const t=e.target;
 if(!t||!t.closest)return;
 const f=t.closest('[data-fzg]');
 if(f){
  if(f.dataset.fzg==='sw'){
   LS('dwFzG',on()?'off':'on');
   try{render();}catch(x){}
   return;
  }
  const band=f.closest('.fzg');
  if(band){const cid=band.dataset.cid;setView(band,cid,vOf(cid)==='f'?'i':'f');}
  return;
 }
 const ct=t.closest('.fzg .fz-ct');
 if(ct&&!t.closest('button,a')){
  const band=ct.closest('.fzg'),cid=band.dataset.cid;
  setView(band,cid,vOf(cid)==='c'?'i':'c');
  return;
 }
 setTimeout(()=>{try{apply();}catch(x){}},80);
});
addEventListener('resize',()=>{try{apply();}catch(x){}});
let raf=0;
new MutationObserver(()=>{
 if(raf)return;
 raf=requestAnimationFrame(()=>{
  raf=0;
  try{
   apply();
   const s=document.querySelector('.fzg-sw');
   if(s){const t=on()?'В Ганте: вкл':'В Ганте: выкл';if(s.textContent!==t)s.textContent=t;}
  }catch(e){}
 });
}).observe(document.body,{childList:true,subtree:true});
})();
