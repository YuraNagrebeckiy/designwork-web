'use strict';
/* Дополнительные работы по договору подрядчика (доп. соглашение).
   Кнопка «+ Доп. работа» в шапке раздела: создаёт связанный этап после последнего этапа подрядчика, записывает сумму как дополнительную работу
   (она прибавляется к договору, но не к авансу и расчёту), продлевает срок договора на длительность работ и принимает файлы доп. соглашения.
   Выплата по доп. работе открывается своей формой: сумма, оплачено, файлы подтверждения. Данные хранятся в тех же служебных записях (@Q с признаком x). */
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
const cmp=(a,b)=>String(a.start).localeCompare(String(b.start))||String(a.title).localeCompare(String(b.title),'ru');
const role=()=>(state&&state.me)?(state.me.roleReal||state.me.role||''):'';
const canEdit=()=>role()==='admin'||role()==='manager';
const sumsOk=()=>canEdit()||role()==='observer';
let L={pid:'',types:[],stages:[],orders:[]},XQ=new Map(),kt=0;
const sgetP=pid=>D.fcall('supplyGet',{projectId:pid},60000);
const sdo=(pid,op,pl)=>D.fcall('supplyDo',Object.assign({op:op,projectId:pid},pl),60000);
function setL(pid,d){
 L={pid:pid,types:(d&&d.types)||[],stages:(d&&d.stages)||[],orders:(d&&d.orders)||[]};
 const sid=new Map(L.stages.filter(alive).map(s=>[s.id,s.typeId])),ct=new Set(L.types.filter(alive).filter(t=>String(t.title).indexOf(CT)===0).map(t=>t.id));
 XQ=new Map();
 L.orders.filter(o=>alive(o)&&o.title==='@Q'&&ct.has(sid.get(o.stageId))).forEach(o=>{const j=jp(o.note);if(j.t&&j.x)XQ.set(j.t,{o:o,j:j});});
}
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
  if(g.ids.indexOf(j.g)>=0)return {H:o,t:t,name:String(t.title).slice(CT.length),end:o.deliveryDate||'',j:j};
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
const mkStage=(pid,title,start,end,deps)=>call('taskCreate',{projectId:pid,parentId:'',section:'build',title:title,start:start,end:end,assigneeId:'',deps:deps||[],lag:0,kind:'stage',calendarEnabled:false});

