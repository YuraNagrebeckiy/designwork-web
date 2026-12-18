
'use strict';
/* Учёт оплат подрядчика: стоимость этапов, процент выполнения, журнал платежей клиента, баланс по договору и по ДС, план оплат вперёд.
   Платёж больше не привязан к этапу: у каждого платежа дата, сумма и «куда»: договор или доп. соглашение (хранится в записях @P раздела).
   Выполнено = стоимость этапа × процент выполнения (по задачам и подзадачам, этап «Готово» = 100%). Баланс = оплачено − выполнено. */
(function(){
const D=window.DIO;
if(!D||typeof state==='undefined'||typeof render==='undefined'||typeof showForm==='undefined')return;
window.LEDGER_ON=true;
const E=esc,CT='@дог:',MN=['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
const st=document.createElement('style');
st.textContent='.ldgs{display:flex;flex-wrap:wrap;align-items:center;gap:4px 16px;font-size:13px;padding:6px 12px;border-radius:8px;background:rgba(196,69,61,.08);margin:4px 0}.ldgs button{min-height:30px;padding:0 12px}.fzx2 .fzx-fin,.fzx3,.fzd,#finbox .fz-sum{display:none!important}label:has(#xp_paid),.formgrid:has(#xp_pd),#xp_info{display:none!important}.ldg{margin:8px 0;font-size:13px;line-height:1.5}.ldgt{width:100%;border-collapse:collapse;margin:4px 0}.ldgt th,.ldgt td{padding:5px 8px;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap}.ldgt th:first-child,.ldgt td:first-child{text-align:left}.ldgt th{font-size:11px;font-weight:600;text-transform:uppercase;color:var(--muted)}.ldgt tr.t td{font-weight:700;border-top:2px solid var(--line)}.ldgo{color:#b57f1d;font-weight:600}.ldgu{color:#c4453d;font-weight:600}.ldgz{color:var(--muted)}.ldgf{margin:6px 0;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--soft)}.ldg details{margin:6px 0}.ldg summary{cursor:pointer;font-weight:600}.ldgj{display:grid;grid-template-columns:92px 120px 130px minmax(0,1fr) auto;gap:6px;align-items:center;padding:4px 0;border-bottom:1px solid var(--line)}.ldgj button{min-height:28px;padding:0 8px}.ldgbar{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0}.ldgm{display:grid;grid-template-columns:minmax(0,1fr) 54px 110px 110px;gap:6px;padding:3px 0;border-bottom:1px solid var(--line)}.ldgm span:nth-child(n+2){text-align:right}#lgw .ldg{width:100%!important;max-width:none!important;float:none!important;display:block!important;box-sizing:border-box}#lgw .ldgin{flex:none;max-width:none;background:#fff;color:#202633;border-radius:14px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,.35)}html[data-theme=dark] #lgw .ldgin{background:#20242d;color:#edf0f7}#lgw .ldgh{flex:none;display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid var(--line)}#lgw .ldgh b{flex:1;font-size:16px;min-width:0;overflow-wrap:anywhere}#lgw .ldgbd{flex:1 1 auto;min-height:0;overflow:auto;padding:6px 14px 16px;-webkit-overflow-scrolling:touch}.ldgtw{overflow-x:auto}@media(max-width:760px){#lgw .ldgbd{padding:4px 10px 20px}.ldgt thead{display:none}.ldgt,.ldgt tbody{display:block}.ldgt tr{display:grid;grid-template-columns:1fr 1fr;gap:2px 10px;padding:8px 0;border-bottom:1px solid var(--line)}.ldgt tr.t{border-top:2px solid var(--line)}.ldgt td{display:flex;justify-content:space-between;gap:6px;white-space:normal;border:0;padding:1px 0;text-align:right}.ldgt td:first-child{grid-column:1/-1;font-weight:700;text-align:left}.ldgt td[data-l]::before{content:attr(data-l);color:var(--muted);font-size:11px;text-align:left}.ldgt tr.t td{border:0}.ldgm{grid-template-columns:44px 1fr 1fr}.ldgm span:first-child{grid-column:1/-1;font-weight:600}.ldgm span:nth-child(n+2){text-align:right}.ldgj{grid-template-columns:86px 1fr auto}.ldgj span:nth-child(3),.ldgj span:nth-child(4){grid-column:1/-1}.ldgj span:nth-child(5){grid-column:3;grid-row:1}.ldgj b{text-align:left}.ldgbar button{flex:1 1 100%}.ldgs{padding:6px 8px}}';
document.head.appendChild(st);
const num=v=>{const n=Number(String(v===null||v===undefined?'':v).split(' ').join('').split(',').join('.'));return isFinite(n)?n:0;};
const norm=v=>{const t=String(v||'').split(' ').join('').split(',').join('.');return t===''?'':(isFinite(Number(t))?t:'');};
const r2=n=>Math.round(n*100)/100;
const money=v=>{const n=Number(v);return isFinite(n)?n.toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽':'—';};
const ruD=d=>d?String(d).slice(8,10)+'.'+String(d).slice(5,7)+'.'+String(d).slice(0,4):'';
const msg=e=>String((e&&e.message)||e||'неизвестная ошибка');
const alive=x=>x&&x.deleted!=='true'&&x.deleted!==true;
const jp=s=>{try{return JSON.parse(s||'{}')||{};}catch(e){return {};}};
const cmp=(a,b)=>String(a.start).localeCompare(String(b.start))||String(a.title).localeCompare(String(b.title),'ru');
const role=()=>(state&&state.me)?(state.me.roleReal||state.me.role||''):'';
const canEdit=()=>role()==='admin'||role()==='manager';
const sumsOk=()=>canEdit()||role()==='observer';
let L={pid:'',types:[],stages:[],orders:[]},kt=0;
const sgetP=pid=>D.fcall('supplyGet',{projectId:pid},60000);
const sdo=(pid,op,pl)=>D.fcall('supplyDo',Object.assign({op:op,projectId:pid},pl),60000);
const setL=(pid,d)=>{L={pid:pid,types:(d&&d.types)||[],stages:(d&&d.stages)||[],orders:(d&&d.orders)||[]};};
const oF=D.fcall;
D.fcall=function(name,params){
 const p=oF.apply(this,arguments);
 if(name==='supplyGet')Promise.resolve(p).then(d=>{if(d&&d.types){setL((params&&params.projectId)||'',d);kick();}}).catch(()=>{});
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
function contractFor(g){
 const tmap=new Map(L.types.filter(alive).map(t=>[t.id,t])),smap=new Map(L.stages.filter(alive).map(s=>[s.id,s]));
 for(const o of L.orders){
  if(!alive(o)||o.title!=='@H')continue;
  const s=smap.get(o.stageId),t=s&&tmap.get(s.typeId);
  if(!t||String(t.title).indexOf(CT)!==0)continue;
  {const j=jp(o.note);if(g.ids.indexOf(j.g)>=0)return {H:o,sum:o.amount||'',j:j,company:t.partner||'',signed:o.payDate||'',name:String(t.title).slice(CT.length)};}
 }
 return null;
}
function kidsMap(){
 const m=new Map();
 (state.tasks||[]).forEach(x=>{if(x.parentId){if(!m.has(x.parentId))m.set(x.parentId,[]);m.get(x.parentId).push(x);}});
 return m;
}
function pctOf(t,km){
 if(t.status==='Готово')return 1;
 let n=0,d=0,g=0;const s=[t];
 while(s.length&&g++<3000){
  const c=s.pop(),k=km.get(c.id);
  if(!k||!k.length){if(c.id!==t.id){n++;if(c.status==='Готово')d++;}}else k.forEach(z=>s.push(z));
 }
 return n?d/n:0;
}
function build(g,c){
 const km=kidsMap(),q=new Map();
 if(c)L.orders.filter(o=>alive(o)&&o.title==='@Q'&&o.stageId===c.H.stageId).forEach(o=>{const j=jp(o.note);if(j.t)q.set(j.t,{o:o,j:j});});
 const ts=(state.tasks||[]).filter(t=>t.projectId===projectId);
 let src;
 if(g.roots.length>1)src=g.roots;
 else{const kids=ts.filter(t=>t.parentId===g.roots[0].id).sort(cmp);src=kids.length?kids:[g.roots[0]];}
 const all=src.map(t=>({t:t,q:q.get(t.id)||null}));
 all.forEach(r=>{r.x=!!(r.q&&r.q.j.x);});
 const reg=all.filter(r=>!r.x);
 reg.forEach((r,i)=>{r.role=reg.length===1?'full':(i===0?'adv':(i===reg.length-1?'fin':'mid'));});
 const am=r=>(r.q&&r.q.o.amount!==''&&r.q.o.amount!==undefined)?num(r.q.o.amount):0;
 const base=c?num(c.sum):0;
 const pl=reg.filter(r=>r.role==='adv'||r.role==='mid').reduce((s,r)=>s+am(r),0);
 all.forEach(r=>{
  r.am=am(r);
  r.cost=!c?0:r.x?r.am:(r.role==='full'?base:(r.role==='fin'?(base?Math.max(0,r2(base-pl)):0):r.am));
  r.pct=pctOf(r.t,km);
  r.done=r2(r.cost*r.pct);
 });
 return {all:all,reg:reg,xs:all.filter(r=>r.x),base:base};
}
function journal(c){
 return L.orders.filter(o=>alive(o)&&o.title==='@P'&&o.stageId===c.H.stageId).map(o=>({o:o,j:jp(o.note),a:num(o.amount)})).sort((a,b)=>String(a.j.d||'').localeCompare(String(b.j.d||'')));
}
function legacy(M,c){
 const have=new Set(L.orders.filter(o=>alive(o)&&o.title==='@P').map(o=>jp(o.note).mg).filter(Boolean));
 return M.all.filter(r=>r.q&&r.q.j.pd&&!r.q.j.mg||r.q&&r.q.j.pd&&have.has(r.q.o.id)).map(r=>{
  const j=r.q.j,v=(j.pv!==undefined&&j.pv!==null&&String(j.pv)!=='')?num(j.pv):(r.x||r.role==='adv'||r.role==='mid'?r.am:r.cost);
  return {r:r,v:v,d:j.pa||today(),x:r.x};
 });
}
const balHtml=(paid,done)=>{const d=r2(paid-done);if(Math.abs(d)<0.5)return '<span class="ldgz">0 ₽</span>';return d>0?'<span class="ldgo">+'+money(d)+' переплата (аванс)</span>':'<span class="ldgu">−'+money(-d)+' недоплата</span>';};
function block(g,c){
 const M=build(g,c),J=journal(c),ed=canEdit();
 const sum=(a,f)=>r2(a.reduce((s,r)=>s+f(r),0));
 const costC=M.base||sum(M.reg,r=>r.cost),costX=sum(M.xs,r=>r.cost);
 const doneC=sum(M.reg,r=>r.done),doneX=sum(M.xs,r=>r.done);
 const paidC=r2(J.filter(x=>x.j.k!=='x').reduce((s,x)=>s+x.a,0)),paidX=r2(J.filter(x=>x.j.k==='x').reduce((s,x)=>s+x.a,0));
 const row=(n,co,dn,pd,cl)=>'<tr'+(cl?' class="'+cl+'"':'')+'><td>'+n+'</td><td data-l="Стоимость">'+money(co)+'</td><td data-l="Выполнено">'+money(dn)+(co?' ('+Math.round(dn/co*100)+'%)':'')+'</td><td data-l="Оплачено">'+money(pd)+'</td><td data-l="Баланс">'+balHtml(pd,dn)+'</td><td data-l="Осталось оплатить">'+money(r2(co-pd))+'</td></tr>';
 let h='<div class="ldg"><div class="ldgtw"><table class="ldgt"><thead><tr><th></th><th>Стоимость</th><th>Выполнено</th><th>Оплачено</th><th>Баланс</th><th>Осталось оплатить</th></tr></thead><tbody>'+row('Договор',costC,doneC,paidC)+(M.xs.length||paidX?row('Доп. соглашения',costX,doneX,paidX):'')+row('Итого',r2(costC+costX),r2(doneC+doneX),r2(paidC+paidX),'t')+'</tbody></table></div>';
 const t0=today(),t1=plus(t0,30),over=Math.max(0,r2(paidC+paidX-doneC-doneX));
 const up=M.all.filter(r=>r.cost>0&&r.pct<1&&r.t.start>=t0&&r.t.start<=t1).sort((a,b)=>cmp(a.t,b.t)),need=sum(up,r=>r.cost);
 h+='<div class="ldgf"><b>План оплат на 30 дней (до '+ruD(t1)+'):</b> '+(up.length?'стартуют этапов: '+up.length+' на '+money(need)+'. Внесено сверх выполненного: '+money(over)+'. Нужно внести: <b>'+money(Math.max(0,r2(need-over)))+'</b>.<br><small>'+up.map(r=>E(r.t.title)+' — '+money(r.cost)+' (старт '+ruD(r.t.start)+')').join('; ')+'</small>':'новых этапов не стартует.')+'</div>';
 const fut=M.all.filter(r=>r.cost>0&&r.pct<1&&r.t.start>=t0),mm=new Map();
 fut.forEach(r=>{const k=String(r.t.start).slice(0,7);mm.set(k,r2((mm.get(k)||0)+r.cost));});
 const ks=[...mm.keys()].sort().slice(0,6);
 if(ks.length)h+='<details><summary>План оплат по месяцам (по началу этапов)</summary>'+ks.map(k=>'<div class="ldgm"><span>'+MN[Number(k.slice(5,7))-1]+' '+k.slice(0,4)+'</span><span></span><span></span><span>'+money(mm.get(k))+'</span></div>').join('')+'</details>';
 h+='<details><summary>Выполнение этапов</summary>'+M.all.filter(r=>r.cost>0).map(r=>'<div class="ldgm"><span>'+(r.x?'Доп. ':'')+E(r.t.title)+'</span><span>'+Math.round(r.pct*100)+'%</span><span>'+money(r.cost)+'</span><span>'+money(r.done)+'</span></div>').join('')+'</details>';
 const lg=legacy(M,c).filter(x=>!(x.r.q.j.mg));
 h+='<details open><summary>Платежи клиента ('+J.length+')</summary>'+(J.length?J.map(x=>'<div class="ldgj"><span>'+ruD(x.j.d)+'</span><b>'+money(x.a)+'</b><span>'+(x.j.k==='x'?'Доп. соглашение':'Договор')+'</span><span>'+E(x.j.c||'')+'</span>'+(ed?'<span><button type="button" data-lg="edit" data-sid="'+E(g.ids[0])+'" data-id="'+E(x.o.id)+'" title="Изменить">✎</button> <button type="button" data-lg="del" data-sid="'+E(g.ids[0])+'" data-id="'+E(x.o.id)+'" title="Удалить">✕</button></span>':'<span></span>')+'</div>').join(''):'<p class="notice">Платежей пока нет.</p>');
 if(ed)h+='<div class="ldgbar"><button type="button" class="primary" data-lg="add" data-sid="'+E(g.ids[0])+'">+ Платёж</button>'+(lg.length?'<button type="button" data-lg="mig" data-sid="'+E(g.ids[0])+'">Перенести платежи из этапов ('+lg.length+' на '+money(lg.reduce((s,x)=>s+x.v,0))+')</button>':'')+'</div>';
 return h+'</details></div>';
}
function hideNear(box){
 box.querySelectorAll('div,p,span').forEach(el=>{
  const f=el.firstChild;
  if(f&&f.nodeType===3&&f.textContent.trim().indexOf('Ближайшая выплата')===0&&el.style.display!=='none')el.style.display='none';
 });
}
function summary(g,c){
 const M=build(g,c),J=journal(c);
 const sum=(a,f)=>r2(a.reduce((x,r)=>x+f(r),0));
 const cost=r2((M.base||sum(M.reg,r=>r.cost))+sum(M.xs,r=>r.cost)),done=sum(M.all,r=>r.done);
 const paid=r2(J.reduce((x,y)=>x+y.a,0));
 return '<span>Стоимость <b>'+money(cost)+'</b></span><span>Выполнено <b>'+money(done)+'</b>'+(cost?' ('+Math.round(done/cost*100)+'%)':'')+'</span><span>Оплачено <b>'+money(paid)+'</b></span><span>'+balHtml(paid,done)+'</span><button type="button" class="primary" data-lg="open" data-sid="'+E(g.ids[0])+'">Учёт оплат</button>';
}
function decorate(){
 try{
  const cont=document.getElementById('content');
  if(!cont||!state||typeof view==='undefined'||view!=='projects'||!projectId||L.pid!==projectId||!sumsOk()){if(cont)cont.querySelectorAll('.ldgs,.ldg').forEach(x=>{if(x.classList.contains('ldg'))x.remove();});return;}
  const bands=cont.querySelectorAll('.fzg[data-sid]');
  groupsNow().forEach(g=>{
   const c=contractFor(g);
   const band=[...bands].find(b=>g.ids.indexOf(b.dataset.sid)>=0);
   if(!band)return;
   const box=band.querySelector('.fzg-b');
   if(!box)return;
   hideNear(box);
   if(!c)return;
   const h=summary(g,c);
   let el=box.querySelector('.fzg-s');
   if(el){el.className='ldgs';el.__x=undefined;}
   else el=box.querySelector('.ldgs');
   if(!el){el=document.createElement('div');el.className='ldgs';box.appendChild(el);}
   if(el.__h!==h){el.innerHTML=h;el.__h=h;}
  });
 }catch(e){}
}
function kick(){clearTimeout(kt);kt=setTimeout(decorate,150);}
try{const cn=document.getElementById('content');if(cn)new MutationObserver(kick).observe(cn,{childList:true,subtree:true});}catch(e){}
const fzr=()=>(typeof window.fzReload==='function')?window.fzReload():Promise.resolve();
async function refresh(pid){
 try{setL(pid,await sgetP(pid));}catch(e){}
 try{await fzr();}catch(e){}
 try{await reload();}catch(e){}
 kick();
}
const ctxOf=sid=>{const g=groupsNow().find(z=>z.ids.indexOf(sid)>=0),c=g&&contractFor(g);return c?{g:g,c:c}:null;};
const fields={discount:'',partner:'',payDate:'',deliveryDate:'',fileUrl:''};
function closeLedger(){const w=document.getElementById('lgw');if(w)w.remove();}
function fitLedger(){
 const w=document.getElementById('lgw'),i=w&&w.querySelector('.ldgin');
 if(!i)return;
 const W=window.innerWidth,H=window.innerHeight,ph=W<=760;
 i.style.width=(ph?W:Math.min(1020,Math.round(W*0.98)))+'px';
 i.style.height=(ph?H:Math.round(H*0.92))+'px';
 i.style.borderRadius=ph?'0':'14px';
}
window.addEventListener('resize',fitLedger);
function openLedger(sid){
 const cx=ctxOf(sid);
 if(!cx){toast('Сначала заполните шапку подрядчика: кнопка «✎ Данные»');return;}
 const s0=pdfSecs().find(z=>z.g.ids.indexOf(sid)>=0);
 let w=document.getElementById('lgw'),top=0;
 if(!w){w=document.createElement('div');w.id='lgw';document.body.appendChild(w);}
 else{const b=w.querySelector('.ldgbd');if(b)top=b.scrollTop;}
 w.style.cssText='position:fixed;left:0;top:0;width:100vw;height:100vh;margin:0;padding:0;box-sizing:border-box;z-index:2147483100;background:rgba(10,12,18,.55);display:flex;align-items:center;justify-content:center';
 w.innerHTML='<div class="ldgin"><div class="ldgh"><b>Учёт оплат: '+E((s0&&s0.title)||cx.c.name||'подрядчик')+'</b><button type="button" data-lg="close">Закрыть</button></div><div class="ldgbd">'+block(cx.g,cx.c)+'</div></div>';
 fitLedger();
 const b2=w.querySelector('.ldgbd');if(b2&&top)b2.scrollTop=top;
}
function payForm(sid,id){
 const cx=ctxOf(sid);
 if(!cx){toast('Сначала заполните шапку подрядчика: кнопка «✎ Данные»');return;}
 const pid=projectId,ex=id?L.orders.find(o=>o.id===id):null,j=ex?jp(ex.note):{};
 showForm('<h2>'+(ex?'Платёж клиента':'Новый платёж клиента')+'</h2><div class="formgrid"><label>Дата платежа<input id="lg_d" type="date" value="'+E(j.d||today())+'"></label><label>Сумма, ₽<input id="lg_a" inputmode="decimal" value="'+E(ex?ex.amount:'')+'"></label></div>'
  +'<label>Куда засчитать<select id="lg_k"><option value="c"'+(j.k!=='x'?' selected':'')+'>На договор</option><option value="x"'+(j.k==='x'?' selected':'')+'>На доп. соглашения</option>'+(ex?'':'<option value="s">Разделить между договором и ДС</option>')+'</select></label>'
  +'<div id="lg_sb" class="hidden"><label>Из этой суммы на доп. соглашения, ₽ (остальное на договор)<input id="lg_sx" inputmode="decimal"></label></div>'
  +'<label>Комментарий<input id="lg_n" maxlength="200" value="'+E(j.c||'')+'"></label>',async()=>{
  const d=$('lg_d').value||today(),a=norm($('lg_a').value),k=$('lg_k').value,cm=$('lg_n').value.trim();
  if(!a||num(a)<=0)throw Error('Укажите сумму платежа');
  const add=async(kind,amt,mg)=>{
   const note=JSON.stringify(Object.assign({},j,{k:kind,d:d,c:cm}));
   if(ex)await sdo(pid,'orderEdit',Object.assign({id:ex.id,title:'@P',note:note,amount:String(amt)},fields));
   else await sdo(pid,'orderAdd',Object.assign({stageId:cx.c.H.stageId,title:'@P',note:note,amount:String(amt)},fields));
  };
  if(k==='s'){
   const x=num($('lg_sx').value),all=num(a);
   if(x<=0||x>=all)throw Error('Сумма на ДС должна быть больше нуля и меньше всей суммы');
   await add('c',r2(all-x));await add('x',r2(x));
  }else await add(k,a);
  try{$('dialog').close();}catch(e){}
  await refresh(pid);
  openLedger(sid);
 });
 const k=$('lg_k');
 if(k)k.addEventListener('change',()=>{const b=$('lg_sb');if(b)b.classList.toggle('hidden',k.value!=='s');});
}
async function delPay(id,sid){
 if(!confirm('Удалить платёж?'))return;
 const pid=projectId;
 try{
  try{await sdo(pid,'orderDel',{id:id});}catch(e){await sdo(pid,'orderDelete',{id:id});}
  toast('Платёж удалён');
 }catch(e){toast('Не удалось удалить: '+msg(e));}
 await refresh(pid);
 openLedger(sid);
}
async function migrate(sid){
 const pid=projectId;
 try{setL(pid,await sgetP(pid));}catch(e){}
 const cx=ctxOf(sid);
 if(!cx)return;
 const M=build(cx.g,cx.c),it=legacy(M,cx.c);
 if(!it.length){toast('Переносить нечего');return;}
 if(!confirm('Перенести в журнал платежей: '+it.length+' шт. на сумму '+money(it.reduce((s,x)=>s+x.v,0))+'? Отметки «оплачено» у этапов будут сняты, все платежи попадут на «Договор» или «ДС» по типу этапа, назначение и даты можно поправить.'))return;
 let n=0;const errs=[];
 for(const x of it){
  try{
   toast('Переношу '+(n+1)+' из '+it.length+': '+x.r.t.title);
   const q=x.r.q,have=L.orders.some(o=>alive(o)&&o.title==='@P'&&jp(o.note).mg===q.o.id);
   if(!have)await sdo(pid,'orderAdd',Object.assign({stageId:cx.c.H.stageId,title:'@P',note:JSON.stringify({k:x.x?'x':'c',d:x.d,c:'Из этапа «'+x.r.t.title+'»',mg:q.o.id}),amount:String(x.v)},fields));
   const note=Object.assign({},q.j);note.pd=0;delete note.pa;delete note.pv;note.mg=1;
   await sdo(pid,'orderEdit',{id:q.o.id,title:q.o.title,note:JSON.stringify(note),amount:q.o.amount||'',discount:q.o.discount||'',partner:q.o.partner||'',payDate:q.o.payDate||'',deliveryDate:q.o.deliveryDate||'',fileUrl:q.o.fileUrl||''});
   n++;
  }catch(e){errs.push('«'+x.r.t.title+'»: '+msg(e));}
 }
 toast(errs.length?('Перенесено '+n+' из '+it.length+'. Ошибки: '+errs.join('; ')):('Перенесено платежей: '+n));
 await refresh(pid);
 openLedger(sid);
}
document.addEventListener('click',e=>{
 const b=e.target&&e.target.closest?e.target.closest('[data-lg]'):null;
 if(!b)return;
 e.stopImmediatePropagation();e.preventDefault();
 const a=b.dataset.lg;
 if(a==='close'){closeLedger();return;}
 if(a!=='open'&&!canEdit()){toast('Платежи вносят руководитель и менеджер');return;}
 if(a==='open')openLedger(b.dataset.sid);
 else if(a==='add')payForm(b.dataset.sid,'');
 else if(a==='edit'){const o=L.orders.find(z=>z.id===b.dataset.id);payForm(o?o.stageId&&(groupsNow().find(g=>{const c=contractFor(g);return c&&c.H.stageId===o.stageId;})||{ids:[]}).ids[0]:'',b.dataset.id);}
 else if(a==='del')delPay(b.dataset.id,b.dataset.sid);
 else if(a==='mig')migrate(b.dataset.sid).catch(err=>toast('Не удалось перенести: '+msg(err)));
},true);
document.addEventListener('click',e=>{if(e.target&&e.target.id==='lgw')closeLedger();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!(document.getElementById('dialog')&&document.getElementById('dialog').open))closeLedger();});
/* ---------- PDF: таблица этапов с процентом и новой финансовой частью ---------- */
function pdfSecs(){
 const bands=[...document.querySelectorAll('#content .fzg[data-sid]')];
 return groupsNow().map((g,i)=>{
  const c=contractFor(g),band=bands.find(b=>g.ids.indexOf(b.dataset.sid)>=0),bt=band&&band.querySelector('.fzg-h b');
  return {i:i,g:g,c:c,title:((bt&&bt.textContent)||'').trim()||(c&&c.name)||g.roots[0].title};
 });
}
const stText=t=>t.status==='Готово'?'Выполнен':(t.status||'В работе');
function pdfTable(){
 const tb=document.getElementById('pdf_tb');
 if(!tb||tb.dataset.l4||!state||L.pid!==projectId)return;
 const fin=!!document.querySelector('#pdfw [data-pp="fin"].on');
 const per=(document.getElementById('pp_per')||{}).value||'all',y=today().slice(0,4);
 const pr=per==='year'?[y+'-01-01',y+'-12-31']:(per==='custom'?[(document.getElementById('pp_from')||{}).value||'0000-01-01',(document.getElementById('pp_to')||{}).value||'9999-12-31']:['0000-01-01','9999-12-31']);
 const off=new Set([...document.querySelectorAll('#pdfw [data-ppsec]')].filter(x=>!x.checked).map(x=>Number(x.dataset.ppsec)));
 const secs=pdfSecs().filter(s=>!off.has(s.i));
 const cols=fin?9:6,t0=today(),t1=plus(t0,30);
 let h='',T={co:0,dn:0,pd:0},any=false;
 secs.forEach(s=>{
  const c=s.c,M=build(s.g,c),rows=M.all.filter(r=>String(r.t.end)>=pr[0]&&String(r.t.start)<=pr[1]);
  if(!rows.length)return;
  const parts=[];
  if(c){if(c.company)parts.push('Подрядчик: '+E(c.company));if(c.j&&c.j.n)parts.push('Представитель: '+E(c.j.n));if(c.j&&c.j.p)parts.push(E(c.j.p));if(c.signed)parts.push('заключён '+ruD(c.signed));}
  h+='<table style="margin-bottom:8px"><thead><tr class="g"><td colspan="'+cols+'">'+E(s.title)+(parts.length?'<small>'+parts.join(' · ')+'</small>':'')+'</td></tr><tr><th>№</th><th>Этап</th><th>Начало</th><th>Окончание</th><th>Статус</th><th class="r">Готовность</th>'+(fin?'<th>Тип</th><th class="r">Стоимость, ₽</th><th class="r">Выполнено, ₽</th>':'')+'</tr></thead><tbody>';
  rows.forEach((r,i)=>{h+='<tr><td>'+(i+1)+'</td><td>'+E(r.t.title)+'</td><td>'+ruD(r.t.start)+'</td><td>'+ruD(r.t.end)+'</td><td>'+E(stText(r.t))+'</td><td class="r">'+Math.round(r.pct*100)+'%</td>'+(fin?'<td>'+(c?(r.x?'Доп. соглашение':'Договор'):'')+'</td><td class="r">'+(c&&r.cost?money(r.cost):'')+'</td><td class="r">'+(c&&r.cost?money(r.done):'')+'</td>':'')+'</tr>';});
  h+='</tbody></table>';
  if(fin&&c){
   any=true;
   const J=journal(c),sum=(a,f)=>r2(a.reduce((x,r)=>x+f(r),0));
   const costC=M.base||sum(M.reg,r=>r.cost),costX=sum(M.xs,r=>r.cost),doneC=sum(M.reg,r=>r.done),doneX=sum(M.xs,r=>r.done);
   const paidC=r2(J.filter(x=>x.j.k!=='x').reduce((a,x)=>a+x.a,0)),paidX=r2(J.filter(x=>x.j.k==='x').reduce((a,x)=>a+x.a,0));
   T.co+=costC+costX;T.dn+=doneC+doneX;T.pd+=paidC+paidX;
   const bal=(p,d)=>{const v=r2(p-d);return Math.abs(v)<0.5?'0':(v>0?'+'+money(v)+' переплата':'−'+money(-v)+' недоплата');};
   const fr=(n,co,dn,pd,cl)=>'<tr'+(cl?' class="'+cl+'"':'')+'><td>'+n+'</td><td class="r">'+money(co)+'</td><td class="r">'+money(dn)+'</td><td class="r">'+money(pd)+'</td><td class="r">'+bal(pd,dn)+'</td><td class="r">'+money(r2(co-pd))+'</td></tr>';
   h+='<table style="margin-bottom:8px"><thead><tr><th>Учёт оплат</th><th class="r">Стоимость, ₽</th><th class="r">Выполнено, ₽</th><th class="r">Оплачено, ₽</th><th class="r">Баланс, ₽</th><th class="r">Осталось оплатить, ₽</th></tr></thead><tbody>'+fr('Договор',costC,doneC,paidC)+(M.xs.length||paidX?fr('Доп. соглашения',costX,doneX,paidX):'')+fr('Итого',r2(costC+costX),r2(doneC+doneX),r2(paidC+paidX),'sb')+'</tbody></table>';
   const up=M.all.filter(r=>r.cost>0&&r.pct<1&&r.t.start>=t0&&r.t.start<=t1),need=sum(up,r=>r.cost),over=Math.max(0,r2(paidC+paidX-doneC-doneX));
   h+='<div style="margin:0 0 8px;font-size:11px">План оплат на 30 дней (до '+ruD(t1)+'): '+(up.length?'стартуют этапов '+up.length+' на '+money(need)+' ₽, переплата '+money(over)+' ₽, нужно внести '+money(Math.max(0,r2(need-over)))+' ₽.':'новых этапов не стартует.')+'</div>';
   if(J.length)h+='<table style="margin-bottom:12px"><thead><tr><th>Дата платежа</th><th class="r">Сумма, ₽</th><th>Куда засчитан</th><th>Комментарий</th></tr></thead><tbody>'+J.map(x=>'<tr><td>'+ruD(x.j.d)+'</td><td class="r">'+money(x.a)+'</td><td>'+(x.j.k==='x'?'Доп. соглашение':'Договор')+'</td><td>'+E(x.j.c||'')+'</td></tr>').join('')+'</tbody></table>';
  }
 });
 if(!h)h='<div class="sub">В выбранных настройках нет этапов.</div>';
 else if(fin&&any&&secs.length>1)h+='<table><tbody><tr class="sb"><td>Всего по выбранным разделам</td><td class="r">Стоимость '+money(r2(T.co))+' ₽</td><td class="r">Выполнено '+money(r2(T.dn))+' ₽</td><td class="r">Оплачено '+money(r2(T.pd))+' ₽</td><td class="r">'+(r2(T.pd-T.dn)>=0?'Переплата ':'Недоплата ')+money(Math.abs(r2(T.pd-T.dn)))+' ₽</td></tr></tbody></table>';
 tb.dataset.l4='1';
 tb.innerHTML=h;
 try{window.dispatchEvent(new Event('resize'));}catch(e){}
}
try{new MutationObserver(()=>{if(document.getElementById('pdfw'))pdfTable();}).observe(document.body,{childList:true,subtree:true});}catch(e){}

const oR=render;
render=function(){const r=oR.apply(this,arguments);kick();return r;};
kick();
})();
