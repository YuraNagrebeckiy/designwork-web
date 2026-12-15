
'use strict';
/* Доп. соглашения подрядчика: связь с основным этапом и справочная сумма этапа по договору.
   В форме выплаты (галочка «Это доп. соглашение») появляются поля «К какому этапу относится» и «Сумма этого этапа по основному договору».
   Под шапкой раздела выводится строка: этап «…»: по договору + доп. = итого. Сумма в договор повторно не добавляется (она справочная).
   Данные хранятся в записи выплаты @Q (поля b и bs), поэтому старые записи работают без изменений. */
(function(){
const D=window.DIO;
if(!D||typeof state==='undefined'||typeof render==='undefined'||typeof showForm==='undefined')return;
const E=esc;
const st=document.createElement('style');
st.textContent='.fzx4{margin-top:4px;font-size:13px;color:var(--muted);line-height:1.55}.fzx4 b{color:var(--ink)}';
document.head.appendChild(st);
const num=v=>{const n=Number(String(v===null||v===undefined?'':v).split(' ').join('').split(',').join('.'));return isFinite(n)?n:0;};
const norm=v=>{const t=String(v||'').split(' ').join('').split(',').join('.');return t===''?'':(isFinite(Number(t))?t:'');};
const money=v=>{if(v===''||v===null||v===undefined)return '—';const n=Number(v);return isFinite(n)?n.toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽':'—';};
const r2=n=>Math.round(n*100)/100;
const alive=x=>x&&x.deleted!=='true'&&x.deleted!==true;
const jp=s=>{try{return JSON.parse(s||'{}')||{};}catch(e){return {};}};
const cmp=(a,b)=>String(a.start).localeCompare(String(b.start))||String(a.title).localeCompare(String(b.title),'ru');
let L={pid:'',orders:[]},LASTQ='',kt=0;
const oF=D.fcall;
D.fcall=function(name,params){
 let p2=params;
 if(name==='supplyDo'&&params&&(params.op==='orderEdit'||params.op==='orderAdd')&&params.title==='@Q'&&document.getElementById('xp_x')){
  try{
   const n=jp(params.note);
   if(n.x){
    const b=document.getElementById('xp_b'),s=document.getElementById('xp_bs');
    const bv=b?b.value:'',sv=s?norm(s.value):'';
    if(bv)n.b=bv;else delete n.b;
    if(sv!=='')n.bs=sv;else delete n.bs;
   }else{delete n.b;delete n.bs;}
   p2=Object.assign({},params,{note:JSON.stringify(n)});
  }catch(e){p2=params;}
 }
 const p=oF.call(this,name,p2,arguments[2]);
 if(name==='supplyGet')Promise.resolve(p).then(d=>{if(d&&d.types){L={pid:(params&&params.projectId)||'',orders:d.orders||[]};kick();}}).catch(()=>{});
 return p;
};
document.addEventListener('pointerdown',e=>{const q=e.target&&e.target.closest?e.target.closest('[data-fzq]'):null;if(q)LASTQ=q.dataset.fzq;},true);
function qRec(tid){return L.orders.find(o=>alive(o)&&o.title==='@Q'&&jp(o.note).t===tid)||null;}
function inject(){
 const ext=document.getElementById('xp_ext'),ea=document.getElementById('xp_ea');
 if(!ext||!ea||document.getElementById('xp_b'))return;
 const tid=LASTQ,rec=qRec(tid),j=rec?jp(rec.note):{};
 const sm=state.sections||{};
 const xs=new Set(L.orders.filter(o=>alive(o)&&o.title==='@Q'&&jp(o.note).x).map(o=>jp(o.note).t));
 const opts=(state.tasks||[]).filter(t=>t.projectId===projectId&&!t.parentId&&sm[t.id]==='build'&&t.id!==tid&&!xs.has(t.id)).sort(cmp)
  .map(t=>'<option value="'+E(t.id)+'"'+(j.b===t.id?' selected':'')+'>'+E(t.title)+'</option>').join('');
 const h='<label>К какому этапу относится (основной этап, необязательно)<select id="xp_b"><option value="">— не выбрано —</option>'+opts+'</select></label>'
  +'<label>Сумма этого этапа по основному договору, ₽ (справочно, в итог договора не входит)<input id="xp_bs" inputmode="decimal" value="'+E(j.bs||'')+'"></label><p class="notice" id="xp_bi"></p>';
 const lab=ea.closest('label');
 if(lab)lab.insertAdjacentHTML('afterend',h);else ext.insertAdjacentHTML('beforeend',h);
 const upd=()=>{
  const bs=norm(document.getElementById('xp_bs').value),pl=num(ea.value),e=document.getElementById('xp_bi');
  if(e)e.innerHTML=bs!==''?'Этап в итоге: '+money(num(bs))+' + '+money(pl)+' = <b>'+money(r2(num(bs)+pl))+'</b>':'';
 };
 ['xp_bs','xp_ea'].forEach(id=>{const el=document.getElementById(id);if(el){el.addEventListener('input',upd);el.addEventListener('change',upd);}});
 upd();
}
const oSF=showForm;
showForm=function(body){
 const r=oSF.apply(this,arguments);
 try{if(typeof body==='string'&&body.indexOf("id='xp_ext'")>=0)inject();}catch(e){}
 return r;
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
 return [...gm.values()].map(g=>({roots:g,ids:g.map(x=>x.id)}));
}
function augment(){
 try{
  if(!state||typeof view==='undefined'||view!=='projects'||!projectId||L.pid!==projectId)return;
  const cont=document.getElementById('content');
  if(!cont)return;
  const bands=cont.querySelectorAll('.fzg[data-sid]');
  if(!bands.length)return;
  const by=new Map((state.tasks||[]).filter(t=>t.projectId===projectId).map(t=>[t.id,t]));
  const top=id=>{let t=by.get(id),n=0;while(t&&t.parentId&&n<12){t=by.get(t.parentId);n++;}return t?t.id:null;};
  const qs=L.orders.filter(o=>alive(o)&&o.title==='@Q').map(o=>({o:o,j:jp(o.note)})).filter(q=>q.j.t&&q.j.x&&(q.j.b||q.j.bs!==undefined));
  const G=groupsNow();
  bands.forEach(b=>{
   const g=G.find(x=>x.ids.indexOf(b.dataset.sid)>=0);
   const keys=new Map();
   qs.forEach(q=>{
    const t=by.get(q.j.t);
    if(!t||!g)return;
    const tp=top(t.id);
    if(g.ids.indexOf(tp)<0)return;
    const base=q.j.b?by.get(q.j.b):null,key=base?base.id:t.id;
    if(!keys.has(key))keys.set(key,{title:base?base.title:t.title,bs:null,ex:[],ns:[]});
    const k=keys.get(key);
    if(q.j.bs!==undefined&&q.j.bs!=='')k.bs=num(q.j.bs);
    k.ex.push(num(q.o.amount));
    if(q.j.n)k.ns.push(String(q.j.n));
   });
   const lines=[];
   keys.forEach(k=>{
    const sum=r2(k.ex.reduce((s,v)=>s+v,0));
    let t='Этап «'+E(k.title)+'»: ';
    if(k.bs!==null)t+='по договору '+money(k.bs)+' + доп. соглашение'+(k.ns.length?' №'+E(k.ns.join(', №')):'')+' '+money(sum)+' = <b>'+money(r2(k.bs+sum))+'</b>';
    else t+='доп. соглашение'+(k.ns.length?' №'+E(k.ns.join(', №')):'')+' <b>+'+money(sum)+'</b>';
    lines.push('<div>'+t+'</div>');
   });
   const box=b.querySelector('.fzg-b');
   if(!box)return;
   const old=box.querySelector('.fzx4');
   if(!lines.length){if(old)old.remove();return;}
   const h=lines.join('');
   if(old&&old.__h===h)return;
   if(old)old.remove();
   const el=document.createElement('div');
   el.className='fzx4';el.innerHTML=h;el.__h=h;
   const prev=box.querySelector('.fzx2')||box.querySelector('.fzx')||box.querySelector('.fzg-m');
   if(prev)prev.after(el);else box.appendChild(el);
  });
 }catch(e){}
}
function kick(){clearTimeout(kt);kt=setTimeout(augment,260);}
try{const cn=document.getElementById('content');if(cn)new MutationObserver(kick).observe(cn,{childList:true,subtree:true});}catch(e){}
const oR=render;
render=function(){const r=oR.apply(this,arguments);kick();return r;};
kick();
})();