/* ---------- строки в шапке раздела ---------- */
function augment(){
 try{
  if(!state||typeof view==='undefined'||view!=='projects'||!projectId||L.pid!==projectId)return;
  const bands=document.querySelectorAll('#content .fzg[data-sid]');
  if(!bands.length)return;
  const G=groupsNow();
  bands.forEach(b=>{
   const g=G.find(x=>x.ids[0]===b.dataset.sid)||G.find(x=>x.ids.indexOf(b.dataset.sid)>=0);
   if(!g)return;
   const c=contractFor(g),acts=b.querySelector('.fzg-a');
   if(acts&&canEdit()&&!acts.querySelector('[data-fzs="dop"]')){
    const bt=document.createElement('button');
    bt.type='button';bt.dataset.fzs='dop';bt.dataset.sid=b.dataset.sid;bt.textContent='+ Доп. работа';
    acts.appendChild(bt);
   }
   const old=b.querySelector('.fzx2'),box=b.querySelector('.fzg-b');
   const xs=c?g.roots.filter(t=>XQ.has(t.id)):[];
   if(!xs.length||!box){if(old)old.remove();return;}
   const money_ok=sumsOk();
   const rows=xs.map(t=>{
    const q=XQ.get(t.id),j=q.j,amt=q.o.amount;
    return '<div>Доп. соглашение'+(j.n?' №'+E(j.n):'')+(j.nd?' от '+ruD(j.nd):'')+': <b>'+E(t.title)+'</b> · '+ruD(t.start)+' – '+ruD(t.end)+(j.dd?' · срок договора +'+j.dd+' дн.':'')+(money_ok?'<span class="fzx-fin"> · '+money(amt)+(j.pd?' · выплачено':'')+'</span>':'')+'</div>';
   }).join('');
   const h=rows;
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

/* ---------- форма «Доп. работа» ---------- */
async function openExtra(sid){
 if(!canEdit()){toast('Доп. работы вносят руководитель и менеджер');return;}
 const pid=projectId;
 try{await fzr();}catch(e){}
 setL(pid,await sgetP(pid));
 const g=groupOf(sid),c=contractFor(g);
 if(!g){toast('Раздел не найден, обновите страницу');return;}
 if(!c){toast('Сначала заполните шапку подрядчика: кнопка «✎ Данные»');return;}
 const last=g.roots.reduce((m,t)=>String(t.end)>String(m.end)?t:m,g.roots[0]),s=plus(last.end,1);
 showForm(`<h2>Доп. работа</h2><p class='notice'>${E(c.name)}. Новый этап встанет после «${E(last.title)}». Сумма прибавится к договору как дополнительная работа, а срок договора продлится на длительность работ.</p><label>Что за работы<input id='ex_n' maxlength='200' placeholder='Например: дополнительные ограждения'></label><div class='formgrid'><label>Номер доп. соглашения<input id='ex_no' maxlength='40'></label><label>Дата доп. соглашения<input id='ex_dt' type='date' value='${today()}'></label></div><div class='formgrid'><label>Начало работ<input id='ex_a' type='date' value='${s}'></label><label>Окончание работ<input id='ex_b' type='date' value='${plus(s,6)}'></label></div><label>Сумма доп. работ, ₽<input id='ex_s' inputmode='decimal'></label><label class='check'><input type='checkbox' id='ex_ext' checked><span>Продлить срок договора на длительность работ${c.end?' (сейчас до '+ruD(c.end)+')':''}</span></label><label>Файлы доп. соглашения с устройства (можно несколько)<input id='ex_f' type='file' multiple></label><p class='notice' id='ex_log'></p>`,async()=>{
  const n=$('ex_n').value.trim(),a=$('ex_a').value,b=$('ex_b').value,sum=norm($('ex_s').value),no=$('ex_no').value.trim(),dt=$('ex_dt').value,ext=$('ex_ext').checked,files=[...($('ex_f').files||[])];
  if(!n)throw Error('Укажите, что за работы');
  if(!a||!b||b<a)throw Error('Проверьте сроки работ');
  const log=t=>{const e=$('ex_log');if(e)e.textContent=t;};
  const dur=days(a,b)+1,errs=[];
  log('Создаю этап в Ганте…');
  const id=await mkStage(pid,n,a,b,[last.id]);
  let qid='';
  try{
   log('Записываю доп. соглашение и сумму…');
   qid=await ordAddId(pid,c.H.stageId,{title:'@Q',note:JSON.stringify({t:id,x:1,pd:0,pa:'',n:no,nd:dt,dd:ext?dur:0}),amount:sum});
  }catch(e){errs.push('сумма: '+msg(e));}
  if(ext&&c.end){
   try{
    log('Продлеваю срок договора…');
    const o=c.H;
    await sdo(pid,'orderEdit',{id:o.id,title:o.title,note:o.note||'',amount:o.amount||'',discount:o.discount||'',partner:o.partner||'',payDate:o.payDate||'',deliveryDate:plus(c.end,dur),fileUrl:o.fileUrl||''});
   }catch(e){errs.push('срок договора: '+msg(e));}
  }
  if(files.length){
   if(!qid)errs.push('файлы: не создана запись доп. соглашения');
   else for(let i=0;i<files.length;i++){
    try{log('Файл '+(i+1)+' из '+files.length+': '+files[i].name);await D.upload('supply:'+pid+'#'+qid,files[i],p=>{});}
    catch(e){errs.push('файл «'+files[i].name+'»: '+msg(e));}
   }
  }
  try{$('dialog').close();}catch(e){}
  await refreshAll(pid);
  if(errs.length)throw Error('Этап создан, но не всё записалось: '+errs.join('; '));
  toast('Доп. работа добавлена');
 });
}

/* ---------- выплата по доп. работе ---------- */
async function openExtraPay(tid){
 if(!canEdit()){toast('Выплаты вносят руководитель и менеджер');return;}
 const pid=projectId;
 try{await fzr();}catch(e){}
 setL(pid,await sgetP(pid));
 const q=XQ.get(tid),t=(state.tasks||[]).find(x=>x.id===tid);
 if(!q||!t){toast('Доп. работа не найдена');return;}
 const qo=q.o,j=q.j,key='supply:'+pid+'#'+qo.id,done=t.status==='Готово';
 let files=[];
 try{const r0=await call('fileList',{taskId:key});files=(r0&&r0.files)||[];}catch(e){}
 const fl=files.map(f=>`<div class='zpf' data-zpf='${E(f.id)}'><span>${E(f.name)}</span><button type='button' class='danger' data-exdel='${E(f.id)}'>Удалить</button></div>`).join('');
 showForm(`<h2>Доп. работа: ${E(t.title)}</h2><p class='notice'>${j.n?'Доп. соглашение №'+E(j.n)+' ':''}${j.nd?'от '+ruD(j.nd)+'. ':''}Сроки ${ruD(t.start)} – ${ruD(t.end)}${j.dd?' · срок договора продлён на '+j.dd+' дн.':''}</p><label>Сумма доп. работ, ₽<input id='xp_a' inputmode='decimal' value='${E(qo.amount||'')}'></label><label class='check'><input type='checkbox' id='xp_paid' ${j.pd?'checked':''} ${done||j.pd?'':'disabled'}><span>Оплачено</span></label>${done||j.pd?'':`<p class='notice'>Оплатить можно после того, как этап отмечен выполненным (статус «Готово»).</p>`}<label>Дата оплаты<input id='xp_pd' type='date' value='${E(j.pa||today())}'></label><h3>Доп. соглашение и подтверждение оплаты</h3><div id='xp_fl'>${fl||`<p class='notice'>Файлов пока нет.</p>`}</div><label>Добавить файлы<input id='xp_f' type='file' multiple></label>`,async()=>{
  const amount=norm($('xp_a').value),paid=!!$('xp_paid').checked&&!$('xp_paid').disabled,pdate=$('xp_pd').value||today(),add=[...($('xp_f').files||[])];
  const note=JSON.stringify(Object.assign({},j,{t:tid,x:1,pd:paid?1:0,pa:paid?pdate:''}));
  await sdo(pid,'orderEdit',{id:qo.id,title:qo.title,note:note,amount:amount,discount:qo.discount||'',partner:qo.partner||'',payDate:qo.payDate||'',deliveryDate:qo.deliveryDate||'',fileUrl:qo.fileUrl||''});
  for(let i=0;i<add.length;i++){toast('Файл '+(i+1)+' из '+add.length+': '+add[i].name);await D.upload(key,add[i],p=>{});}
  try{$('dialog').close();}catch(e){}
  await refreshAll(pid);
 });
 const box=$('xp_fl');
 if(box)box.addEventListener('click',async e=>{
  const b=e.target.closest?e.target.closest('[data-exdel]'):null;
  if(!b||!confirm('Удалить файл?'))return;
  try{await call('fileDelete',{taskId:key,id:b.dataset.exdel});const row=box.querySelector('[data-zpf="'+b.dataset.exdel+'"]');if(row)row.remove();}
  catch(err){toast('Не удалось удалить: '+msg(err));}
 });
}

window.addEventListener('click',e=>{
 const t=e.target;
 if(!t||!t.closest)return;
 const q=t.closest('[data-fzq]');
 if(q&&XQ.has(q.dataset.fzq)){e.stopImmediatePropagation();e.preventDefault();openExtraPay(q.dataset.fzq).catch(err=>toast('Не удалось открыть: '+msg(err)));return;}
 const b=t.closest('[data-fzs="dop"]');
 if(b){e.stopImmediatePropagation();e.preventDefault();openExtra(b.dataset.sid).catch(err=>toast('Не удалось открыть: '+msg(err)));}
},true);
const oRender=render;
render=function(){const r=oRender.apply(this,arguments);kick();return r;};
})();
