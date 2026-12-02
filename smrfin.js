'use strict';
/* Подрядчики и платежи во вкладке «Стройка»: договоры (шапка), этапы, до двух платежей на этап, доп. работы, блок «К оплате», PDF.
   Данные хранятся в таблицах комплектации под служебными именами (@дог:, @H, @E, @P, @C). Серверную часть менять не нужно. */
(function(){
if(typeof document==='undefined'||typeof render==='undefined'||typeof showForm==='undefined'||typeof state==='undefined')return;
const CT='@дог:',CFG='@дог-доступ',E=esc;
const EXTRA=['Монтаж лестницы','Электромонтажные работы','Сантехника и водоснабжение','Отопление и котельная','Вентиляция и кондиционирование','Окна и двери','Фасадные работы','Кровельные работы','Бетонные и земляные работы','Кладочные работы','Плиточные работы','Штукатурные и малярные работы','Полы и паркет','Потолки и ГКЛ','Столярные изделия и мебель','Металлоконструкции и ограждения','Благоустройство и ландшафт','Бассейн и СПА','Умный дом и слаботочные системы','Авторский надзор'];
const TPLG=[
['СМР Квартира (интерьер)',['Подготовительный период','Устройство перекрытия','Возведение и черновая отделка стен','Устройство полов','Потолки и откосы','Предчистовая и чистовая отделка','Завершение стройки']],
['СМР Здание',['Нулевой цикл и фундамент','Возведение коробки','Межэтажные перекрытия','Кровля','Тепловой контур и фасад']],
['СМР Здание из сруба',['Нулевой цикл и фундамент','Подготовка комплекта и сборка сруба','Кровля','Усадка сруба','Тепловой контур и наружная защита','Инженерные системы','Полы, потолки и внутренняя отделка','Завершение стройки']],
['Разделы подрядчиков',EXTRA]
];
const st=document.createElement('style');
st.textContent=`.fz{margin:0 0 14px;border:1px solid var(--line);border-radius:14px;background:var(--panel);padding:12px}
.fz-top{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.fz-top b{font-size:16px}.fz-top .sp{flex:1}
.fz-due{margin:10px 0 0;padding:10px 12px;border-radius:12px;background:var(--soft)}
.fz-chips{display:flex;flex-wrap:wrap;gap:6px 16px;margin:6px 0;font-size:13px;color:var(--muted)}.fz-chips b{color:var(--ink);font-size:15px}
.fz-chips .over b{color:#c4453d}.fz-chips .today b{color:#b57f1d}
.fz-r{display:grid;grid-template-columns:minmax(140px,1.2fr) minmax(0,3fr) auto auto;gap:4px 12px;align-items:center;padding:6px 0;border-top:1px solid var(--line);font-size:13px}
.fz-r.over .fz-d{color:#c4453d;font-weight:600}.fz-r.today .fz-d{color:#b57f1d;font-weight:600}.fz-r.wait .fz-d,.fz-r.late .fz-d{color:var(--muted)}
.fz-r button{min-height:32px;padding:3px 10px}
.fz-c{margin-top:12px;border:1px solid var(--line);border-radius:12px;padding:12px;background:color-mix(in srgb,var(--panel-solid,#fff) 55%,transparent)}
.fz-ch{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:flex-start}.fz-ct{flex:1;min-width:200px}.fz-ct b{font-size:16px}
.fz-tag{font-size:11px;font-weight:600;border-radius:999px;padding:2px 8px;background:var(--soft);color:var(--muted)}.fz-tag.x{background:#f3e3c8;color:#6b4a10}
.fz-meta{width:100%;font-size:13px;color:var(--muted);line-height:1.5}.fz-meta a{color:inherit}
.fz-sums{width:100%;display:flex;flex-wrap:wrap;gap:4px 18px;font-size:13px;color:var(--muted);padding:8px 10px;border-radius:10px;background:var(--soft)}.fz-sums b{color:var(--ink);font-size:15px}.fz-sums .due b{color:#c4453d}
.fz-ca{display:flex;flex-wrap:wrap;gap:6px}.fz-ca button,.fz-a button{min-height:32px;padding:3px 10px}
.fz-e{margin-top:8px;border-top:1px solid var(--line);padding-top:8px}
.fz-eh{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px}.fz-eh label{flex:1;min-width:180px;margin:0}
.fz-d{font-size:13px;color:var(--muted)}.fz-s{font-weight:650;font-variant-numeric:tabular-nums;white-space:nowrap}
.fz-a{display:flex;gap:6px}
.fz-p{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;margin:4px 0 0 28px;font-size:13px}.fz-p label{flex:1;min-width:150px;margin:0}
.fz-p.over .fz-d{color:#c4453d;font-weight:600}.fz-p.today .fz-d{color:#b57f1d;font-weight:600}.fz-p.paid{opacity:.7}
.fz-pb{border:1px solid var(--line);border-radius:10px;padding:8px 10px;margin:8px 0}.fz-pb h4{margin:0 0 6px;font-size:13px}
@media(max-width:700px){.fz-r{grid-template-columns:1fr auto}.fz-r span:nth-child(2){grid-column:1/-1;order:3}}`;
document.head.appendChild(st);
const fc=(a,p,t)=>(window.DIO&&window.DIO.fcall)?window.DIO.fcall(a,p,t):call(a,p);
const F={pid:'',types:[],stages:[],orders:[],canEdit:false,name:'',at:0,busy:false,err:''};
const OPEN={};
let CUR={contracts:[],pays:[],acc:[],cfgT:null};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const meReal=()=>(state&&state.me)?(state.me.roleReal||state.me.role||''):'';
const num=v=>{const n=Number(String(v===null||v===undefined?'':v).replace(/\s/g,'').replace(',','.'));return isFinite(n)?n:0;};
const norm=v=>{const t=String(v||'').replace(/\s/g,'').replace(',','.');return t===''?'':(isFinite(Number(t))?t:'');};
const money=v=>{if(v===''||v===null||v===undefined)return '—';const n=Number(v);return isFinite(n)?n.toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽':'—';};
const ruD=d=>d?String(d).slice(8,10)+'.'+String(d).slice(5,7)+'.'+String(d).slice(0,4):'';
const r2=n=>Math.round(n*100)/100;
const clean=s=>String(s||'').replace(/^[0-9. )]+/,'').trim();
const rnd=()=>Math.random().toString(36).slice(2,12);
const isAdm=()=>meReal()==='admin';
const canWrite=()=>F.canEdit&&(meReal()==='admin'||meReal()==='manager');
function sumsOk(m){
 const r=meReal();
 if(r==='admin'||r==='manager'||r==='observer')return true;
 if(r==='foreman')return (m.acc||[]).indexOf(state.me.id)>=0;
 return false;
}
const alive=x=>x&&x.deleted!=='true'&&x.deleted!==true;
function jn(o){try{return JSON.parse(o.note||'{}')||{};}catch(e){return {};}}
function taskById(id){return id?(state.tasks||[]).find(t=>t.id===id):null;}
function buildTasks(){const sm=state.sections||{};return (state.tasks||[]).filter(t=>t.projectId===projectId&&sm[t.id]==='build');}
function buildStages(){return buildTasks().filter(t=>!t.parentId);}
function descIds(root){
 const all=buildTasks(),ids=new Set([root]);
 let ch=true;
 while(ch){ch=false;all.forEach(t=>{if(t.parentId&&ids.has(t.parentId)&&!ids.has(t.id)){ids.add(t.id);ch=true;}});}
 return ids;
}
function stageInfo(e){
 const t=taskById(e.task);
 return {start:t?t.start:e.start,end:t?t.end:e.end,done:!!e.ok||!!(t&&t.status==='Готово'),task:t||null};
}
function payInfo(p,e){
 const S=e.S,td=today();
 const due=p.rule==='date'?p.date:(p.rule==='start'?(S.start?plus(S.start,p.off):''):(S.end?plus(S.end,p.off):''));
 let st,eff=due;
 if(p.paid)st='paid';
 else if(p.rule==='end'&&!S.done){st=(due&&due<td)?'late':'wait';if(st==='late')eff=td;}
 else if(!due){st='soon';eff='9999-12-31';}
 else if(due<td)st='over';
 else if(due===td)st='today';
 else st='soon';
 return {due:due,st:st,eff:eff||'9999-12-31'};
}
function dueTxt(p){
 if(p.st==='paid')return 'Оплачено'+(p.paidAt?' '+ruD(p.paidAt):'');
 if(p.st==='wait')return 'После завершения этапа'+(p.due?' (план '+ruD(p.due)+')':'');
 if(p.st==='late')return 'Этап не завершён, оплата сдвинута на сегодня';
 if(!p.due)return 'Срок не задан';
 const n=Math.round((new Date(p.due+'T00:00:00')-new Date(today()+'T00:00:00'))/864e5);
 if(p.st==='over')return 'Просрочено на '+Math.abs(n)+' дн. ('+ruD(p.due)+')';
 if(p.st==='today')return 'Сегодня ('+ruD(p.due)+')';
 return 'Через '+n+' дн. ('+ruD(p.due)+')';
}
function model(){
 const types=F.types.filter(alive),sid=new Map(),byType=new Map();
 F.stages.filter(alive).forEach(s=>sid.set(s.id,s.typeId));
 F.orders.filter(alive).forEach(o=>{const tid=sid.get(o.stageId);if(!tid)return;if(!byType.has(tid))byType.set(tid,[]);byType.get(tid).push(o);});
 const cfgT=types.find(t=>t.title===CFG);
 let acc=[];
 if(cfgT){const o=(byType.get(cfgT.id)||[]).find(x=>x.title==='@C');if(o&&Array.isArray(jn(o).f))acc=jn(o).f;}
 const contracts=[],pays=[];
 types.filter(t=>String(t.title).indexOf(CT)===0).forEach(t=>{
  const os=byType.get(t.id)||[],hO=os.find(o=>o.title==='@H'),h=hO?jn(hO):{};
  const c={t:t,id:t.id,name:String(t.title).slice(CT.length),company:t.partner||'',rep:h.n||'',phone:h.p||'',task:h.g||'',sum:hO?hO.amount:'',signed:hO?hO.payDate:'',end:hO?hO.deliveryDate:'',hO:hO,ms:[]};
  const lt=taskById(c.task);
  c.linkName=lt?lt.title:'';
  os.filter(o=>o.title==='@E').forEach(o=>{
   const j=jn(o),e={o:o,tk:j.u||o.id,name:j.n||'Этап',task:j.t||'',ok:!!j.ok,okAt:j.okAt||'',x:!!j.x,sum:o.amount,start:o.payDate,end:o.deliveryDate,pays:[],c:c};
   e.S=stageInfo(e);
   os.filter(p=>p.title==='@P'&&jn(p).e===e.tk).forEach(p=>{
    const q=jn(p);
    e.pays.push({o:p,k:Number(q.k)||1,name:q.n||'Платёж',sum:p.amount,rule:q.r||'end',off:Number(q.d)||0,date:q.dt||'',paid:!!q.pd,paidAt:q.pa||'',e:e});
   });
   e.pays.sort((a,b)=>a.k-b.k);
   e.pays.forEach(p=>{Object.assign(p,payInfo(p,e));pays.push(p);});
   c.ms.push(e);
  });
  c.ms.sort((a,b)=>String(a.S.start).localeCompare(String(b.S.start)));
  c.base=num(c.sum);
  c.extra=c.ms.filter(e=>e.x).reduce((s,e)=>s+num(e.sum),0);
  c.planned=c.ms.filter(e=>!e.x).reduce((s,e)=>s+num(e.sum),0);
  c.total=c.base+c.extra;
  c.rest=r2(c.base-c.planned);
  c.paid=c.ms.reduce((s,e)=>s+e.pays.filter(p=>p.paid).reduce((a,p)=>a+num(p.sum),0),0);
  c.left=r2(c.total-c.paid);
  contracts.push(c);
 });
 return {contracts:contracts,pays:pays,acc:acc,cfgT:cfgT,byType:byType};
}
function contractHtml(c,ed,sums){
 const open=OPEN[c.id]!==false,cid=E(c.id);
 const meta=[];
 if(c.company)meta.push('Подрядчик: '+E(c.company));
 if(c.rep)meta.push('Представитель: '+E(c.rep));
 if(c.phone)meta.push('<a href="tel:'+E(c.phone.replace(/[^0-9+]/g,''))+'">'+E(c.phone)+'</a>');
 if(c.signed)meta.push('Заключён '+ruD(c.signed));
 if(c.end)meta.push('Завершение '+ruD(c.end));
 let h=`<section class='fz-c'><div class='fz-ch'><div class='fz-ct'><b>${E(c.name)}</b> ${c.linkName?`<span class='fz-tag'>Ганг: ${E(c.linkName)}</span>`:''}</div><div class='fz-ca'><button type='button' data-fz='toggle' data-cid='${cid}'>${open?'Свернуть':'Развернуть ('+c.ms.length+')'}</button>${ed?`<button type='button' class='primary' data-fz='mAdd' data-cid='${cid}'>+ Этап оплаты</button><button type='button' data-fz='xAdd' data-cid='${cid}'>+ Доп. работа</button><button type='button' data-fz='cEdit' data-cid='${cid}' title='Изменить шапку'>✎</button><button type='button' class='danger' data-fz='cDel' data-cid='${cid}' title='Удалить договор'>×</button>`:''}</div><div class='fz-meta'>${meta.join(' · ')||'Данные шапки не заполнены'}</div>`;
 if(sums){
  h+=`<div class='fz-sums'><span>Договор <b>${money(c.base)}</b></span>${c.extra?`<span>Доп. работы <b>${money(c.extra)}</b></span><span>Итого <b>${money(c.total)}</b></span>`:''}<span>Оплачено <b>${money(c.paid)}</b></span><span class='due'>Осталось оплатить <b>${money(Math.max(c.left,0))}</b></span>${Math.abs(c.rest)>0.004?`<span>Не распределено по этапам <b>${money(c.rest)}</b></span>`:''}</div>`;
 }
 h+='</div>';
 if(open){
  if(!c.ms.length)h+=`<p class='notice' style='margin:8px 0 0'>Этапов пока нет. Нажмите «+ Этап оплаты».</p>`;
  c.ms.forEach(e=>{
   const S=e.S,eid=E(e.o.id),lockDone=!!(S.task&&S.task.status==='Готово');
   h+=`<div class='fz-e'><div class='fz-eh'><label class='check'><input type='checkbox' class='fz_ok' data-eid='${eid}' ${S.done?'checked':''} ${(!ed||lockDone)?'disabled':''}><span><b>${E(e.name)}</b> ${e.x?`<span class='fz-tag x'>Доп. работа</span>`:''}</span></label><span class='fz-d'>${ruD(S.start)||'—'} – ${ruD(S.end)||'—'}${S.task?' · из Ганта':''}${S.done?' · выполнен':''}</span>${sums?`<span class='fz-s'>${money(e.sum)}</span>`:''}${ed?`<span class='fz-a'><button type='button' data-fz='mEdit' data-eid='${eid}' title='Изменить'>✎</button><button type='button' class='danger' data-fz='mDel' data-eid='${eid}' title='Удалить'>×</button></span>`:''}</div>`;
   if(sums)e.pays.forEach(p=>{
    h+=`<div class='fz-p ${p.st}'><label class='check'><input type='checkbox' class='fz_pd' data-pid='${E(p.o.id)}' ${p.paid?'checked':''} ${ed?'':'disabled'}><span>${E(p.name)}</span></label><span class='fz-d'>${E(dueTxt(p))}</span><span class='fz-s'>${money(p.sum)}</span></div>`;
   });
   h+='</div>';
  });
 }
 return h+'</section>';
}
function duePanel(m,ed){
 const td=today(),un=m.pays.filter(p=>p.st!=='paid').sort((a,b)=>a.eff.localeCompare(b.eff));
 if(!un.length)return `<div class='fz-due'><b>К оплате</b> · все платежи оплачены или не заданы</div>`;
 const sm=a=>a.reduce((s,p)=>s+num(p.sum),0);
 const over=un.filter(p=>p.st==='over'),tod=un.filter(p=>p.st==='today'),soon=un.filter(p=>p.st==='soon'&&p.eff<=plus(td,14)),wait=un.filter(p=>p.st==='wait'||p.st==='late');
 const left=m.contracts.reduce((s,c)=>s+Math.max(c.left,0),0);
 let h=`<div class='fz-due'><b>К оплате</b><div class='fz-chips'><span class='over'>Просрочено <b>${money(sm(over))}</b> (${over.length})</span><span class='today'>Сегодня <b>${money(sm(tod))}</b> (${tod.length})</span><span>Ближайшие 14 дней <b>${money(sm(soon))}</b> (${soon.length})</span><span>Ждёт завершения этапа <b>${money(sm(wait))}</b> (${wait.length})</span><span>Осталось оплатить по договорам <b>${money(left)}</b></span></div>`;
 un.slice(0,8).forEach(p=>{
  h+=`<div class='fz-r ${p.st}'><span class='fz-d'>${E(dueTxt(p))}</span><span>${E(p.e.c.name)} · ${E(p.e.name)} · ${E(p.name)}</span><span class='fz-s'>${money(p.sum)}</span>${ed?`<button type='button' data-fz='pay' data-pid='${E(p.o.id)}'>Оплачено</button>`:'<span></span>'}</div>`;
 });
 if(un.length>8)h+=`<p class='notice' style='margin:6px 0 0'>И ещё платежей: ${un.length-8}. Полный список — в договорах ниже.</p>`;
 return h+'</div>';
}
function html(){
 const m=CUR,ed=canWrite(),sums=sumsOk(m);
 if(!ed&&!m.contracts.length)return '';
 let h=`<div class='fz'><div class='fz-top'><b>Подрядчики и платежи</b><span class='sp'></span>${ed?`<button type='button' class='primary' data-fz='new'>Строительно-монтажные работы</button>`:''}${isAdm()?`<button type='button' data-fz='access'>Доступ к суммам</button>`:''}${m.contracts.length?`<button type='button' data-fz='pdf'>Сохранить в PDF</button>`:''}</div>`;
 if(sums&&m.pays.length)h+=duePanel(m,ed);
 if(!m.contracts.length)h+=`<p class='notice' style='margin:8px 0 0'>Договоров пока нет. Нажмите «Строительно-монтажные работы», выберите раздел и заполните шапку договора, сроки и сумму.</p>`;
 m.contracts.forEach(c=>{h+=contractHtml(c,ed,sums);});
 return h+'</div>';
}
const onBuild=()=>{const c=document.getElementById('content');return !!(c&&typeof view!=='undefined'&&view==='projects'&&projectId&&c.querySelector('.sectabs button.on[data-sec="build"]'));};
function paint(){
 const c=document.getElementById('content');
 let box=document.getElementById('finbox');
 if(!onBuild()){if(box)box.remove();return;}
 if(F.pid!==projectId){if(box)box.remove();return;}
 CUR=model();
 const h=html();
 if(!h){if(box)box.remove();return;}
 if(!box){const tabs=c.querySelector('.sectabs');if(!tabs)return;box=document.createElement('div');box.id='finbox';tabs.after(box);}
 if(box.__h!==h){box.innerHTML=h;box.__h=h;}
}
async function fload(force){
 const pid=(typeof projectId!=='undefined')?projectId:'';
 if(!pid)return;
 if(F.busy){if(!force)return;for(let i=0;i<60&&F.busy;i++)await sleep(100);}
 if(!force&&F.pid===pid&&Date.now()-F.at<45000)return;
 F.busy=true;
 try{
  const d=await fc('supplyGet',{projectId:pid},60000);
  F.pid=pid;F.types=d.types||[];F.stages=d.stages||[];F.orders=d.orders||[];F.canEdit=!!d.canEdit;F.name=d.projectName||'';F.err='';
 }catch(e){
  if(F.pid!==pid){F.pid=pid;F.types=[];F.stages=[];F.orders=[];F.canEdit=false;}
  F.err=String((e&&e.message)||e);
 }finally{F.busy=false;F.at=Date.now();}
 paint();
}
const sdo=(op,pl)=>fc('supplyDo',Object.assign({op:op,projectId:F.pid},pl),60000);
const ordEdit=(o,patch)=>sdo('orderEdit',Object.assign({id:o.id,title:o.title,note:o.note||'',amount:o.amount||'',discount:o.discount||'',partner:o.partner||'',payDate:o.payDate||'',deliveryDate:o.deliveryDate||'',fileUrl:o.fileUrl||''},patch));
const ordAdd=(stageId,title,note,extra)=>sdo('orderAdd',Object.assign({stageId:stageId,title:title,note:note,amount:'',discount:'',partner:'',payDate:'',deliveryDate:'',fileUrl:''},extra||{}));
const run=fn=>guarded(async()=>{await fn();await fload(true);}).then(paint,paint);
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
function secOptions(){
 const stg=buildStages();
 let h=`<option value=''>— выберите раздел —</option>`;
 if(stg.length)h+=`<optgroup label='Этапы этого объекта (Ганг)'>`+stg.map(t=>`<option value='t:${E(t.id)}'>${E(t.title)}</option>`).join('')+`</optgroup>`;
 TPLG.forEach(g=>{h+=`<optgroup label='${E(g[0])}'>`+g[1].map(n=>`<option value='n:${E(n)}'>${E(n)}</option>`).join('')+`</optgroup>`;});
 return h+`<option value='n:'>Свой раздел…</option>`;
}
function linkOptions(sel){
 return `<option value=''>Без привязки к Ганту</option>`+buildStages().map(t=>`<option value='${E(t.id)}' ${t.id===sel?'selected':''}>${E(t.title)}</option>`).join('');
}
function contractForm(c){
 const stg=buildStages();
 showForm(`<h2>${c?'Шапка договора':'Строительно-монтажные работы'}</h2>${c?'':`<label>Раздел из списка<select id='fz_sec'>${secOptions()}</select></label>`}<label>Название раздела / работ<input id='fz_name' maxlength='150' value='${E(c?c.name:'')}' required></label><label>Привязать к этапу в Ганте (сроки и платежи будут двигаться вместе с ним)<select id='fz_link'>${linkOptions(c?c.task:'')}</select></label><label>Подрядчик (компания)<input id='fz_co' maxlength='150' value='${E(c?c.company:'')}'></label><div class='formgrid'><label>Представитель по договору<input id='fz_rep' maxlength='80' value='${E(c?c.rep:'')}' autocomplete='off'></label><label>Телефон представителя<input id='fz_ph' type='tel' inputmode='tel' maxlength='40' value='${E(c?c.phone:'')}' autocomplete='off'></label></div><label>Сумма договора, ₽<input id='fz_sum' inputmode='decimal' value='${E(c?c.sum:'')}'></label><div class='formgrid'><label>Дата заключения<input id='fz_d1' type='date' value='${E(c?c.signed:today())}'></label><label>Дата завершения<input id='fz_d2' type='date' value='${E(c?c.end:'')}'></label></div>`,async()=>{
  const name=$('fz_name').value.trim();
  if(!name)throw Error('Укажите название раздела');
  const co=$('fz_co').value.trim(),link=$('fz_link').value;
  const hn=JSON.stringify({n:$('fz_rep').value.trim().slice(0,80),p:$('fz_ph').value.trim().slice(0,40),g:link});
  const hf={amount:norm($('fz_sum').value),payDate:$('fz_d1').value,deliveryDate:$('fz_d2').value};
  if(c){
   await sdo('typeEdit',{id:c.id,title:CT+name.slice(0,150),partner:co});
   if(c.hO)await ordEdit(c.hO,Object.assign({note:hn},hf));
   else{const s=await ensureStage(c.t);await ordAdd(s.id,'@H',hn,hf);}
  }else{
   const before=new Set(F.types.map(x=>x.id)),title=CT+name.slice(0,150);
   await sdo('typeAdd',{title:title,partner:co});
   await fload(true);
   const t=F.types.find(x=>!before.has(x.id)&&x.title===title);
   if(!t)throw Error('Договор не создался, попробуйте ещё раз');
   const s=await ensureStage(t);
   await ordAdd(s.id,'@H',hn,hf);
  }
  $('dialog').close();
  await fload(true);
 });
 const sec=$('fz_sec');
 if(sec)sec.onchange=()=>{
  const v=sec.value;
  if(!v)return;
  let hit=null;
  if(v.indexOf('t:')===0){hit=taskById(v.slice(2));if(hit)$('fz_name').value=clean(hit.title);}
  else{
   const n=v.slice(2);
   $('fz_name').value=n;
   if(n)hit=stg.find(t=>{const a=clean(t.title).toLowerCase(),b=n.toLowerCase();return a.indexOf(b)>=0||b.indexOf(a)>=0;})||null;
   else $('fz_name').focus();
  }
  $('fz_link').value=hit?hit.id:'';
  if(hit&&!$('fz_d2').value)$('fz_d2').value=hit.end;
 };
}
function payBlock(k,p,def){
 const rule=p?p.rule:def.r;
 return `<div class='fz-pb'><h4>Платёж ${k}${k===2?' (необязательно)':''}</h4><div class='formgrid'><label>Название<input id='fz_p${k}n' maxlength='60' value='${E(p?p.name:def.n)}'></label><label>Сумма, ₽<input id='fz_p${k}s' inputmode='decimal' value='${E(p?p.sum:'')}' placeholder='${k===2?'остаток этапа':''}'></label></div><div class='formgrid'><label>Когда платить<select id='fz_p${k}r'><option value='start' ${rule==='start'?'selected':''}>В день начала этапа</option><option value='end' ${rule==='end'?'selected':''}>После завершения этапа</option><option value='date' ${rule==='date'?'selected':''}>В указанную дату</option></select></label><label>Сдвиг, дней<input id='fz_p${k}o' inputmode='numeric' value='${E(p?p.off:0)}'></label></div><label>Дата платежа (если «в указанную дату»)<input id='fz_p${k}d' type='date' value='${E(p?p.date:'')}'></label></div>`;
}
function msForm(c,e,isExtra){
 const ex=!!(e?e.x:isExtra),all=buildTasks();
 let ids=null;
 if(c.task)ids=descIds(c.task);
 const list=all.filter(t=>!ids||ids.has(t.id));
 const rest=c.rest>0?String(c.rest):'';
 const topts=`<option value=''>Без привязки (сроки вручную)</option>`+list.map(t=>`<option value='${E(t.id)}' ${e&&e.task===t.id?'selected':''}>${t.parentId?'— ':''}${E(t.title)}</option>`).join('');
 showForm(`<h2>${e?'Этап':(ex?'Дополнительная работа':'Новый этап оплаты')}</h2><p class='notice'>${E(c.name)}${c.company?' · '+E(c.company):''}</p><label>Название ${ex?'работы':'этапа'}<input id='fz_mn' maxlength='80' value='${E(e?e.name:(ex?'Доп. работа: ':''))}' required></label><label>Задача или этап в Ганте (по ним считаются сроки и платежи)<select id='fz_mt'>${topts}</select></label><div class='formgrid'><label>Начало<input id='fz_ms' type='date' value='${E(e?e.start:'')}'></label><label>Окончание<input id='fz_me' type='date' value='${E(e?e.end:'')}'></label></div><label>Сумма ${ex?'доп. работы (прибавляется к договору)':'этапа'}, ₽<input id='fz_msum' inputmode='decimal' value='${E(e?e.sum:(ex?'':rest))}'></label>${ex?'':`<p class='notice' id='fz_rest'>Не распределено по договору: ${money(c.rest)}. Для последнего этапа подставьте остаток.</p>`}${payBlock(1,e?e.pays.find(p=>p.k===1):null,{n:'Аванс',r:'start'})}${payBlock(2,e?e.pays.find(p=>p.k===2):null,{n:'Оплата по завершении',r:'end'})}`,async()=>{
  const name=$('fz_mn').value.trim();
  if(!name)throw Error('Укажите название');
  const tid=$('fz_mt').value,t=taskById(tid);
  let st=$('fz_ms').value,en=$('fz_me').value;
  if(t){st=t.start;en=t.end;}
  if(!st||!en)throw Error('Укажите сроки или выберите задачу из Ганта');
  if(en<st)throw Error('Окончание раньше начала');
  const sum=norm($('fz_msum').value),ssum=num(sum);
  const rd=k=>{
   const n=$('fz_p'+k+'n').value.trim(),raw=norm($('fz_p'+k+'s').value);
   if(!n&&!raw)return null;
   const rule=$('fz_p'+k+'r').value,date=$('fz_p'+k+'d').value;
   if(rule==='date'&&!date)throw Error('Платёж '+k+': укажите дату');
   return {k:k,n:n||('Платёж '+k),raw:raw,r:rule,d:parseInt($('fz_p'+k+'o').value,10)||0,dt:date};
  };
  const p1=rd(1),p2=rd(2);
  if(p1&&p1.raw==='')p1.raw=p2?'':String(ssum);
  if(p1&&p1.raw===''&&p2)throw Error('Платёж 1: укажите сумму');
  if(p2&&p2.raw==='')p2.raw=String(r2(ssum-num(p1?p1.raw:0)));
  const pl=[p1,p2];
  const tot=pl.reduce((s,p)=>s+(p?num(p.raw):0),0);
  if(ssum&&tot>ssum+0.005)throw Error('Сумма платежей ('+money(tot)+') больше суммы этапа ('+money(ssum)+')');
  const stg=await ensureStage(c.t),token=e?e.tk:rnd();
  const note=JSON.stringify({n:name,t:tid,u:token,x:ex?1:0,ok:e&&e.ok?1:0,okAt:e?e.okAt:''});
  const ef={amount:sum,payDate:st,deliveryDate:en};
  if(e)await ordEdit(e.o,Object.assign({note:note},ef));
  else await ordAdd(stg.id,'@E',note,ef);
  for(let k=1;k<=2;k++){
   const p=pl[k-1],old=e?e.pays.find(q=>q.k===k):null;
   if(!p){if(old)await sdo('orderDelete',{id:old.o.id});continue;}
   const pn=JSON.stringify({e:token,k:k,n:p.n,r:p.r,d:p.d,dt:p.dt,pd:old&&old.paid?1:0,pa:old?old.paidAt:''});
   if(old)await ordEdit(old.o,{note:pn,amount:p.raw});
   else await ordAdd(stg.id,'@P',pn,{amount:p.raw});
  }
  $('dialog').close();
  await fload(true);
 });
 const mt=$('fz_mt'),upd=()=>{
  const t=taskById(mt.value);
  $('fz_ms').disabled=!!t;$('fz_me').disabled=!!t;
  if(t){$('fz_ms').value=t.start;$('fz_me').value=t.end;if(!$('fz_mn').value.trim())$('fz_mn').value=clean(t.title);}
 };
 mt.onchange=upd;upd();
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
function findE(id){let r=null;CUR.contracts.forEach(c=>c.ms.forEach(e=>{if(e.o.id===id)r=e;}));return r;}
function findP(id){let r=null;CUR.pays.forEach(p=>{if(p.o.id===id)r=p;});return r;}
function setPaid(p,v){
 const j=Object.assign(jn(p.o),{pd:v?1:0,pa:v?today():''});
 return ordEdit(p.o,{note:JSON.stringify(j)});
}
function pdfForm(){
 const m=CUR,sums=sumsOk(m);
 showForm(`<h2>Сохранить в PDF</h2><p class='notice'>Выберите, что включить в таблицу.</p><label class='check'><input type='checkbox' id='fp_st' checked><span>Строительные этапы (сроки)</span></label>${sums?`<label class='check'><input type='checkbox' id='fp_pay' checked><span>Оплата: платежи, суммы, статус</span></label>`:''}<label>Сроки таблицы<select id='fp_mode'><option value='all'>Весь период</option><option value='range'>Выбрать даты</option></select></label><div class='formgrid'><label>С<input type='date' id='fp_from' disabled></label><label>По<input type='date' id='fp_to' disabled></label></div><h3>Договоры</h3>${m.contracts.map(c=>`<label class='check'><input type='checkbox' name='fp_c' value='${E(c.id)}' checked><span>${E(c.name)}</span></label>`).join('')}`,async()=>{
  const useSt=$('fp_st').checked,usePay=!!($('fp_pay')&&$('fp_pay').checked);
  if(!useSt&&!usePay)throw Error('Отметьте этапы или оплату');
  const ids=[...document.querySelectorAll('#editform input[name="fp_c"]:checked')].map(i=>i.value);
  if(!ids.length)throw Error('Выберите хотя бы один договор');
  const range=$('fp_mode').value==='range',from=range?$('fp_from').value:'',to=range?$('fp_to').value:'';
  if(range&&(!from||!to||to<from))throw Error('Проверьте даты периода');
  printPdf(ids,useSt,usePay&&sums,sums,from,to);
  $('dialog').close();
 });
 const md=$('fp_mode');
 md.onchange=()=>{const r=md.value==='range';$('fp_from').disabled=!r;$('fp_to').disabled=!r;};
}
function printPdf(ids,useSt,usePay,sums,from,to){
 const inSt=e=>(!from||!to)||((e.S.end||'9999')>=from&&(e.S.start||'0000')<=to);
 const inPay=p=>(!from||!to)||(p.due&&p.due>=from&&p.due<=to);
 const cols=sums?(usePay?7:6):5,ds=ruD(today());
 let n=0,rows='',gt=0,gp=0;
 CUR.contracts.filter(c=>ids.indexOf(c.id)>=0).forEach(c=>{
  const es=c.ms.filter(e=>(useSt&&inSt(e))||(usePay&&e.pays.some(inPay)));
  if(!es.length)return;
  const meta=[c.company&&('Подрядчик: '+E(c.company)),c.rep&&('Представитель: '+E(c.rep)),c.phone&&E(c.phone),c.signed&&('заключён '+ruD(c.signed)),c.end&&('завершение '+ruD(c.end)),sums&&('сумма '+money(c.total))].filter(Boolean).join(' · ');
  rows+=`<tr class='g'><td colspan='${cols}'>${E(c.name)}<small>${meta}</small></td></tr>`;
  es.forEach(e=>{
   n++;
   if(useSt&&inSt(e))rows+=`<tr><td>${n}</td><td>${E(e.name)}${e.x?' (доп. работа)':''}</td><td class='r'>${ruD(e.S.start)}</td><td class='r'>${ruD(e.S.end)}</td>${sums?`<td class='r'>${money(e.sum)}</td>`:''}<td>${e.S.done?'Выполнен'+(e.okAt?' '+ruD(e.okAt):''):'В работе'}</td>${usePay?'<td></td>':''}</tr>`;
   if(usePay)e.pays.filter(inPay).forEach(p=>{
    rows+=`<tr class='p'><td></td><td>Платёж: ${E(p.name)}</td><td></td><td class='r'>${ruD(p.due)}</td><td class='r'>${money(p.sum)}</td><td>${p.paid?'Оплачено '+ruD(p.paidAt):E(dueTxt(p))}</td><td></td></tr>`;
   });
  });
  if(sums){gt+=c.total;gp+=c.paid;rows+=`<tr class='sb'><td></td><td colspan='${cols-1}'>Итого по договору: ${money(c.total)} · оплачено ${money(c.paid)} · осталось ${money(Math.max(c.left,0))}</td></tr>`;}
 });
 if(!rows){toast('В выбранном периоде ничего нет');return;}
 const head=`<tr><th>№</th><th>Наименование</th><th class='r'>Начало</th><th class='r'>Окончание / срок</th>${sums?`<th class='r'>Сумма</th>`:''}<th>Статус</th>${usePay?'<th></th>':''}</tr>`;
 const w=window.open('','_blank');
 if(!w){toast('Разрешите всплывающие окна для этого сайта');return;}
 w.document.write(`<!doctype html><html lang='ru'><head><meta charset='utf-8'><title>Подрядчики и платежи — ${E(F.name)}</title><style>body{font:12px/1.4 Arial,Helvetica,sans-serif;color:#111;margin:14mm 10mm}h1{font-size:18px;margin:0 0 4px}.sub{color:#555;margin-bottom:14px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #888;padding:5px 7px;text-align:left;vertical-align:top}th{background:#eee}td.r,th.r{text-align:right;white-space:nowrap}tr.g td{background:#dfe6ee;font-weight:bold}tr.g small{display:block;font-weight:normal;color:#444}tr.p td{background:#fafafa;font-size:11px}tr.sb td{background:#eef1f5;font-weight:bold}tfoot td{font-weight:bold;background:#f6f6f6}@page{size:A4 landscape;margin:10mm}</style></head><body><h1>${E(F.name)}</h1><div class='sub'>Подрядчики и строительные этапы${from?' · период '+ruD(from)+' – '+ruD(to):''} • ${ds}</div><table><thead>${head}</thead><tbody>${rows}</tbody>${sums?`<tfoot><tr><td colspan='${cols}'>Итого по выбранным договорам: ${money(gt)} · оплачено ${money(gp)} · осталось ${money(Math.max(gt-gp,0))}</td></tr></tfoot>`:''}</table></body></html>`);
 w.document.close();
 setTimeout(()=>{try{w.focus();w.print();}catch(e){}},400);
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest&&ev.target.closest('[data-fz]');
 if(!b)return;
 const a=b.dataset.fz,c=CUR.contracts.find(x=>x.id===b.dataset.cid);
 if(a==='new')contractForm(null);
 else if(a==='access')accessForm();
 else if(a==='pdf')pdfForm();
 else if(a==='toggle'&&c){OPEN[c.id]=OPEN[c.id]===false;paint();}
 else if(a==='cEdit'&&c)contractForm(c);
 else if(a==='cDel'&&c){
  if(!confirm('Удалить договор «'+c.name+'» вместе с этапами и платежами?'))return;
  run(()=>sdo('typeDelete',{id:c.id}));
 }
 else if(a==='mAdd'&&c)msForm(c,null,false);
 else if(a==='xAdd'&&c)msForm(c,null,true);
 else if(a==='mEdit'){const e=findE(b.dataset.eid);if(e)msForm(e.c,e,false);}
 else if(a==='mDel'){
  const e=findE(b.dataset.eid);
  if(!e||!confirm('Удалить этап «'+e.name+'» и его платежи?'))return;
  run(async()=>{for(const p of e.pays)await sdo('orderDelete',{id:p.o.id});await sdo('orderDelete',{id:e.o.id});});
 }
 else if(a==='pay'){const p=findP(b.dataset.pid);if(p)run(()=>setPaid(p,true));}
});
document.addEventListener('change',ev=>{
 const el=ev.target;
 if(!el||!el.classList)return;
 if(el.classList.contains('fz_ok')){
  const e=findE(el.dataset.eid);
  if(!e)return;
  const ok=el.checked,j=Object.assign(jn(e.o),{ok:ok?1:0,okAt:ok?today():''});
  run(()=>ordEdit(e.o,{note:JSON.stringify(j)}));
 }else if(el.classList.contains('fz_pd')){
  const p=findP(el.dataset.pid);
  if(!p)return;
  run(()=>setPaid(p,el.checked));
 }
});
let arcT=0;
function cleanArc(){
 arcT=0;
 document.querySelectorAll('.s2-arc tbody tr').forEach(tr=>{const td=tr.firstElementChild;if(td&&td.textContent.indexOf('@дог')===0)tr.remove();});
 document.querySelectorAll('.s2-arc').forEach(d=>{if(!d.querySelector('tbody tr'))d.style.display='none';});
}
new MutationObserver(()=>{if(!arcT&&document.querySelector('.s2-arc'))arcT=requestAnimationFrame(cleanArc);}).observe(document.body,{childList:true,subtree:true});
const oR=render;
render=function(){
 const r=oR.apply(this,arguments);
 try{paint();if(onBuild())fload(false);}catch(e){}
 return r;
};
})();
