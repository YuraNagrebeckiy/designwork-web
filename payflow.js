'use strict';
/* Выплаты подрядчику: переплата/недоплата рядом с платежом в Ганте, зачёт переплаты в следующую позицию,
   вопрос «покрыто переплатой или новые деньги» в форме выплаты, строка «оплачено до позиции…» в шапке раздела.
   Плюс: шапка подрядчика в Ганте непрозрачная (график не просвечивает под текстом). */
(function(){
const D=window.DIO;
if(!D||typeof state==='undefined'||typeof render==='undefined'||typeof showForm==='undefined')return;
const E=esc,CT='@дог:';
const st=document.createElement('style');
st.textContent=`.gantt .fzg{background:var(--panel-solid,#fff)!important;z-index:4}.gantt .plk{z-index:2!important}.fzd{display:inline-block;margin:0 6px 0 0;font-size:11px;font-weight:600;vertical-align:middle;white-space:nowrap}.fzd.over{color:#b57f1d}.fzd.under{color:#c4453d}.fzd.cov{color:#1f6b3d}.fzx3{margin-top:6px;font-size:13px;line-height:1.5;color:var(--muted)}.fzx3 b{color:var(--ink)}.fzoff .fzd,.fzoff .fzx3{display:none}#xp_cr{margin:8px 0;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--soft)}#xp_cr label{margin:6px 0}`;
document.head.appendChild(st);
const num=v=>{const n=Number(String(v===null||v===undefined?'':v).split(' ').join('').split(',').join('.'));return isFinite(n)?n:0;};
const r2=n=>Math.round(n*100)/100;
const money=v=>{if(v===''||v===null||v===undefined)return '—';const n=Number(v);return isFinite(n)?n.toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽':'—';};
const sgn=n=>(n>0?'+':(n<0?'−':''))+Math.abs(n).toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽';
const alive=x=>x&&x.deleted!=='true'&&x.deleted!==true;
const jp=s=>{try{return JSON.parse(s||'{}')||{};}catch(e){return {};}};
const cmp=(a,b)=>String(a.start).localeCompare(String(b.start))||String(a.title).localeCompare(String(b.title),'ru');
const role=()=>(state&&state.me)?(state.me.roleReal||state.me.role||''):'';
const sumsOk=()=>role()==='admin'||role()==='manager'||role()==='observer';
let L={pid:'',types:[],stages:[],orders:[]},kt=0,LASTQ='';
const oF=D.fcall;
D.fcall=function(name,params){
 const p=oF.apply(this,arguments);
 if(name==='supplyGet')Promise.resolve(p).then(d=>{if(d&&d.types){L={pid:(params&&params.projectId)||'',types:d.types||[],stages:d.stages||[],orders:d.orders||[]};kick();}}).catch(()=>{});
 return p;
};
function groupsNow(){
 const sm=state.sections||{},all=(state.tasks||[]).filter(t=>t.projectId===projectId),by=new Map(all.map(t=>[t.id,t]));
 const roots=all.filter(t=>!t.parentId&&sm[t.id]==='build').sort(cmp);
 const par=new Map(roots.map(t=>[t.id,t.id]));
 const find=x=>{while(par.get(x)!==x)x=par.get(x);return x;};
 const top=id=>{let t=by.get(id),n=0;while(t&&t.parentId&&n<12){t=by.get(t.parentId);n++;}return t?t.id:null;};
 all.forEach(t=>{const a=top(t.id);if(!a||!par.has(a))return;arr(t.deps).forEach(d=>{const b=top(d);if(!b||!par.has(b))return;const ra=find(a),rb=find(b);if(ra!==rb)par.set(ra,rb);});});
 const gm=new Map();
 roots.forEach(t=>{const r=find(t.id);if(!gm.has(r))gm.set(r,[]);gm.get(r).push(t);});
 return [...gm.values()].map(g=>({roots:g,ids:g.map(x=>x.id)})).sort((a,b)=>cmp(a.roots[0],b.roots[0]));
}
function groupOf(sid){
 const ts=state.tasks||[];
 let top=ts.find(t=>t.id===sid);
 for(let n=0;top&&top.parentId&&n<12;n++)top=ts.find(t=>t.id===top.parentId);
 const id=top?top.id:sid;
 return groupsNow().find(g=>g.ids.indexOf(id)>=0)||null;
}
function contractFor(g){
 if(!g)return null;
 const tmap=new Map(L.types.filter(alive).map(t=>[t.id,t])),smap=new Map(L.stages.filter(alive).map(s=>[s.id,s]));
 for(const o of L.orders){
  if(!alive(o)||o.title!=='@H')continue;
  const s=smap.get(o.stageId),t=s&&tmap.get(s.typeId);
  if(!t||String(t.title).indexOf(CT)!==0)continue;
  const j=jp(o.note);
  if(g.ids.indexOf(j.g)>=0)return {H:o,t:t,sum:o.amount||''};
 }
 return null;
}
function calc(g,c){
 const q=new Map();
 L.orders.filter(o=>alive(o)&&o.title==='@Q'&&o.stageId===c.H.stageId).forEach(o=>{const j=jp(o.note);if(j.t)q.set(j.t,{amount:o.amount,paid:!!j.pd,x:!!j.x,pv:(j.pv===undefined||j.pv===null)?'':String(j.pv)});});
 const ts=(state.tasks||[]).filter(t=>t.projectId===projectId);
 let src;
 if(g.roots.length>1)src=g.roots;
 else{const kids=ts.filter(t=>t.parentId===g.roots[0].id).sort(cmp);src=kids.length?kids:[g.roots[0]];}
 const base=num(c.sum),all=src.map(t=>({t:t,q:q.get(t.id)||null}));
 const reg=all.filter(r=>!(r.q&&r.q.x));
 reg.forEach((r,i)=>{r.role=reg.length===1?'full':(i===0?'adv':(i===reg.length-1?'fin':'mid'));});
 const am=r=>(r.q&&r.q.amount!==''&&r.q.amount!==undefined)?num(r.q.amount):null;
 const mids=reg.filter(r=>r.role==='adv'||r.role==='mid');
 const planned=mids.reduce((s,r)=>s+(am(r)||0),0);
 const eff=mids.reduce((s,r)=>{const p=am(r)||0;return s+((r.q&&r.q.paid)?(r.q.pv!==''?num(r.q.pv):p):p);},0);
 reg.forEach(r=>{
  r.paid=!!(r.q&&r.q.paid);
  if(r.role==='fin'){r.plan=base?r2(base-eff):null;r.planB=base?r2(base-planned):null;}
  else if(r.role==='full'){r.plan=base||null;r.planB=r.plan;}
  else{r.plan=am(r);r.planB=r.plan;}
  r.fact=r.paid?((r.q.pv!==''&&r.q.pv!==undefined)?num(r.q.pv):(r.plan||0)):0;
 });
 return {reg:reg,base:base};
}
function waterfall(P){
 const T=r2(P.reg.reduce((s,r)=>s+r.fact,0));
 let cum=0;
 const rows=P.reg.map(r=>{
  const pl=r.planB||0,cov=Math.max(0,Math.min(pl,r2(T-cum)));
  cum=r2(cum+pl);
  return {r:r,pl:pl,cov:cov,full:pl>0&&cov>=pl-0.005};
 });
 return {T:T,rows:rows};
}
function carryIn(P,k){
 let f=0,p=0;
 for(let i=0;i<k;i++){f+=P.reg[i].fact;p+=P.reg[i].planB||0;}
 return Math.max(0,r2(f-p));
}
function info(P,w,i){
 const r=w.r,carry=carryIn(P,i);
 let txt='',cls='',ttl='';
 if(r.paid&&r.planB!==null&&r.planB!==undefined){
  const ref=(r.role==='fin'||r.role==='full')?(r.plan||0):r.planB,d=r2(r.fact-ref);
  if(d>0.004){txt=sgn(d)+' переплата';cls='over';ttl='План '+money(ref)+', оплачено '+money(r.fact)+'. Переплата '+money(d)+' идёт в зачёт следующих позиций.';}
  else if(d<-0.004){
   if(r.role==='mid'&&carry>=-d-0.005){txt='из переплаты '+money(-d);cls='cov';ttl='План '+money(ref)+', новыми деньгами '+money(r.fact)+', остальное покрыто переплатой предыдущих платежей.';}
   else{txt=sgn(d)+' недоплата';cls='under';ttl='План '+money(ref)+', оплачено '+money(r.fact)+'. Недоплата '+money(-d)+' переносится на следующие позиции.';}
  }
 }else if(!r.paid&&w.pl>0&&w.cov>0){
  if(w.full){txt='покрыто оплатой';cls='cov';ttl='Позиция уже покрыта внесёнными деньгами: '+money(w.cov)+' из '+money(w.pl)+'. Отметьте её оплаченной и укажите, чем она покрыта.';}
  else{txt='покрыто '+money(w.cov)+' из '+money(w.pl);cls='cov';ttl='Частично покрыто внесёнными деньгами. До полной оплаты '+money(r2(w.pl-w.cov))+'.';}
 }
 return {txt:txt,cls:cls,ttl:ttl};
}
function fit(sc){
 const w=Math.max(320,sc.clientWidth-4)+'px';
 sc.querySelectorAll('.fzg').forEach(b=>{if(b.style.width!==w)b.style.width=w;});
}
function decorate(){
 try{
  const cont=document.getElementById('content');
  if(!cont)return;
  cont.querySelectorAll('.gantt-scroll').forEach(fit);
  if(!state||typeof view==='undefined'||view!=='projects'||!projectId||L.pid!==projectId||!sumsOk()){
   cont.querySelectorAll('.fzd,.fzx3').forEach(x=>x.remove());
   return;
  }
  const keep=new Set(),bands=cont.querySelectorAll('.fzg[data-sid]');
  groupsNow().forEach(g=>{
   const c=contractFor(g);
   if(!c)return;
   const P=calc(g,c),W=waterfall(P);
   W.rows.forEach((w,i)=>{
    const chip=cont.querySelector('.fzq[data-fzq="'+w.r.t.id+'"]');
    if(!chip)return;
    const o=info(P,w,i);
    let el=chip.nextElementSibling;
    if(el&&!el.classList.contains('fzd'))el=null;
    if(!o.txt){if(el)el.remove();return;}
    if(!el){el=document.createElement('span');el.dataset.fzd=w.r.t.id;chip.after(el);}
    const cn='fzd '+o.cls;
    if(el.className!==cn)el.className=cn;
    if(el.textContent!==o.txt)el.textContent=o.txt;
    if(el.title!==o.ttl)el.title=o.ttl;
    keep.add(el);
   });
   const band=[...bands].find(b=>g.ids.indexOf(b.dataset.sid)>=0);
   if(!band)return;
   const box=band.querySelector('.fzg-b');
   if(!box)return;
   const rows=W.rows.filter(w=>w.pl>0);
   let t='';
   if(rows.length){
    let k=-1;
    for(let i=0;i<rows.length;i++){if(rows[i].full)k=i;else break;}
    if(k===rows.length-1)t='Все позиции оплачены полностью.';
    else{
     const nx=rows[k+1];
     t=(k>=0?'Оплачено до позиции <b>«'+E(rows[k].r.t.title)+'»</b> включительно. ':'Ни одна позиция пока не оплачена полностью. ')+'Следующая <b>«'+E(nx.r.t.title)+'»</b>: покрыто '+money(nx.cov)+' из '+money(nx.pl)+', до полной оплаты '+money(r2(nx.pl-nx.cov))+'.';
    }
    t+=' Всего внесено '+money(W.T)+' (деньги засчитываются в позиции по порядку).';
   }
   let el=box.querySelector('.fzx3');
   if(!t){if(el)el.remove();return;}
   if(!el){el=document.createElement('div');el.className='fzx3';const s=box.querySelector('.fzg-s');if(s)s.after(el);else box.appendChild(el);}
   if(el.__h!==t){el.innerHTML=t;el.__h=t;}
  });
  cont.querySelectorAll('.fzd').forEach(x=>{if(!keep.has(x))x.remove();});
 }catch(e){}
}
function kick(){clearTimeout(kt);kt=setTimeout(decorate,150);}
try{const cn=document.getElementById('content');if(cn)new MutationObserver(kick).observe(cn,{childList:true,subtree:true});}catch(e){}
window.addEventListener('resize',kick);
document.addEventListener('pointerdown',e=>{const q=e.target&&e.target.closest?e.target.closest('[data-fzq]'):null;if(q)LASTQ=q.dataset.fzq;},true);
function payForm(){
 const tid=LASTQ,paid=$('xp_paid');
 if(!tid||!paid)return;
 const g=groupOf(tid),c=g&&contractFor(g);
 if(!c)return;
 const P=calc(g,c),i=P.reg.findIndex(r=>r.t.id===tid);
 if(i<0||P.reg[i].role!=='mid')return;
 const r=P.reg[i],carry=carryIn(P,i);
 if(!(carry>0.005)||!r.planB)return;
 const cover=r2(Math.min(carry,r.planB)),need=r2(r.planB-cover);
 const lab=paid.closest('label');
 if(!lab)return;
 const box=document.createElement('div');
 box.id='xp_cr';
 box.innerHTML=`<p class='notice'>От предыдущих платежей есть переплата <b>${money(carry)}</b>. Эта позиция (план ${money(r.planB)}) может быть покрыта ею. Чем оплачена эта позиция?</p><label class='check'><input type='radio' name='xp_src' value='credit'><span>Покрыта переплатой: зачтено ${money(cover)}, новыми деньгами внесено <b>${money(need)}</b></span></label><label class='check'><input type='radio' name='xp_src' value='new'><span>Это новые деньги: платёж на полную сумму ${money(r.planB)}</span></label>`;
 lab.after(box);
 const pv=$('xp_pv');
 if(r.paid){const v=box.querySelector('input[value="'+(Math.abs(r.fact-need)<0.01?'credit':'new')+'"]');if(v)v.checked=true;}
 const sync=()=>{box.style.display=(paid.checked&&!paid.disabled)?'':'none';};
 paid.addEventListener('change',sync);
 sync();
 box.addEventListener('change',e=>{
  const v=e.target&&e.target.value;
  if(!pv||(v!=='credit'&&v!=='new'))return;
  pv.value=v==='credit'?String(need):'';
  pv.dispatchEvent(new Event('input',{bubbles:true}));
  pv.dispatchEvent(new Event('change',{bubbles:true}));
 });
 const os=modalSubmit;
 modalSubmit=function(){
  if(paid.checked&&!paid.disabled&&!box.querySelector('input:checked'))throw Error('Уточните: позиция покрыта переплатой или оплачена новыми деньгами');
  return os.apply(this,arguments);
 };
}
const oSF=showForm;
showForm=function(body){
 const r=oSF.apply(this,arguments);
 try{if(typeof body==='string'&&body.indexOf("id='xp_paid'")>=0)payForm();}catch(e){}
 return r;
};
const oR=render;
render=function(){const r=oR.apply(this,arguments);kick();return r;};
kick();
})();
