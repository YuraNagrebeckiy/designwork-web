'use strict';
/* Выплаты и доп. соглашения подрядчика: единая форма по значку выплаты слева от названия этапа.
   В форме можно: указать сумму (аванс, промежуточная), отметить «Это доп. соглашение» (номер, дата, сроки, сумма), отметить оплату с датой и приложить файлы
   (доп. соглашение, подтверждение оплаты). Доп. соглашение не входит в аванс и расчёт, его сумма добавляется к стоимости договора в шапке,
   сроки по договору не меняются: рядом показываются сроки доп. соглашений и итоговый срок. Данные в тех же служебных записях (@Q с признаком x). */
(function(){
const D=window.DIO;
if(!D||typeof showForm==='undefined'||typeof call==='undefined'||typeof state==='undefined')return;
const E=esc,CT='@дог:';
const st=document.createElement('style');
st.textContent='.fzx2{margin-top:6px;font-size:13px;color:var(--muted);line-height:1.55}.fzx2 b{color:var(--ink)}.fzoff .fzx2 .fzx-fin{display:none}';
document.head.appendChild(st);
const num=v=>{const n=Number(String(v===null||v===undefined?'':v).split(' ').join('').split(',').join('.'));return isFinite(n)?n:0;};
const norm=v=>{const t=String(v||'').split(' ').join('').split(',').join('.');return t===''?'':(isFinite(Number(t))?t:'');};
const money=v=>{if(v===''||v===null||v===undefined)return '—';const n=Number(v);return isFinite(n)?n.toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽':'—';};
const ruD=d=>d?String(d).slice(8,10)+'.'+String(d).slice(5,7)+'.'+String(d).slice(0,4):'';
const msg=e=>String((e&&e.message)||e||'неизвестная ошибка');
const alive=x=>x&&x.deleted!=='true'&&x.deleted!==true;
const jp=s=>{try{return JSON.parse(s||'{}')||{};}catch(e){return {};}};
const r2=n=>Math.round(n*100)/100;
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
const groupOf=sid=>groupsNow().find(g=>g.ids.indexOf(sid)>=0)||null;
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
function payRows(g,c){
 const q=new Map();
 L.orders.filter(o=>alive(o)&&o.title==='@Q'&&o.stageId===c.H.stageId).forEach(o=>{const j=jp(o.note);if(j.t)q.set(j.t,{o:o,j:j,amount:o.amount,paid:!!j.pd,x:!!j.x});});
 const reg=g.roots.filter(t=>!(q.get(t.id)||{}).x),base=num(c.sum);
 const rows=reg.map((t,i)=>({t:t,q:q.get(t.id)||null,role:reg.length===1?'full':(i===0?'adv':(i===reg.length-1?'fin':'mid')),amount:null}));
 const planned=rows.filter(r=>r.role==='adv'||r.role==='mid').reduce((s,r)=>s+(r.q&&r.q.amount!==''?num(r.q.amount):0),0);
 rows.forEach(r=>{
  if(r.role==='fin')r.amount=base?r2(base-planned):null;
  else if(r.role==='full')r.amount=base?base:null;
  else r.amount=(r.q&&r.q.amount!==''&&r.q.amount!==undefined)?num(r.q.amount):null;
 });
 const xr=g.roots.filter(t=>(q.get(t.id)||{}).x).map(t=>{const x=q.get(t.id);return {t:t,q:x,role:'x',amount:(x.amount===''||x.amount===undefined)?null:num(x.amount)};});
 const all=rows.concat(xr);
 all.forEach(r=>{r.paid=!!(r.q&&r.q.paid);r.done=r.t.status==='Готово';});
 const extra=xr.reduce((s,r)=>s+(r.amount||0),0);
 return {rows:all,base:base,extra:extra,total:r2(base+extra),xr:xr};
}

/* ---------- шапка: итоговая стоимость и доп. соглашения ---------- */
function augment(){
 try{
  if(!state||typeof view==='undefined'||view!=='projects'||!projectId||L.pid!==projectId)return;
  const bands=document.querySelectorAll('#content .fzg[data-sid]');
  if(!bands.length)return;
  const G=groupsNow(),ok=sumsOk();
  bands.forEach(b=>{
   const dop=b.querySelector('[data-fzs="dop"]');if(dop)dop.remove();
   const g=G.find(x=>x.ids[0]===b.dataset.sid)||G.find(x=>x.ids.indexOf(b.dataset.sid)>=0);
   const c=g&&contractFor(g),old=b.querySelector('.fzx2'),box=b.querySelector('.fzg-b');
   if(!c||!box){if(old)old.remove();return;}
   const P=payRows(g,c);
   if(ok&&P.extra>0){
    const sp=b.querySelector('.fzg-s span');
    if(sp){
     const bb=sp.querySelector('b');
     if(bb&&bb.textContent!==money(P.total))bb.textContent=money(P.total);
     if(sp.firstChild&&sp.firstChild.nodeType===3&&sp.firstChild.textContent.indexOf('с доп.')<0)sp.firstChild.textContent='Договор с доп. соглашениями ';
    }
   }
   if(!P.xr.length){if(old)old.remove();return;}
   let endAll=c.end;
   const lines=P.xr.map(r=>{
    const j=r.q.j,ds=j.ds||r.t.start,de=j.de||r.t.end,add=days(ds,de)+1;
    if(de&&(!endAll||de>endAll))endAll=de;
    return '<div>Доп. соглашение'+(j.n?' №'+E(j.n):'')+(j.nd?' от '+ruD(j.nd):'')+': <b>'+E(r.t.title)+'</b> · сроки '+ruD(ds)+' – '+ruD(de)+' (+'+add+' дн.)'+(ok?'<span class="fzx-fin"> · '+money(r.amount)+(r.paid?' · выплачено':'')+'</span>':'')+'</div>';
   });
   if(c.end)lines.push('<div>Срок по договору не меняется: до <b>'+ruD(c.end)+'</b>. С доп. соглашениями: до <b>'+ruD(endAll)+'</b></div>');
   const h=lines.join('');
   if(old&&old.__h===h)return;
   if(old)old.remove();
   const el=document.createElement('div');
   el.className='fzx2';el.innerHTML=h;el.__h=h;
   const prev=box.querySelector('.fzx')||box.querySelector('.fzg-m');
   if(prev)prev.after(el);else box.appendChild(el);
  });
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
 const info=manual?'Сумма этой выплаты задаётся вручную.':('Сумма считается сама: '+(r.role==='full'?'вся сумма договора':'договор минус остальные выплаты')+(r.amount!==null?' — сейчас '+money(r.amount):' — укажите сумму договора в «✎ Данные»')+'.');
 const fl=files.map(f=>`<div class='zpf' data-zpf='${E(f.id)}'><span>${E(f.name)}</span><button type='button' class='danger' data-xpdel='${E(f.id)}'>Удалить</button></div>`).join('');
 const ds=j.ds||r.t.start,de=j.de||r.t.end;
 showForm(`<h2>Выплата: ${E(r.t.title)}</h2><p class='notice'>${E(c.name)} · сейчас: ${RN[r.role]}. Этап ${r.done?'выполнен':'ещё не выполнен'}.</p>
<label class='check'><input type='checkbox' id='xp_x' ${isX?'checked':''}><span>Это доп. соглашение (сумма прибавляется к стоимости договора, в аванс и расчёт не входит)</span></label>
<div id='xp_reg' class='${isX?'hidden':''}'><p class='notice'>${info}</p>${manual?`<label>Сумма выплаты, ₽<input id='xp_a' inputmode='decimal' value='${E(!isX&&qo&&qo.amount?qo.amount:'')}'></label>`:''}</div>
<div id='xp_ext' class='${isX?'':'hidden'}'><div class='formgrid'><label>Номер доп. соглашения<input id='xp_n' maxlength='40' value='${E(j.n||'')}'></label><label>Дата доп. соглашения<input id='xp_nd' type='date' value='${E(j.nd||today())}'></label></div><div class='formgrid'><label>Сроки доп. работ: с<input id='xp_ds' type='date' value='${E(ds)}'></label><label>по<input id='xp_de' type='date' value='${E(de)}'></label></div><label>Сумма доп. соглашения, ₽<input id='xp_ea' inputmode='decimal' value='${E(qo&&qo.amount?qo.amount:'')}'></label><p class='notice'>Сроки по договору не меняются, сроки доп. соглашения показываются рядом с ними. Сами даты этапа правятся в Ганте.</p></div>
<label class='check'><input type='checkbox' id='xp_paid' ${j.pd?'checked':''} ${r.done||j.pd?'':'disabled'}><span>Оплачено</span></label>${r.done||j.pd?'':`<p class='notice'>Оплатить можно после того, как этап отмечен выполненным (статус «Готово»).</p>`}
<label>Дата оплаты<input id='xp_pd' type='date' value='${E(j.pa||today())}'></label>
<h3>Файлы: доп. соглашение, подтверждение оплаты</h3><div id='xp_fl'>${fl||`<p class='notice'>Файлов пока нет.</p>`}</div><label>Добавить файлы<input id='xp_f' type='file' multiple></label>`,async()=>{
  const x=$('xp_x').checked,paid=!!$('xp_paid').checked&&!$('xp_paid').disabled,pdate=$('xp_pd').value||today(),add=[...($('xp_f').files||[])];
  let amount='';
  const note=Object.assign({},j,{t:tid,x:x?1:0,pd:paid?1:0,pa:paid?pdate:''});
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
