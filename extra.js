'use strict';
/* Выплаты и доп. соглашения подрядчика: единая форма выплаты этапа (значок слева от названия этапа).
   В форме: плановая сумма (аванс, промежуточная, доп. соглашение; у расчёта считается сама), факт оплаты (дата и сумма, если заплатили иначе), файлы.
   Расчёт пересчитывается от договора с учётом реально оплаченных авансов. В шапке: план, факт, разница, остаток. Данные в тех же служебных записях (@Q: x, pd, pa, pv). */
(function(){
const D=window.DIO;
if(!D||typeof showForm==='undefined'||typeof call==='undefined'||typeof state==='undefined')return;
const E=esc,CT='@дог:';
const st=document.createElement('style');
st.textContent='.fzx2{margin-top:6px;font-size:13px;color:var(--muted);line-height:1.55}.fzx2 b{color:var(--ink)}.fzoff .fzx2 .fzx-fin{display:none}.fzdev{color:#c4453d}.fzdev.ok{color:#1f6b3d}';
document.head.appendChild(st);
const num=v=>{const n=Number(String(v===null||v===undefined?'':v).split(' ').join('').split(',').join('.'));return isFinite(n)?n:0;};
const norm=v=>{const t=String(v||'').split(' ').join('').split(',').join('.');return t===''?'':(isFinite(Number(t))?t:'');};
const money=v=>{if(v===''||v===null||v===undefined)return '—';const n=Number(v);return isFinite(n)?n.toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽':'—';};
const sgn=n=>(n>0?'+':(n<0?'−':''))+Math.abs(n).toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽';
const ruD=d=>d?String(d).slice(8,10)+'.'+String(d).slice(5,7)+'.'+String(d).slice(0,4):'';
const msg=e=>String((e&&e.message)||e||'неизвестная ошибка');
const alive=x=>x&&x.deleted!=='true'&&x.deleted!==true;
const jp=s=>{try{return JSON.parse(s||'{}')||{};}catch(e){return {};}};
const r2=n=>Math.round(n*100)/100;
const cmp=(a,b)=>String(a.start).localeCompare(String(b.start))||String(a.title).localeCompare(String(b.title),'ru');
const role=()=>(state&&state.me)?(state.me.roleReal||state.me.role||''):'';
const canEdit=()=>role()==='admin'||role()==='manager';
const sumsOk=()=>canEdit()||role()==='observer';
const SH={adv:'Аванс',mid:'Промеж.',fin:'Расчёт',full:'Оплата',x:'Доп.'};
const LAB={adv:'Аванс',mid:'Промежуточный платёж',fin:'Расчёт',full:'Оплата',x:'Доп. соглашение'};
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
const fzr=()=>(typeof window.fzReload==='function')?window.fzReload():Promise.resolve();
async function refreshAll(pid){
 try{setL(pid,await sgetP(pid));}catch(e){}
 try{await fzr();}catch(e){}
 try{await reload();}catch(e){}
 kick();
}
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
const groupOf=sid=>{
 const s=(state.tasks||[]).find(t=>t.id===sid);
 let top=s;for(let n=0;top&&top.parentId&&n<12;n++)top=(state.tasks||[]).find(t=>t.id===top.parentId);
 const id=top?top.id:sid;
 return groupsNow().find(g=>g.ids.indexOf(id)>=0)||null;
};
function contractFor(g){
 if(!g)return null;
 const tmap=new Map(L.types.filter(alive).map(t=>[t.id,t])),smap=new Map(L.stages.filter(alive).map(s=>[s.id,s]));
 for(const o of L.orders){
  if(!alive(o)||o.title!=='@H')continue;
  const s=smap.get(o.stageId),t=s&&tmap.get(s.typeId);
  if(!t||String(t.title).indexOf(CT)!==0)continue;
  const j=jp(o.note);
  if(g.ids.indexOf(j.g)>=0)return {H:o,t:t,name:String(t.title).slice(CT.length),sum:o.amount||'',end:o.deliveryDate||'',j:j};
 }
 return null;
}
async function ordAddId(pid,stageId,pl){
 const r=await sdo(pid,'orderAdd',Object.assign({stageId:stageId,discount:'',partner:'',payDate:'',deliveryDate:'',fileUrl:'',amount:''},pl));
 if(typeof r==='string'&&r.length>8)return r;
 const d=await sgetP(pid);
 const o=(d.orders||[]).filter(x=>alive(x)&&x.stageId===stageId&&x.title===pl.title).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)))[0];
 return o?o.id:'';
}
/* Строки выплат раздела: план, факт, разница. Состав строк такой же, как в шапке раздела. */
function payRows(g,c){
 const q=new Map();
 L.orders.filter(o=>alive(o)&&o.title==='@Q'&&o.stageId===c.H.stageId).forEach(o=>{const j=jp(o.note);if(j.t)q.set(j.t,{o:o,j:j,amount:o.amount,paid:!!j.pd,x:!!j.x,pv:(j.pv===undefined||j.pv===null)?'':String(j.pv)});});
 const ts=(state.tasks||[]).filter(t=>t.projectId===projectId);
 let src;
 if(g.roots.length>1)src=g.roots;
 else{const kids=ts.filter(t=>t.parentId===g.roots[0].id).sort(cmp);src=kids.length?kids:[g.roots[0]];}
 const base=num(c.sum);
 const all=src.map(t=>({t:t,q:q.get(t.id)||null}));
 all.forEach(r=>{r.x=!!(r.q&&r.q.x);});
 const reg=all.filter(r=>!r.x);
 reg.forEach((r,i)=>{r.role=reg.length===1?'full':(i===0?'adv':(i===reg.length-1?'fin':'mid'));});
 all.filter(r=>r.x).forEach(r=>{r.role='x';});
 const planOf=r=>(r.q&&r.q.amount!==''&&r.q.amount!==undefined)?num(r.q.amount):null;
 const eff=reg.filter(r=>r.role==='adv'||r.role==='mid').reduce((s,r)=>{
  const p=planOf(r)||0;
  return s+((r.q&&r.q.paid)?(r.q.pv!==''?num(r.q.pv):p):p);
 },0);
 all.forEach(r=>{
  r.done=r.t.status==='Готово';
  r.paid=!!(r.q&&r.q.paid);
  r.paidAt=(r.q&&r.q.j.pa)||'';
  if(r.role==='fin')r.plan=base?r2(base-eff):null;
  else if(r.role==='full')r.plan=base?base:null;
  else r.plan=planOf(r);
  r.fact=r.paid?((r.q.pv!==''&&r.q.pv!==undefined)?num(r.q.pv):(r.plan||0)):null;
  r.dev=(r.paid&&r.plan!==null)?r2(r.fact-r.plan):0;
  r.amount=r.plan;
 });
 const xr=all.filter(r=>r.x);
 const extra=xr.reduce((s,r)=>s+(r.plan||0),0);
 const total=r2(base+extra);
 const paid=r2(all.filter(r=>r.paid).reduce((s,r)=>s+(r.fact||0),0));
 const dev=r2(all.reduce((s,r)=>s+r.dev,0));
 return {rows:all,base:base,extra:extra,total:total,paid:paid,left:r2(total-paid),dev:dev,xr:xr};
}
function chipOf(r){
 const lab=SH[r.role]||'';
 if(r.plan===null||r.plan===undefined)return null;
 const cls=r.paid?'paid':(r.done?'ready':'wait');
 let text=lab+' '+money(r.paid?r.fact:r.plan)+(r.paid?' ✓':'');
 let ttl=(LAB[r.role]||'')+': план '+money(r.plan);
 if(r.paid)ttl+=' · оплачено '+money(r.fact)+(r.paidAt?' '+ruD(r.paidAt):'')+(r.dev?' · разница '+sgn(r.dev):'');
 else ttl+=r.done?' · этап выполнен, к выплате':' · ждёт выполнения этапа';
 return {cls:cls,text:text,title:ttl};
}

