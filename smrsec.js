'use strict';
/* Строительно-монтажные работы: раздел = этап Ганта (или цепочка связанных этапов) + шапка подрядчика (сворачивается) + выплаты по этапам раздела.
   Этапы, связанные зависимостями (в любую сторону), относятся к одному разделу; несвязанные этапы разделены своими плашками.
   Данные в таблицах комплектации под служебными именами: @дог:<раздел> (подрядчик), @H (шапка), @Q (выплата по задаче), @F (файлы сметы). Сервер не меняется. */
(function(){
if(typeof document==='undefined'||typeof render==='undefined'||typeof showForm==='undefined'||typeof state==='undefined'||!window.DIO)return;
const D=window.DIO,E=esc;
const CT='@дог:',CFG='@дог-доступ';
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){}return null;};
const EXTRA=['Монтаж лестницы','Электромонтажные работы','Сантехника и водоснабжение','Отопление и котельная','Вентиляция и кондиционирование','Окна и двери','Фасадные работы','Кровельные работы','Бетонные и земляные работы','Кладочные работы','Плиточные работы','Штукатурные и малярные работы','Полы и паркет','Потолки и ГКЛ','Столярные изделия и мебель','Металлоконструкции и ограждения','Благоустройство и ландшафт','Бассейн и СПА','Умный дом и слаботочные системы','Авторский надзор'];
const TPLG=[
['Этапы этого объекта (Ганг)',null],
['СМР Квартира (интерьер)',['Подготовительный период','Устройство перекрытия','Возведение и черновая отделка стен','Устройство полов','Потолки и откосы','Предчистовая и чистовая отделка','Завершение стройки']],
['СМР Здание',['Нулевой цикл и фундамент','Возведение коробки','Межэтажные перекрытия','Кровля','Тепловой контур и фасад']],
['СМР Здание из сруба',['Нулевой цикл и фундамент','Подготовка комплекта и сборка сруба','Кровля','Усадка сруба','Тепловой контур и наружная защита','Инженерные системы','Полы, потолки и внутренняя отделка','Завершение стройки']],
['Разделы подрядчиков',EXTRA]
];
const LAB={adv:'Аванс',mid:'Промежуточный платёж',fin:'Расчёт',full:'Оплата',x:'Доп. работа'};
const SH={adv:'Аванс',mid:'Промеж.',fin:'Расчёт',full:'Оплата',x:'Доп.'};
const PDFCSS='body{font:12px/1.4 Arial,Helvetica,sans-serif;color:#111;margin:14mm 10mm}h1{font-size:18px;margin:0 0 4px}.sub{color:#555;margin-bottom:14px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #888;padding:5px 7px;text-align:left;vertical-align:top}th{background:#eee}td.r,th.r{text-align:right;white-space:nowrap}tr.g td{background:#dfe6ee;font-weight:bold}tr.g small{display:block;font-weight:normal;color:#444}tr.sb td{background:#eef1f5;font-weight:bold}tfoot td{font-weight:bold;background:#f6f6f6}@page{size:A4 landscape;margin:10mm}';
const st=document.createElement('style');
st.textContent=`.fz{margin:0 0 12px;border:1px solid var(--line);border-radius:14px;background:var(--panel);padding:10px 12px}
.fz-top{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.fz-top b{font-size:16px}.fz-top .sp{flex:1}.fz-top button{min-height:34px}
.fz-sum{display:flex;flex-wrap:wrap;gap:4px 18px;margin-top:8px;font-size:13px;color:var(--muted)}.fz-sum b{color:var(--ink);font-size:15px}
.fz-loose{margin-top:8px;font-size:13px}.fz-loose button{min-height:30px;padding:2px 10px;margin:2px 6px 2px 0}
.fzg{position:sticky;left:0;box-sizing:border-box;margin:6px 0 4px;border:1px solid var(--line);border-left:4px solid var(--accent);border-radius:10px;background:var(--panel);z-index:3}
.fzg-h{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;padding:8px 12px;cursor:pointer}.fzg-h b{font-size:15px}.fzg-h small{color:var(--muted)}
.fzg-arr{display:inline-block;width:14px;color:var(--accent);transition:transform .15s}.fzg.c .fzg-arr{transform:rotate(-90deg)}
.fzg-a{display:flex;flex-wrap:wrap;gap:6px;margin-left:auto}.fzg-a button{min-height:30px;padding:2px 10px}
.fzg.c .fzg-a,.fzg.c .fzg-b{display:none}
.fzg-b{padding:0 12px 10px}.fzg-m{font-size:13px;color:var(--muted);line-height:1.5}.fzg-m a{color:inherit}
.fzg-s{display:flex;flex-wrap:wrap;gap:4px 18px;margin-top:6px;padding:6px 10px;border-radius:8px;background:var(--soft);font-size:13px;color:var(--muted)}.fzg-s b{color:var(--ink);font-size:15px}.fzg-s .due b{color:#c4453d}
.fzq{display:inline-flex;align-items:center;margin:0 6px 0 0;padding:1px 8px;border-radius:999px;border:1px solid var(--line);background:var(--soft);font-size:11px;font-weight:600;white-space:nowrap;cursor:pointer;vertical-align:middle}
.fzq.paid{background:#dcebe2;color:#1f3d2d;border-color:#9cc5ab}.fzq.ready{background:#fde3e0;color:#8a2a22;border-color:#e6a39b}.fzq.none{color:var(--muted);border-style:dashed}
.fzoff .fzq,.fzoff .fzg-s{display:none}
.fzf-row{border:1px solid var(--line);border-radius:10px;padding:8px 10px;margin:6px 0;display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center}.fzf-row .fn{flex:1 1 180px;min-width:0;overflow-wrap:anywhere}.fzf-row button,.fzf-row a{min-height:36px;padding:5px 10px}
#fzf_view{margin:10px 0;border:1px solid var(--line);border-radius:10px;padding:8px}#fzf_view img{max-width:100%;max-height:70dvh;display:block;margin:6px auto}#fzf_view iframe{width:100%;height:65dvh;border:0}
.fp-prev{border:1px solid var(--line);border-radius:10px;padding:8px;background:#fff;color:#111;max-height:55dvh;overflow:auto}.fp-prev table{width:100%;border-collapse:collapse;font-size:12px}.fp-prev th,.fp-prev td{border:1px solid #888;padding:4px 6px;text-align:left;vertical-align:top}.fp-prev th{background:#eee}.fp-prev td.r,.fp-prev th.r{text-align:right;white-space:nowrap}.fp-prev tr.g td{background:#dfe6ee;font-weight:bold}.fp-prev tr.g small{display:block;font-weight:normal;color:#444}.fp-prev tr.sb td{background:#eef1f5;font-weight:bold}`;
document.head.appendChild(st);
const p2=n=>String(n).padStart(2,'0');
const fmtSize=n=>{n=Number(n)||0;if(n<1024)return n+' Б';if(n<1048576)return (n/1024).toFixed(1).replace('.',',')+' КБ';if(n<1073741824)return (n/1048576).toFixed(1).replace('.',',')+' МБ';return (n/1073741824).toFixed(2).replace('.',',')+' ГБ';};
const fmtAt=s=>{const d=new Date(s);return isNaN(d)?'':p2(d.getDate())+'.'+p2(d.getMonth()+1)+' '+p2(d.getHours())+':'+p2(d.getMinutes());};
const num=v=>{const n=Number(String(v===null||v===undefined?'':v).split(' ').join('').split(',').join('.'));return isFinite(n)?n:0;};
const norm=v=>{const t=String(v||'').split(' ').join('').split(',').join('.');return t===''?'':(isFinite(Number(t))?t:'');};
const money=v=>{if(v===''||v===null||v===undefined)return '—';const n=Number(v);return isFinite(n)?n.toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽':'—';};
const ruD=d=>d?String(d).slice(8,10)+'.'+String(d).slice(5,7)+'.'+String(d).slice(0,4):'';
const r2=n=>Math.round(n*100)/100;
const nextDay=d=>new Date(Date.parse(d+'T00:00:00Z')+864e5).toISOString().slice(0,10);
const clean=s=>String(s||'').replace(/^[0-9. )]+/,'').trim();
const nz=s=>String(s||'').toLowerCase().split('ё').join('е').split(String.fromCharCode(160)).join(' ');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const meR=()=>(state&&state.me)?(state.me.roleReal||state.me.role||''):'';
const pidNow=()=>(typeof projectId!=='undefined')?projectId:'';
const alive=x=>x&&x.deleted!=='true'&&x.deleted!==true;
const jn=o=>{try{return JSON.parse(o.note||'{}')||{};}catch(e){return {};}};
const isAdm=()=>meR()==='admin';
const finOn=()=>LS('dwFzFin')!=='off';
const syncFin=()=>document.documentElement.classList.toggle('fzoff',!finOn());
syncFin();
let V={};
try{V=JSON.parse(LS('dwFzV')||'{}')||{};}catch(e){V={};}
const vOf=id=>V[id]||'i';
const F={pid:'',types:[],stages:[],orders:[],counts:{},canEdit:false,name:'',at:0,busy:false};
let CUR={secs:[],loose:[],acc:[],cfgT:null,byType:new Map()};
let PD=[],PS=[],fzT='',files=[],busy=false,shared=false;
const canWrite=()=>F.canEdit&&(meR()==='admin'||meR()==='manager');
function sumsOk(m){
 const r=meR();
 if(r==='admin'||r==='manager'||r==='observer')return true;
 if(r==='foreman')return (m.acc||[]).indexOf(state.me.id)>=0;
 return false;
}
const taskById=id=>id?(state.tasks||[]).find(t=>t.id===id):null;
const byStart=(a,b)=>String(a.start).localeCompare(String(b.start))||String(a.title).localeCompare(String(b.title),'ru');
function buildStages(){const sm=state.sections||{};return (state.tasks||[]).filter(t=>t.projectId===pidNow()&&!t.parentId&&sm[t.id]==='build').sort(byStart);}
const onBuild=()=>{const c=document.getElementById('content');return !!(c&&typeof view!=='undefined'&&view==='projects'&&pidNow()&&c.querySelector('.sectabs button.on[data-sec="build"]'));};
async function fload(force){
 const pid=pidNow();
 if(!pid)return;
 if(F.busy){if(!force)return;for(let i=0;i<60&&F.busy;i++)await sleep(100);}
 if(!force&&F.pid===pid&&Date.now()-F.at<45000)return;
 F.busy=true;
 try{
  const d=await D.fcall('supplyGet',{projectId:pid},60000);
  let c={};
  try{c=(await D.fcall('fileCountsSupply',{projectId:pid},40000))||{};}catch(e){}
  F.pid=pid;F.types=d.types||[];F.stages=d.stages||[];F.orders=d.orders||[];F.canEdit=!!d.canEdit;F.name=d.projectName||'';F.counts=c;
 }catch(e){
  if(F.pid!==pid){F.pid=pid;F.types=[];F.stages=[];F.orders=[];F.canEdit=false;F.counts={};}
 }finally{F.busy=false;F.at=Date.now();}
 apply();
}
const sdo=(op,pl)=>D.fcall('supplyDo',Object.assign({op:op,projectId:F.pid},pl),60000);
const ordEdit=(o,patch)=>sdo('orderEdit',Object.assign({id:o.id,title:o.title,note:o.note||'',amount:o.amount||'',discount:o.discount||'',partner:o.partner||'',payDate:o.payDate||'',deliveryDate:o.deliveryDate||'',fileUrl:o.fileUrl||''},patch));
const ordAdd=(stageId,title,note,extra)=>sdo('orderAdd',Object.assign({stageId:stageId,title:title,note:note,amount:'',discount:'',partner:'',payDate:'',deliveryDate:'',fileUrl:''},extra||{}));
const stageOf=t=>F.stages.find(s=>s.typeId===t.id);
async function ensureStage(type){
 let s=stageOf(type);
 if(s)return s;
 await sdo('stageAdd',{typeId:type.id,title:'@',deliveryDate:''});
 await fload(true);
 s=stageOf(type);
 if(!s)throw Error('Не удалось создать служебный раздел');
 return s;
}
function model(){
 const types=F.types.filter(alive),sid=new Map(),byType=new Map();
 F.stages.filter(alive).forEach(s=>sid.set(s.id,s.typeId));
 F.orders.filter(alive).forEach(o=>{const t=sid.get(o.stageId);if(!t)return;if(!byType.has(t))byType.set(t,[]);byType.get(t).push(o);});
 const cfgT=types.find(t=>t.title===CFG);
 let acc=[];
 if(cfgT){const o=(byType.get(cfgT.id)||[]).find(x=>x.title==='@C');if(o&&Array.isArray(jn(o).f))acc=jn(o).f;}
 const cmap=new Map(),loose=[];
 types.filter(t=>String(t.title).indexOf(CT)===0).forEach(t=>{
  const os=byType.get(t.id)||[],H=os.find(o=>o.title==='@H'),h=H?jn(H):{};
  const c={t:t,id:t.id,H:H||null,Fo:os.find(o=>o.title==='@F')||null,company:t.partner||'',rep:h.n||'',phone:h.p||'',task:h.g||'',sum:H?H.amount:'',signed:H?H.payDate:'',q:new Map()};
  os.filter(o=>o.title==='@Q').forEach(o=>{const j=jn(o);if(j.t)c.q.set(j.t,{o:o,x:!!j.x,paid:!!j.pd,paidAt:j.pa||'',amount:o.amount});});
  if(c.task&&taskById(c.task))cmap.set(c.task,c);else loose.push(c);
 });
 const all=(state.tasks||[]).filter(t=>t.projectId===pidNow()),by=new Map(all.map(t=>[t.id,t]));
 const stagesL=buildStages(),par=new Map(stagesL.map(t=>[t.id,t.id]));
 const find=x=>{while(par.get(x)!==x)x=par.get(x);return x;};
 const top=id=>{let t=by.get(id),n=0;while(t&&t.parentId&&n<12){t=by.get(t.parentId);n++;}return t?t.id:null;};
 all.forEach(t=>{
  const a=top(t.id);
  if(!a||!par.has(a))return;
  arr(t.deps).forEach(d=>{const b=top(d);if(!b||!par.has(b))return;const ra=find(a),rb=find(b);if(ra!==rb)par.set(ra,rb);});
 });
 const groups=new Map();
 stagesL.forEach(t=>{const r=find(t.id);if(!groups.has(r))groups.set(r,[]);groups.get(r).push(t);});
 const secs=[...groups.values()].sort((a,b)=>byStart(a[0],b[0])).map(g=>{
  const stg=g[0],ids=g.map(x=>x.id);
  let c=null;
  ids.some(i=>{c=cmap.get(i)||null;return !!c;});
  const kids=all.filter(t=>t.parentId===stg.id).sort(byStart);
  const base=c?num(c.sum):0;
  const src=g.length>1?g:(kids.length?kids:[stg]);
  const rows=src.map(t=>{
   const q=c?(c.q.get(t.id)||null):null;
   return {t:t,q:q,x:!!(q&&q.x),paid:!!(q&&q.paid),paidAt:q?q.paidAt:'',done:t.status==='Готово',role:'',amount:null};
  });
  const reg=rows.filter(r=>!r.x);
  reg.forEach((r,i)=>{r.role=reg.length===1?'full':(i===0?'adv':(i===reg.length-1?'fin':'mid'));});
  rows.filter(r=>r.x).forEach(r=>{r.role='x';});
  const planned=reg.filter(r=>r.role==='adv'||r.role==='mid').reduce((s,r)=>s+(r.q&&r.q.amount!==''?num(r.q.amount):0),0);
  rows.forEach(r=>{
   if(r.role==='fin')r.amount=base?r2(base-planned):null;
   else if(r.role==='full')r.amount=base?base:null;
   else r.amount=(r.q&&r.q.amount!==''&&r.q.amount!==undefined)?num(r.q.amount):null;
  });
  const extra=rows.filter(r=>r.x).reduce((s,r)=>s+(r.amount||0),0);
  const total=base+extra,paid=rows.filter(r=>r.paid).reduce((s,r)=>s+(r.amount||0),0);
  const start=g.reduce((m,t)=>String(t.start)<m?String(t.start):m,String(g[0].start)),end=g.reduce((m,t)=>String(t.end)>m?String(t.end):m,String(g[0].end));
  return {st:stg,ids:ids,multi:g.length>1,start:start,end:end,c:c,rows:rows,base:base,extra:extra,total:total,paid:paid,left:r2(total-paid)};
 });
 return {secs:secs,loose:loose,acc:acc,cfgT:cfgT,byType:byType};
}
function chipOf(r){
 const lab=SH[r.role]||'';
 if(r.amount===null||r.amount===undefined)return {cls:'none',text:(r.role==='fin'||r.role==='full')?lab+': укажите сумму договора':'+ выплата',title:'Нажмите, чтобы указать сумму выплаты'};
 const cls=r.paid?'paid':(r.done?'ready':'wait');
 const ttl=(LAB[r.role]||'')+': '+money(r.amount)+(r.paid?' · выплачено '+ruD(r.paidAt):(r.done?' · этап выполнен, к выплате':' · ждёт выполнения этапа'));
 return {cls:cls,text:lab+' '+money(r.amount)+(r.paid?' ✓':''),title:ttl};
}
function bandHtml(sec,ed,sums,fok){
 const c=sec.c,st=sec.st,sid=E(st.id),parts=[];
 if(c&&c.company)parts.push('Подрядчик: <b>'+E(c.company)+'</b>');
 if(c&&c.rep)parts.push('Представитель: '+E(c.rep));
 if(c&&c.phone)parts.push('<a href="tel:'+E(c.phone.split('').filter(ch=>'+0123456789'.indexOf(ch)>=0).join(''))+'">'+E(c.phone)+'</a>');
 if(c&&c.signed)parts.push('Заключён '+ruD(c.signed));
 parts.push('Сроки '+ruD(sec.start)+' – '+ruD(sec.end));
 const empty=!c||(!c.company&&!c.rep&&!c.phone&&!c.sum&&!c.signed);
 let a='';
 if(ed)a+=`<button type='button' data-fzs='hdr' data-sid='${sid}'>✎ Данные</button><button type='button' data-fzs='add' data-sid='${sid}'>+ Этап</button>`;
 if(fok&&(ed||c)){
  const nd=c&&c.H?(F.counts['supply:'+F.pid+'#'+c.H.id]||0):0,ns=c&&c.Fo?(F.counts['supply:'+F.pid+'#'+c.Fo.id]||0):0;
  a+=`<button type='button' data-fzs='fd' data-sid='${sid}'>📎 Договор${nd?' ('+nd+')':''}</button><button type='button' data-fzs='fs' data-sid='${sid}'>📎 Смета${ns?' ('+ns+')':''}</button>`;
 }
 let b=`<div class='fzg-m'>${empty?'Данные подрядчика не заполнены. '+(ed?'Нажмите «✎ Данные», чтобы дописать. ':''):''}${parts.join(' · ')}</div>`;
 if(sums&&c&&sec.total>0)b+=`<div class='fzg-s'><span>Договор <b>${money(sec.base)}</b></span>${sec.extra?`<span>Доп. работы <b>${money(sec.extra)}</b></span>`:''}<span>Выплачено <b>${money(sec.paid)}</b></span><span class='due'>Осталось выплатить <b>${money(Math.max(sec.left,0))}</b></span></div>`;
 return `<div class='fzg-h' data-fzs='tg' data-sid='${sid}'><span class='fzg-arr'>▾</span><b>${E(st.title)}</b>${sec.multi?`<small>связанных этапов: ${sec.ids.length}</small>`:''}<span class='fzg-a'>${a}</span></div><div class='fzg-b'>${b}</div>`;
}
function boxHtml(m,ed,sums){
 let ready=0,readyN=0,paid=0,left=0;
 m.secs.forEach(s=>{if(!s.c)return;paid+=s.paid;left+=Math.max(s.left,0);s.rows.forEach(r=>{if(!r.paid&&r.done&&r.amount){ready+=r.amount;readyN++;}});});
 let h=`<div class='fz'><div class='fz-top'><b>Строительно-монтажные работы</b><span class='sp'></span>`;
 if(ed)h+=`<button type='button' class='primary' data-fzs='new'>Строительно-монтажные работы</button>`;
 if(sums)h+=`<button type='button' data-fzs='fin'>${finOn()?'Отключить финансы':'Показать финансы'}</button>`;
 if(isAdm())h+=`<button type='button' data-fzs='acc'>Доступ к суммам</button>`;
 if(m.secs.length)h+=`<button type='button' data-fzs='pdf'>Сохранить в PDF</button>`;
 h+='</div>';
 if(sums&&m.secs.some(s=>s.c))h+=`<div class='fz-sum'><span>К выплате сейчас <b>${money(ready)}</b> (${readyN})</span><span>Выплачено <b>${money(paid)}</b></span><span>Осталось выплатить <b>${money(left)}</b></span></div>`;
 if(ed&&m.loose.length)h+=`<div class='fz-loose'>Договоры без привязки к этапу: ${m.loose.map(c=>`<button type='button' data-fzs='link' data-cid='${E(c.id)}'>${E(String(c.t.title).slice(CT.length))} — привязать</button>`).join('')}</div>`;
 return h+'</div>';
}
function paintBox(){
 const c=document.getElementById('content');
 let box=document.getElementById('finbox');
 if(!onBuild()||F.pid!==pidNow()){if(box)box.remove();return;}
 const m=CUR,ed=canWrite(),sums=sumsOk(m);
 if(!ed&&!m.secs.length){if(box)box.remove();return;}
 const h=boxHtml(m,ed,sums);
 if(!box){const tabs=c.querySelector('.sectabs');if(!tabs)return;box=document.createElement('div');box.id='finbox';tabs.after(box);}
 if(box.__h!==h){box.innerHTML=h;box.__h=h;}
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
 if(!onBuild()){const b=document.getElementById('finbox');if(b)b.remove();return;}
 if(F.pid!==pidNow()){fload(false);return;}
 CUR=model();
 paintBox();
 const cont=document.getElementById('content'),g=cont&&cont.querySelector('.gantt');
 if(!g)return;
 const m=CUR,ed=canWrite(),sums=sumsOk(m),fok=sums;
 const sc=g.closest('.gantt-scroll'),w=(sc?Math.max(320,sc.clientWidth-4):600)+'px';
 const live=new Set();
 m.secs.forEach(sec=>{
  const bar=g.querySelector('.bar[data-id="'+sec.st.id+'"]'),row=bar&&bar.closest('.grow');
  if(!row)return;
  live.add(sec.st.id);
  let b=g.querySelector('.fzg[data-sid="'+sec.st.id+'"]');
  if(!b){b=document.createElement('div');b.dataset.sid=sec.st.id;row.before(b);}
  else if(b.nextElementSibling!==row)row.before(b);
  const cls='fzg '+(vOf(sec.st.id)==='c'?'c':'i'),h=bandHtml(sec,ed,sums,fok);
  if(b.className!==cls)b.className=cls;
  if(b.__h!==h){b.innerHTML=h;b.__h=h;}
  if(b.style.width!==w)b.style.width=w;
  const hide=row.offsetParent===null?'none':'';
  if(b.style.display!==hide)b.style.display=hide;
  sec.rows.forEach(r=>{
   const rb=g.querySelector('.bar[data-id="'+r.t.id+'"]'),rr=rb&&rb.closest('.grow'),lb=rr&&rr.querySelector('.glabel');
   if(!lb)return;
   let el=lb.querySelector('.fzq');
   if(!sums){if(el)el.remove();return;}
   const ch=chipOf(r),key=ch.cls+'|'+ch.text+'|'+ch.title;
   if(!el){
    el=document.createElement('span');
    el.dataset.fzq=r.t.id;
    const fold=lb.querySelector('.fold');
    lb.insertBefore(el,fold?fold.nextSibling:lb.firstChild);
   }
   if(el.__k!==key){el.className='fzq '+ch.cls;el.textContent=ch.text;el.title=ch.title;el.__k=key;}
  });
 });
 g.querySelectorAll('.fzg').forEach(b=>{if(!live.has(b.dataset.sid))b.remove();});
 redraw(g);
}
async function ensureContract(stg,data){
 let sec=model().secs.find(s=>s.ids.indexOf(stg.id)>=0),c=sec&&sec.c;
 const d=data||{company:'',rep:'',phone:'',sum:'',signed:''};
 const hn=JSON.stringify({n:d.rep,p:d.phone,g:stg.id});
 if(!c){
  const before=new Set(F.types.map(x=>x.id)),title=CT+String(stg.title).slice(0,150);
  await sdo('typeAdd',{title:title,partner:d.company});
  await fload(true);
  const t=F.types.find(x=>!before.has(x.id)&&x.title===title);
  if(!t)throw Error('Раздел не создался, попробуйте ещё раз');
  const s=await ensureStage(t);
  await ordAdd(s.id,'@H',hn,{amount:d.sum,payDate:d.signed});
 }else if(data){
  await sdo('typeEdit',{id:c.id,title:c.t.title,partner:d.company});
  const hn2=JSON.stringify({n:d.rep,p:d.phone,g:c.task||stg.id});
  if(c.H)await ordEdit(c.H,{note:hn2,amount:d.sum,payDate:d.signed});
  else{const s=await ensureStage(c.t);await ordAdd(s.id,'@H',hn2,{amount:d.sum,payDate:d.signed});}
 }
 await fload(true);
 sec=model().secs.find(s=>s.ids.indexOf(stg.id)>=0);
 return sec&&sec.c;
}
async function newTask(parent,title,start,end,deps){
 const pl={projectId:F.pid,parentId:parent||'',section:'build',title:title,start:start,end:end,assigneeId:'',deps:deps||[],lag:0,kind:parent?'task':'stage',calendarEnabled:false};
 const id=await call('taskCreate',pl);
 if(!parent)await call('sectionSet',{id:id,section:'build'});
 return id;
}
function pendTxt(id,list){
 const e=document.getElementById(id);
 if(e)e.textContent=list.length?'Будут загружены ('+list.length+'): '+list.map(f=>f.name).join(', '):'';
}
function addPend(arr2,l){
 l.forEach(f=>{if(!arr2.some(x=>x.name===f.name&&x.size===f.size))arr2.push(f);});
 return arr2;
}
function fileFields(){
 PD=[];PS=[];
 return `<label>Договор: файлы с устройства (можно выбирать несколько раз, всё добавится)<input id='fz_fd' type='file' multiple></label><p class='notice' id='fz_fdl'></p><label>Смета: файлы с устройства (можно несколько)<input id='fz_fs' type='file' multiple></label><p class='notice' id='fz_fsl'></p><p class='notice' id='fz_fst'>Файлы загрузятся после сохранения. Лишнее позже можно посмотреть и удалить кнопками «Договор» и «Смета» у раздела.</p>`;
}
async function uploadPending(c){
 const say=t=>{const e=document.getElementById('fz_fst');if(e)e.textContent=t;};
 const send=async(key,list,tag)=>{
  for(let i=0;i<list.length;i++){
   const f=list[i],t=tag+', файл '+(i+1)+' из '+list.length+': '+f.name;
   say(t+' — 0%');
   await D.upload(key,f,p=>say(t+' — '+p+'%'));
  }
 };
 const pd=PD.slice(),ps=PS.slice();
 PD=[];PS=[];
 if(pd.length&&c.H)await send('supply:'+F.pid+'#'+c.H.id,pd,'Договор');
 if(ps.length){
  let Fo=c.Fo;
  if(!Fo){
   const s=await ensureStage(c.t);
   await ordAdd(s.id,'@F','{}');
   await fload(true);
   const cc=model().secs.map(x=>x.c).filter(Boolean).find(x=>x.id===c.id);
   Fo=cc&&cc.Fo;
  }
  if(!Fo)throw Error('не удалось создать раздел для сметы');
  await send('supply:'+F.pid+'#'+Fo.id,ps,'Смета');
 }
 say('');
 await fload(true);
}
function hdrFields(c){
 return `<label>Подрядчик (компания)<input id='fz_co' maxlength='150' value='${E(c?c.company:'')}'></label><div class='formgrid'><label>Представитель по договору<input id='fz_rep' maxlength='80' value='${E(c?c.rep:'')}' autocomplete='off'></label><label>Телефон представителя<input id='fz_ph' type='tel' inputmode='tel' maxlength='40' value='${E(c?c.phone:'')}' autocomplete='off'></label></div><div class='formgrid'><label>Сумма договора, ₽<input id='fz_sum' inputmode='decimal' value='${E(c?c.sum:'')}'></label><label>Дата заключения<input id='fz_d1' type='date' value='${E(c?c.signed:'')}'></label></div>`;
}
const readHdr=()=>({company:$('fz_co').value.trim(),rep:$('fz_rep').value.trim().slice(0,80),phone:$('fz_ph').value.trim().slice(0,40),sum:norm($('fz_sum').value),signed:$('fz_d1').value});
function secOptions(stg){
 let h=`<option value=''>— выберите раздел —</option>`;
 TPLG.forEach(g=>{
  if(g[1]===null){
   if(stg.length)h+=`<optgroup label='${E(g[0])}'>`+stg.map(t=>`<option value='t:${E(t.id)}'>${E(t.title)}</option>`).join('')+`</optgroup>`;
   return;
  }
  h+=`<optgroup label='${E(g[0])}'>`+g[1].map(n=>`<option value='n:${E(n)}'>${E(n)}</option>`).join('')+`</optgroup>`;
 });
 return h+`<option value='n:'>Свой раздел…</option>`;
}
function secForm(){
 const stg=buildStages();
 showForm(`<h2>Строительно-монтажные работы</h2><label>Поиск по разделам<input id='fz_q' type='search' autocomplete='off' placeholder='Начните вводить: лестница, электрика, окна…'></label><label>Раздел из списка<select id='fz_sec'>${secOptions(stg)}</select></label><label>Название раздела (этап в Ганте)<input id='fz_name' maxlength='150' required></label><div class='formgrid'><label>Начало работ<input id='fz_s1' type='date' value='${today()}'></label><label>Окончание работ<input id='fz_s2' type='date' value='${today()}'></label></div><p class='notice' id='fz_note'>Если выбран существующий этап Ганта, сроки берутся из Ганта и правятся там. Этапы, связанные между собой зависимостями, относятся к одному разделу.</p>${hdrFields(null)}${fileFields()}`,async()=>{
  const name=$('fz_name').value.trim();
  if(!name)throw Error('Укажите название раздела');
  const v=$('fz_sec').value;
  let stg2=v.indexOf('t:')===0?taskById(v.slice(2)):null;
  if(!stg2){
   const s1=$('fz_s1').value,s2=$('fz_s2').value;
   if(!s1||!s2||s2<s1)throw Error('Проверьте сроки работ');
   const id=await newTask('',name,s1,s2,[]);
   await reload();
   stg2=taskById(id);
   if(!stg2)throw Error('Этап не создался, обновите страницу');
  }
  const c=await ensureContract(stg2,readHdr());
  if(c&&(PD.length||PS.length)){try{await uploadPending(c);}catch(err){toast('Раздел сохранён, но файл не загрузился: '+(err.message||String(err)));}}
  $('dialog').close();
  await fload(true);
 });
 const sel=$('fz_sec'),q=$('fz_q'),master=document.createElement('select');
 master.innerHTML=sel.innerHTML;
 const build=()=>{
  const tk=nz(q.value).trim().split(' ').filter(Boolean);
  let n=0,parts='';
  [].forEach.call(master.children,g=>{
   if(g.tagName!=='OPTGROUP')return;
   const m=[].filter.call(g.children,o=>!tk.length||tk.every(t=>nz(o.textContent+' '+g.label).indexOf(t)>=0));
   if(m.length){n+=m.length;parts+='<optgroup label="'+E(g.label)+'">'+m.map(o=>'<option value="'+E(o.value)+'">'+E(o.textContent)+'</option>').join('')+'</optgroup>';}
  });
  sel.innerHTML='<option value="">'+(tk.length?('— найдено: '+n+' —'):'— выберите раздел —')+'</option>'+parts+'<option value="n:">Свой раздел…</option>';
  sel.size=tk.length?Math.min(10,n+4):1;
 };
 const pick=()=>{
  const v=sel.value;
  sel.size=1;
  if(!v)return;
  const dis=v.indexOf('t:')===0;
  if(dis){const t=taskById(v.slice(2));if(t){$('fz_name').value=clean(t.title);$('fz_s1').value=t.start;$('fz_s2').value=t.end;}}
  else{$('fz_name').value=v.slice(2);if(!v.slice(2))$('fz_name').focus();}
  $('fz_s1').disabled=dis;$('fz_s2').disabled=dis;
 };
 q.addEventListener('input',build);
 q.addEventListener('keydown',e=>{
  if(e.key!=='Enter')return;
  e.preventDefault();
  const o=[].find.call(sel.options,x=>x.value&&x.value!=='n:');
  if(o){sel.value=o.value;pick();}
 });
 sel.addEventListener('change',pick);
}
function hdrForm(sec){
 showForm(`<h2>Данные подрядчика</h2><p class='notice'>${E(sec.st.title)} · сроки ${ruD(sec.start)} – ${ruD(sec.end)} (правятся в Ганте)</p>${hdrFields(sec.c)}${fileFields()}`,async()=>{
  const c=await ensureContract(sec.st,readHdr());
  if(c&&(PD.length||PS.length)){try{await uploadPending(c);}catch(err){toast('Данные сохранены, но файл не загрузился: '+(err.message||String(err)));}}
  $('dialog').close();
  await fload(true);
 });
}
function addForm(sec){
 const last=sec.multi?sec.ids.map(taskById).filter(Boolean).sort((a,b)=>String(a.end).localeCompare(String(b.end))).pop():null;
 const d1=last?nextDay(last.end):sec.st.start,d2=last?nextDay(last.end):sec.st.end;
 showForm(`<h2>Новый этап раздела</h2><p class='notice'>${E(sec.st.title)}</p><label>Название этапа<input id='fz_an' maxlength='200' required></label><div class='formgrid'><label>Начало<input id='fz_a1' type='date' value='${E(d1)}'></label><label>Окончание<input id='fz_a2' type='date' value='${E(d2)}'></label></div><label>Планируемая выплата за этап, ₽ (необязательно)<input id='fz_aa' inputmode='decimal'></label><label class='check'><input type='checkbox' id='fz_ax'><span>Дополнительная работа (сумма добавляется к договору)</span></label><p class='notice'>${sec.multi?'Новый этап появится в Ганте после последнего этапа раздела и будет связан с ним зависимостью.':'Этап появится в Ганте внутри раздела.'} Первый этап раздела считается авансом, средние — промежуточными платежами, последний — расчётом (остаток считается сам).</p>`,async()=>{
  const name=$('fz_an').value.trim(),a1=$('fz_a1').value,a2=$('fz_a2').value;
  if(!name)throw Error('Укажите название этапа');
  if(!a1||!a2||a2<a1)throw Error('Проверьте сроки');
  const amt=norm($('fz_aa').value),x=$('fz_ax').checked;
  const id=sec.multi?await newTask('',name,a1,a2,last?[last.id]:[]):await newTask(sec.st.id,name,a1,a2,[]);
  await reload();
  if(amt||x){
   const c=await ensureContract(sec.st);
   const s=await ensureStage(c.t);
   await ordAdd(s.id,'@Q',JSON.stringify({t:id,x:x?1:0,pd:0,pa:''}),{amount:amt});
  }
  $('dialog').close();
  await fload(true);
 });
}
function payForm(sec,r){
 const auto=r.role==='fin'||r.role==='full';
 showForm(`<h2>${E(LAB[r.role]||'Выплата')}</h2><p class='notice'>${E(sec.st.title)} · ${E(r.t.title)}</p><p class='notice'>Этап ${r.done?'выполнен':'ещё не выполнен'} · сроки ${ruD(r.t.start)} – ${ruD(r.t.end)}</p><label>Планируемая выплата, ₽<input id='fz_pa' inputmode='decimal' value='${E(r.amount===null?'':r.amount)}' ${auto?'disabled':''}></label>${auto?`<p class='notice'>${r.role==='fin'?'Расчёт считается сам: сумма договора минус остальные выплаты. Измените сумму договора или другие выплаты, чтобы пересчитать.':'Единственная выплата равна сумме договора.'}</p>`:`<label class='check'><input type='checkbox' id='fz_px' ${r.x?'checked':''}><span>Дополнительная работа (сумма добавляется к договору)</span></label>`}<label class='check'><input type='checkbox' id='fz_pp' ${r.paid?'checked':''}><span>Выплата подтверждена (этап сделан, деньги переданы)</span></label><label>Дата выплаты<input id='fz_pd' type='date' value='${E(r.paidAt||today())}'></label>`,async()=>{
  const paid=$('fz_pp').checked,pdt=$('fz_pd').value;
  if(paid&&!pdt)throw Error('Укажите дату выплаты');
  if(paid&&!r.paid&&!r.done&&!confirm('Этап ещё не отмечен выполненным. Подтвердить выплату?'))return;
  const amt=auto?'':norm($('fz_pa').value),x=auto?false:$('fz_px').checked;
  const c=await ensureContract(sec.st);
  const note=JSON.stringify({t:r.t.id,x:x?1:0,pd:paid?1:0,pa:paid?pdt:''});
  if(r.q)await ordEdit(r.q.o,{note:note,amount:amt});
  else{const s=await ensureStage(c.t);await ordAdd(s.id,'@Q',note,{amount:amt});}
  $('dialog').close();
  await fload(true);
 });
}
function linkForm(c){
 showForm(`<h2>Привязать к этапу Ганта</h2><p class='notice'>${E(String(c.t.title).slice(CT.length))}</p><label>Этап<select id='fz_lk'>${buildStages().map(t=>`<option value='${E(t.id)}'>${E(t.title)}</option>`).join('')}</select></label>`,async()=>{
  const id=$('fz_lk').value;
  if(!id)throw Error('Выберите этап');
  const h=c.H?jn(c.H):{};
  const note=JSON.stringify({n:h.n||'',p:h.p||'',g:id});
  if(c.H)await ordEdit(c.H,{note:note});
  else{const s=await ensureStage(c.t);await ordAdd(s.id,'@H',note);}
  $('dialog').close();
  await fload(true);
 });
}
function accessForm(){
 const m=CUR,fm=(state.users||[]).filter(u=>(u.roleReal||u.role)==='foreman'&&u.approved==='true'&&!u.excluded);
 showForm(`<h2>Доступ к суммам</h2><p class='notice'>Админ и руководитель видят суммы всегда, наблюдатель видит суммы и может сохранять PDF, сотрудник суммы не видит. Прорабу суммы показываются только если включено ниже (настройка для этого объекта).</p>`+(fm.length?fm.map(u=>`<label class='check'><input type='checkbox' name='fz_acc' value='${E(u.id)}' ${m.acc.indexOf(u.id)>=0?'checked':''}><span>${E(u.name)} <small>прораб</small></span></label>`).join(''):`<p class='notice'>В команде нет прорабов.</p>`),async()=>{
  const ids=[...document.querySelectorAll('#editform input[name="fz_acc"]:checked')].map(i=>i.value);
  let t=m.cfgT;
  if(!t){
   const before=new Set(F.types.map(x=>x.id));
   await sdo('typeAdd',{title:CFG,partner:''});
   await fload(true);
   t=F.types.find(x=>!before.has(x.id)&&x.title===CFG);
   if(!t)throw Error('Не удалось сохранить настройку');
  }
  const s=await ensureStage(t),o=(model().byType.get(t.id)||[]).find(x=>x.title==='@C'),note=JSON.stringify({f:ids});
  if(o)await ordEdit(o,{note:note});else await ordAdd(s.id,'@C',note);
  $('dialog').close();
  await fload(true);
 });
}
function pdfBody(o){
 const m=CUR,sums=sumsOk(m)&&o.fin,cols=sums?9:5;
 const inP=(a,b)=>(!o.from||!o.to)||((b||'9999')>=o.from&&(a||'0000')<=o.to);
 let n=0,rows='',gt=0,gp=0;
 m.secs.filter(s=>o.ids.indexOf(s.st.id)>=0).forEach(s=>{
  const rs=s.rows.filter(r=>inP(r.t.start,r.t.end));
  if(!rs.length)return;
  const c=s.c,meta=[c&&c.company&&('Подрядчик: '+E(c.company)),c&&c.rep&&('Представитель: '+E(c.rep)),c&&c.phone&&E(c.phone),c&&c.signed&&('заключён '+ruD(c.signed)),'сроки '+ruD(s.start)+' – '+ruD(s.end),sums&&c&&('договор '+money(s.total))].filter(Boolean).join(' · ');
  rows+=`<tr class='g'><td colspan='${cols}'>${E(s.st.title)}<small>${meta}</small></td></tr>`;
  let cum=0;
  s.rows.forEach(r=>{
   cum+=(r.amount||0);
   if(rs.indexOf(r)<0)return;
   n++;
   rows+=`<tr><td>${n}</td><td>${E(r.t.title)}${r.x?' (доп. работа)':''}</td><td class='r'>${ruD(r.t.start)}</td><td class='r'>${ruD(r.t.end)}</td><td>${r.done?'Выполнен':'В работе'}</td>`+(sums?`<td>${E(LAB[r.role]||'')}</td><td class='r'>${r.amount===null?'—':money(r.amount)}</td><td>${r.paid?'Выплачено '+ruD(r.paidAt):(r.done&&r.amount?'К выплате':'Ожидает')}</td><td class='r'>${s.c?money(r2(s.total-cum)):'—'}</td>`:'')+'</tr>';
  });
  if(sums&&c){gt+=s.total;gp+=s.paid;rows+=`<tr class='sb'><td></td><td colspan='${cols-1}'>Итого по разделу: ${money(s.total)} · выплачено ${money(s.paid)} · осталось выплатить ${money(Math.max(s.left,0))}</td></tr>`;}
 });
 if(!rows)return `<p>В выбранном периоде ничего нет.</p>`;
 const head=`<tr><th>№</th><th>Этап</th><th class='r'>Начало</th><th class='r'>Окончание</th><th>Статус этапа</th>${sums?`<th>Тип выплаты</th><th class='r'>Сумма</th><th>Выплата</th><th class='r'>Остаток после выплаты</th>`:''}</tr>`;
 return `<h1>${E(F.name)}</h1><div class='sub'>Строительно-монтажные работы${o.from?' · период '+ruD(o.from)+' – '+ruD(o.to):''} • ${ruD(today())}</div><table><thead>${head}</thead><tbody>${rows}</tbody>${sums?`<tfoot><tr><td colspan='${cols}'>Итого по выбранным разделам: ${money(gt)} · выплачено ${money(gp)} · осталось выплатить ${money(Math.max(gt-gp,0))}</td></tr></tfoot>`:''}</table>`;
}
function pdfForm(){
 const m=CUR,sums=sumsOk(m);
 const rd=()=>({fin:!!($('fp_fin')&&$('fp_fin').checked),ids:[...document.querySelectorAll('#editform input[name="fp_s"]:checked')].map(i=>i.value),from:$('fp_mode').value==='range'?$('fp_from').value:'',to:$('fp_mode').value==='range'?$('fp_to').value:''});
 showForm(`<h2>Сохранить в PDF</h2><p class='notice'>Ниже предпросмотр: любой текст в таблице можно поправить прямо здесь. При смене настроек предпросмотр строится заново.</p>${sums?`<label class='check'><input type='checkbox' id='fp_fin' checked><span>Этапы с финансами: тип выплаты, сумма, выплачено, остаток</span></label>`:''}<label>Сроки таблицы<select id='fp_mode'><option value='all'>Весь период</option><option value='range'>Выбрать даты</option></select></label><div class='formgrid'><label>С<input type='date' id='fp_from' disabled></label><label>По<input type='date' id='fp_to' disabled></label></div><h3>Разделы</h3>${m.secs.map(s=>`<label class='check'><input type='checkbox' name='fp_s' value='${E(s.st.id)}' checked><span>${E(s.st.title)}</span></label>`).join('')}<h3>Предпросмотр</h3><div id='fp_prev' class='fp-prev' contenteditable='true'></div>`,async()=>{
  const el=$('fp_prev');
  if(!el||!el.textContent.trim())throw Error('Нечего сохранять');
  const w=window.open('','_blank');
  if(!w)throw Error('Разрешите всплывающие окна для этого сайта');
  w.document.write('<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Строительно-монтажные работы — '+E(F.name)+'</title><style>'+PDFCSS+'</style></head><body>'+el.innerHTML+'</body></html>');
  w.document.close();
  setTimeout(()=>{try{w.focus();w.print();}catch(e){}},400);
  $('dialog').close();
 });
 const rebuild=()=>{
  const md=$('fp_mode').value==='range';
  $('fp_from').disabled=!md;$('fp_to').disabled=!md;
  const o=rd();
  $('fp_prev').innerHTML=o.ids.length?pdfBody(o):'<p>Выберите хотя бы один раздел.</p>';
 };
 [...document.querySelectorAll('#editform input,#editform select')].forEach(e=>{if(e.id!=='fp_prev')e.addEventListener('change',rebuild);});
 rebuild();
}
function fkey(c,k){const o=k==='d'?c.H:c.Fo;return o?('supply:'+F.pid+'#'+o.id):'';}
const msg=t=>{const e=document.getElementById('fzf_state');if(e)e.textContent=t;};
function go(u){const a=document.createElement('a');a.href=u;a.rel='noopener noreferrer';document.body.appendChild(a);a.click();a.remove();}
function rowHtml(f){
 const meta=E(f.by||'')+' • '+fmtAt(f.at)+(f.kind==='file'?' • '+fmtSize(f.size):' • ссылка');
 let b='';
 if(f.kind==='link'){if(String(f.url).indexOf('https://')===0)b+=`<a class='btnlike' href='${E(f.url)}' target='_blank' rel='noopener noreferrer'>Открыть</a>`;}
 else{
  if(shared&&D.okId&&D.okId(f.driveId))b+=`<button type='button' data-fza='view' data-fid='${E(f.id)}'>Просмотр</button>`;
  b+=`<button type='button' data-fza='dl' data-fid='${E(f.id)}'>Скачать</button>`;
 }
 if(f.canDelete)b+=`<button type='button' class='danger' data-fza='del' data-fid='${E(f.id)}'>Удалить</button>`;
 return `<div class='fzf-row'><div class='fn'><b>${E(f.name)}</b><br><small>${meta}</small></div>${b}</div>`;
}
async function refreshFiles(){
 const box=document.getElementById('fzf_list');
 if(!box)return;
 try{
  const d=await D.fcall('fileList',{taskId:fzT},40000);
  const b2=document.getElementById('fzf_list');
  if(!b2)return;
  files=d.files||[];shared=!!d.shared;
  b2.innerHTML=files.length?files.map(rowHtml).join(''):`<p class='notice'>Пока ничего нет.</p>`;
  const add=document.getElementById('fzf_add');
  if(add&&!add.dataset.ready){
   add.dataset.ready='1';
   add.innerHTML=d.canAdd?`<label>Добавить файлы (можно сразу несколько, потом ещё)<input id='fzf_file' type='file' multiple></label>`:`<p class='notice'>Файлы добавляет руководитель.</p>`;
  }
  F.counts[fzT]=files.length;
  apply();
 }catch(e){box.innerHTML=`<p class='error'>${E(e.message||String(e))}</p>`;}
}
async function openFiles(sid,k){
 let sec=CUR.secs.find(s=>s.st.id===sid);
 if(!sec)return;
 try{
  let c=sec.c;
  if(!c){if(!canWrite()){toast('Файлов нет');return;}c=await ensureContract(sec.st);}
  if(k==='s'&&!c.Fo){
   if(!canWrite()){toast('Файлов нет');return;}
   const s=await ensureStage(c.t);
   await ordAdd(s.id,'@F','{}');
   await fload(true);
   sec=CUR.secs.find(s2=>s2.st.id===sid);c=sec.c;
  }
  const key=fkey(c,k);
  if(!key){toast('Не удалось открыть файлы, обновите страницу');return;}
  fzT=key;files=[];busy=false;
  showForm(`<h2>${k==='d'?'Договор':'Смета'}: файлы</h2><p class='notice'>${E(sec.st.title)}</p><div id='fzf_list'><p class='notice'>Загрузка…</p></div><div id='fzf_view' class='hidden'></div><p class='notice' id='fzf_state'></p><div id='fzf_add'></div>`,async()=>{});
  const ft=document.getElementById('editform').querySelector('.footer');
  if(ft)ft.innerHTML=`<button type='button' data-action='close'>Закрыть</button>`;
  refreshFiles();
 }catch(e){toast(e.message||String(e));}
}
function closeView(){const v=document.getElementById('fzf_view');if(v){v.innerHTML='';v.classList.add('hidden');}}
function viewFile(f){
 const box=document.getElementById('fzf_view');
 if(!box||!D.thumb||!D.view)return;
 box.classList.remove('hidden');
 const body=(f.mime||'').indexOf('image/')===0?`<img alt='' src='${E(D.thumb(f.driveId,2000))}'>`:`<iframe src='${E(D.view(f.driveId))}' allow='autoplay; fullscreen' title='${E(f.name)}'></iframe>`;
 box.innerHTML=`<div class='toolbar'><b>${E(f.name)}</b><button type='button' data-fza='close'>Закрыть просмотр</button></div>${body}`;
 box.scrollIntoView({block:'nearest'});
}
async function download(f){
 if(shared&&D.okId&&D.okId(f.driveId)&&D.dl&&D.openUrl){D.openUrl(D.dl(f.driveId));return;}
 if(f.yd){const r=await D.fcall('fileUrl',{taskId:fzT,id:f.id},60000);go(r.href);return;}
 msg('Скачивание — 0%');
 const blob=await D.fetchAll(fzT,f.id,f.size,p=>msg('Скачивание «'+f.name+'» — '+p+'%'));
 msg('');
 D.saveBlob(blob,f.name);
}
document.addEventListener('click',async e=>{
 const t=e.target;
 if(!t||!t.closest)return;
 const fa=t.closest('[data-fza]');
 if(fa){
  const act=fa.dataset.fza;
  if(act==='close'){closeView();return;}
  const f=files.find(x=>x.id===fa.dataset.fid);
  if(!f||busy)return;
  if(act==='view'){viewFile(f);return;}
  busy=true;
  try{
   if(act==='dl')await download(f);
   else if(act==='del'){
    if(!confirm('Удалить файл «'+f.name+'»?'))return;
    await D.fcall('fileDelete',{taskId:fzT,id:f.id},60000);
    closeView();
    await refreshFiles();
   }
  }catch(err){msg('');toast(err.message||String(err));}
  finally{busy=false;}
  return;
 }
 const q=t.closest('[data-fzq]');
 if(q){
  const tid=q.dataset.fzq,sec=CUR.secs.find(s=>s.rows.some(r=>r.t.id===tid));
  if(sec&&canWrite()){const r=sec.rows.find(x=>x.t.id===tid);if(r)payForm(sec,r);}
  return;
 }
 const b=t.closest('[data-fzs]');
 if(!b)return;
 const a=b.dataset.fzs,sec=CUR.secs.find(s=>s.st.id===b.dataset.sid);
 if(a==='tg'){
  if(t.closest('.fzg-a'))return;
  if(!sec)return;
  V[sec.st.id]=vOf(sec.st.id)==='c'?'i':'c';
  LS('dwFzV',JSON.stringify(V));
  apply();
  return;
 }
 if(a==='new')secForm();
 else if(a==='fin'){LS('dwFzFin',finOn()?'off':'on');syncFin();apply();}
 else if(a==='acc')accessForm();
 else if(a==='pdf')pdfForm();
 else if(a==='hdr'&&sec)hdrForm(sec);
 else if(a==='add'&&sec)addForm(sec);
 else if(a==='fd'&&sec)openFiles(sec.st.id,'d');
 else if(a==='fs'&&sec)openFiles(sec.st.id,'s');
 else if(a==='link'){const c=CUR.loose.find(x=>x.id===b.dataset.cid);if(c)linkForm(c);}
});
document.addEventListener('change',async e=>{
 const el=e.target;
 if(!el)return;
 if(el.id==='fz_fd'){addPend(PD,Array.from(el.files||[]));el.value='';pendTxt('fz_fdl',PD);return;}
 if(el.id==='fz_fs'){addPend(PS,Array.from(el.files||[]));el.value='';pendTxt('fz_fsl',PS);return;}
 if(el.id!=='fzf_file')return;
 const list=Array.from(el.files||[]);
 el.value='';
 if(!list.length||busy)return;
 busy=true;
 try{
  for(let i=0;i<list.length;i++){
   const f=list[i],tag='Файл '+(i+1)+' из '+list.length+': '+f.name;
   msg(tag+' — 0%');
   await D.upload(fzT,f,p=>msg(tag+' — '+p+'%'));
   await refreshFiles();
  }
  msg('Готово');
 }catch(err){msg('');toast(err.message||String(err));await refreshFiles();}
 finally{busy=false;}
});
const dlg=document.getElementById('dialog');
if(dlg)dlg.addEventListener('close',()=>{fzT='';busy=false;PD=[];PS=[];closeView();});
addEventListener('resize',()=>{try{apply();}catch(x){}});
let raf=0;
new MutationObserver(()=>{
 if(raf)return;
 raf=requestAnimationFrame(()=>{raf=0;try{apply();}catch(e){}});
}).observe(document.body,{childList:true,subtree:true});
const oR=render;
render=function(){
 const r=oR.apply(this,arguments);
 try{if(onBuild())fload(false);apply();}catch(e){}
 return r;
};
})();