/* ---------- плашки раздела, чипы, итог наверху ---------- */
function augment(){
 try{
  if(!state||typeof view==='undefined'||view!=='projects'||!projectId||L.pid!==projectId)return;
  const cont=document.getElementById('content');
  if(!cont)return;
  const bands=cont.querySelectorAll('.fzg[data-sid]');
  if(!bands.length)return;
  const G=groupsNow();
  let tReady=0,nReady=0,tPaid=0,tLeft=0,tDev=0,anyC=false;
  G.forEach(g=>{
   const c=contractFor(g);
   if(!c)return;
   const P=payRows(g,c);
   anyC=true;
   tPaid+=P.paid;tLeft+=Math.max(P.left,0);tDev+=P.dev;
   P.rows.forEach(r=>{if(!r.paid&&r.done&&r.plan){tReady+=r.plan;nReady++;}});
   const band=[...bands].find(b=>g.ids.indexOf(b.dataset.sid)>=0);
   P.rows.forEach(r=>{
    const el=cont.querySelector('.fzq[data-fzq="'+r.t.id+'"]');
    const ch=chipOf(r);
    if(!el||!ch)return;
    if(el.textContent!==ch.text)el.textContent=ch.text;
    if(el.title!==ch.title)el.title=ch.title;
    const cn='fzq '+ch.cls;
    if(el.className!==cn)el.className=cn;
   });
   if(!band)return;
   const box=band.querySelector('.fzg-b');
   const sm=band.querySelector('.fzg-s');
   if(sm&&c.sum!==''){
    const left=P.left,h='<span>Договор <b>'+money(P.base)+'</b></span>'+(P.extra?'<span>Доп. соглашения <b>'+money(P.extra)+'</b></span><span>Итого по плану <b>'+money(P.total)+'</b></span>':'')+'<span>Выплачено (факт) <b>'+money(P.paid)+'</b></span>'+(P.dev?'<span>Разница план/факт <b class="fzdev'+(P.dev<0?' ok':'')+'">'+sgn(P.dev)+'</b></span>':'')+'<span class="due">'+(left<0?'Переплата':'Осталось выплатить')+' <b>'+money(Math.abs(left))+'</b></span>';
    if(sm.__x!==h){sm.innerHTML=h;sm.__x=h;}
   }
   if(!box)return;
   const lines=P.xr.map(r=>{
    const j=r.q.j,ds=j.ds||r.t.start,de=j.de||r.t.end,add=days(ds,de)+1;
    return '<div>Доп. соглашение'+(j.n?' №'+E(j.n):'')+(j.nd?' от '+ruD(j.nd):'')+': <b>'+E(r.t.title)+'</b> · сроки '+ruD(ds)+' – '+ruD(de)+' (+'+add+' дн.)<span class="fzx-fin"> · план '+money(r.plan)+(r.paid?' · оплачено '+money(r.fact):'')+'</span></div>';
   });
   P.rows.filter(r=>r.paid&&r.dev&&r.role!=='x').forEach(r=>{
    lines.push('<div class="fzx-fin">'+(LAB[r.role]||'')+' «'+E(r.t.title)+'»: план '+money(r.plan)+', оплачено <b>'+money(r.fact)+'</b> (<span class="fzdev'+(r.dev<0?' ok':'')+'">'+sgn(r.dev)+'</span>)'+(r.role==='adv'||r.role==='mid'?'. Расчёт пересчитан.':'')+'</div>');
   });
   if(P.xr.length){
    let endAll=c.end;
    P.xr.forEach(r=>{const de=r.q.j.de||r.t.end;if(de&&(!endAll||de>endAll))endAll=de;});
    if(c.end)lines.push('<div>Срок по договору не меняется: до <b>'+ruD(c.end)+'</b>. С доп. соглашениями: до <b>'+ruD(endAll)+'</b></div>');
   }
   const old=box.querySelector('.fzx2');
   if(!lines.length){if(old)old.remove();return;}
   const h=lines.join('');
   if(old&&old.__h===h)return;
   if(old)old.remove();
   const el=document.createElement('div');
   el.className='fzx2';el.innerHTML=h;el.__h=h;
   const prev=box.querySelector('.fzx')||box.querySelector('.fzg-m');
   if(prev)prev.after(el);else box.appendChild(el);
  });
  const fs=document.querySelector('#finbox .fz-sum');
  if(fs&&anyC){
   const h='<span>К выплате сейчас <b>'+money(tReady)+'</b> ('+nReady+')</span><span>Выплачено (факт) <b>'+money(tPaid)+'</b></span>'+(tDev?'<span>Разница план/факт <b class="fzdev'+(tDev<0?' ok':'')+'">'+sgn(tDev)+'</b></span>':'')+'<span>Осталось выплатить <b>'+money(tLeft)+'</b></span>';
   if(fs.__x!==h){fs.innerHTML=h;fs.__x=h;}
  }
 }catch(e){}
}
function kick(){clearTimeout(kt);kt=setTimeout(augment,120);}
try{const cn=document.getElementById('content');if(cn)new MutationObserver(kick).observe(cn,{childList:true,subtree:true});}catch(e){}

/* ---------- форма выплаты этапа ---------- */
async function openPay(tid){
 if(!canEdit()){toast('Выплаты вносят руководитель и менеджер');return;}
 const pid=projectId;
 try{await fzr();}catch(e){}
 setL(pid,await sgetP(pid));
 const g=groupOf(tid),c=contractFor(g);
 if(!c){toast('Сначала заполните шапку подрядчика: кнопка «✎ Данные» в шапке раздела');return;}
 const P=payRows(g,c),r=P.rows.find(x=>x.t.id===tid);
 if(!r){toast('Этап не найден в оплате');return;}
 const qo=r.q?r.q.o:null,j=r.q?r.q.j:{},key=qo?'supply:'+pid+'#'+qo.id:'';
 let files=[];
 if(qo){try{const r0=await call('fileList',{taskId:key});files=(r0&&r0.files)||[];}catch(e){}}
 const RN={adv:'Аванс',mid:'Промежуточный платёж',fin:'Расчёт',full:'Оплата',x:'Доп. соглашение'};
 const isX=r.role==='x',manual=r.role==='adv'||r.role==='mid'||isX;
 const info=manual?'Плановая сумма этой выплаты задаётся вручную.':('Плановая сумма считается сама: '+(r.role==='full'?'вся сумма договора':'договор минус остальные выплаты, с учётом реально оплаченных')+(r.plan!==null?' — сейчас '+money(r.plan):' — укажите сумму договора в «✎ Данные»')+'.');
 const fl=files.map(f=>`<div class='zpf' data-zpf='${E(f.id)}'><span>${E(f.name)}</span><button type='button' class='danger' data-xpdel='${E(f.id)}'>Удалить</button></div>`).join('');
 const ds=j.ds||r.t.start,de=j.de||r.t.end;
 showForm(`<h2>Выплата: ${E(r.t.title)}</h2><p class='notice'>${E(c.name)} · сейчас: ${RN[r.role]}. Этап ${r.done?'выполнен':'ещё не выполнен'}.</p>
<label class='check'><input type='checkbox' id='xp_x' ${isX?'checked':''}><span>Это доп. соглашение (сумма прибавляется к стоимости договора, в аванс и расчёт не входит)</span></label>
<div id='xp_reg' class='${isX?'hidden':''}'><p class='notice'>${info}</p>${manual?`<label>Планируемая сумма, ₽<input id='xp_a' inputmode='decimal' value='${E(!isX&&qo&&qo.amount?qo.amount:'')}'></label>`:''}</div>
<div id='xp_ext' class='${isX?'':'hidden'}'><div class='formgrid'><label>Номер доп. соглашения<input id='xp_n' maxlength='40' value='${E(j.n||'')}'></label><label>Дата доп. соглашения<input id='xp_nd' type='date' value='${E(j.nd||today())}'></label></div><div class='formgrid'><label>Сроки доп. работ: с<input id='xp_ds' type='date' value='${E(ds)}'></label><label>по<input id='xp_de' type='date' value='${E(de)}'></label></div><label>Планируемая сумма доп. соглашения, ₽<input id='xp_ea' inputmode='decimal' value='${E(qo&&qo.amount?qo.amount:'')}'></label><p class='notice'>Срок по договору не меняется, сроки доп. соглашения показываются рядом с ними. Сами даты этапа правятся в Ганте.</p></div>
<label class='check'><input type='checkbox' id='xp_paid' ${j.pd?'checked':''} ${r.done||j.pd?'':'disabled'}><span>Оплачено</span></label>${r.done||j.pd?'':`<p class='notice'>Оплатить можно после того, как этап отмечен выполненным (статус «Готово»).</p>`}
<div class='formgrid'><label>Дата оплаты<input id='xp_pd' type='date' value='${E(j.pa||today())}'></label><label>Фактически оплачено, ₽<input id='xp_pv' inputmode='decimal' placeholder='как в плане' value='${E(r.q&&r.q.pv?r.q.pv:'')}'></label></div>
<p class='notice' id='xp_info'></p>
<h3>Файлы: доп. соглашение, подтверждение оплаты</h3><div id='xp_fl'>${fl||`<p class='notice'>Файлов пока нет.</p>`}</div><label>Добавить файлы<input id='xp_f' type='file' multiple></label>`,async()=>{
  const x=$('xp_x').checked,paid=!!$('xp_paid').checked&&!$('xp_paid').disabled,pdate=$('xp_pd').value||today(),add=[...($('xp_f').files||[])];
  let amount='';
  const note=Object.assign({},j,{t:tid,x:x?1:0,pd:paid?1:0,pa:paid?pdate:''});
  const pvT=norm($('xp_pv').value);
  if(paid&&pvT!=='')note.pv=pvT;else delete note.pv;
  if(x){
   amount=norm($('xp_ea').value);
   const a=$('xp_ds').value,b=$('xp_de').value;
   if(a&&b&&b<a)throw Error('Проверьте сроки доп. работ');
   if(!amount)throw Error('Укажите сумму доп. соглашения');
   note.n=$('xp_n').value.trim();note.nd=$('xp_nd').value;note.ds=a;note.de=b;
  }else{
   amount=manual&&$('xp_a')?norm($('xp_a').value):'';
   ['n','nd','ds','de','dd'].forEach(k=>{delete note[k];});
  }
  if(note.pv!==undefined&&num(note.pv)===(x?num(amount):(manual?num(amount):(r.plan||0))))delete note.pv;
  let id=qo?qo.id:'';
  const nt=JSON.stringify(note);
  if(qo)await sdo(pid,'orderEdit',{id:qo.id,title:qo.title,note:nt,amount:amount,discount:qo.discount||'',partner:qo.partner||'',payDate:qo.payDate||'',deliveryDate:qo.deliveryDate||'',fileUrl:qo.fileUrl||''});
  else id=await ordAddId(pid,c.H.stageId,{title:'@Q',note:nt,amount:amount});
  if(add.length){
   if(!id)throw Error('не удалось создать запись выплаты для файлов');
   for(let i=0;i<add.length;i++){toast('Файл '+(i+1)+' из '+add.length+': '+add[i].name);await D.upload('supply:'+pid+'#'+id,add[i],p=>{});}
  }
  try{$('dialog').close();}catch(e){}
  await refreshAll(pid);
 });
 const upd=()=>{
  const xn=$('xp_x').checked,pdn=$('xp_paid').checked;
  const plan=xn?num($('xp_ea').value):(manual&&$('xp_a')?num($('xp_a').value):(r.plan||0));
  const pvT=norm($('xp_pv').value),fact=pdn?(pvT!==''?num(pvT):plan):0;
  const others=P.rows.filter(z=>z!==r&&z.paid).reduce((s,z)=>s+(z.fact||0),0);
  const extraO=P.rows.filter(z=>z!==r&&z.role==='x').reduce((s,z)=>s+(z.plan||0),0);
  const total=P.base+extraO+(xn?plan:0);
  const left=r2(total-others-fact),dev=pdn?r2(fact-plan):0;
  const e=$('xp_info');
  if(e)e.innerHTML='План: <b>'+money(plan)+'</b>'+(pdn?' · оплачено: <b>'+money(fact)+'</b>'+(dev?' · разница: <b>'+sgn(dev)+'</b>':''):' · не оплачено')+' · по договору '+(left<0?'переплата':'осталось')+': <b>'+money(Math.abs(left))+'</b>'+(pdn&&dev&&(r.role==='adv'||r.role==='mid')?'<br>Расчёт пересчитается с учётом фактической суммы.':'');
 };
 ['xp_x','xp_a','xp_ea','xp_paid','xp_pv'].forEach(id=>{const e=$(id);if(e){e.addEventListener('input',upd);e.addEventListener('change',upd);}});
 upd();
 const xc=$('xp_x');
 if(xc)xc.addEventListener('change',()=>{$('xp_reg').classList.toggle('hidden',xc.checked);$('xp_ext').classList.toggle('hidden',!xc.checked);});
 const box=$('xp_fl');
 if(box)box.addEventListener('click',async e=>{
  const b=e.target.closest?e.target.closest('[data-xpdel]'):null;
  if(!b||!confirm('Удалить файл?'))return;
  try{await call('fileDelete',{taskId:key,id:b.dataset.xpdel});const row=box.querySelector('[data-zpf="'+b.dataset.xpdel+'"]');if(row)row.remove();}
  catch(err){toast('Не удалось удалить: '+msg(err));}
 });
}
window.addEventListener('click',e=>{
 const t=e.target;
 if(!t||!t.closest)return;
 const q=t.closest('[data-fzq]');
 if(q){e.stopImmediatePropagation();e.preventDefault();openPay(q.dataset.fzq).catch(err=>toast('Не удалось открыть выплату: '+msg(err)));}
},true);
const oRender=render;
render=function(){const r=oRender.apply(this,arguments);kick();return r;};
})();
