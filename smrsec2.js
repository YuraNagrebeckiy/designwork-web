'use strict';
/* Строительно-монтажные работы (раздел «Стройка»).
   Подрядчик = этап Ганта или группа этапов, связанных зависимостями. Оплата идёт через этапы: первый этап — аванс, последний — расчёт, средние — промежуточные.
   Здесь: форма создания с экраном хода работы (свой подрядчик или шаблон СМР), редактирование шапки (адрес, сроки договора, факт), дополнительные строки в шапке,
   добавление этапа в группу, форма выплаты этапа (сумма, оплачено, файлы подтверждения) и порядок строк Ганта: этапы одного подрядчика идут подряд под своей шапкой.
   Данные хранятся в таблицах комплектации под служебными именами (@дог:, @H, @Q, @F), сервер не менялся. */
(function(){
if(typeof showForm==='undefined'||typeof call==='undefined'||!window.DIO)return;
const D=window.DIO,E=esc,oShow=showForm,CT='@дог:';
const EXTRA=['Монтаж лестницы','Электромонтажные работы','Сантехника и водоснабжение','Отопление и котельная','Вентиляция и кондиционирование','Окна и двери','Фасадные работы','Кровельные работы','Бетонные и земляные работы','Кладочные работы','Плиточные работы','Штукатурные и малярные работы','Полы и паркет','Потолки и ГКЛ','Столярные изделия и мебель','Металлоконструкции и ограждения','Благоустройство и ландшафт','Бассейн и СПА','Умный дом и слаботочные системы','Авторский надзор'];
const TPLS=[['flat','СМР Квартира (интерьер)','studioPlanSMR'],['bld','СМР Здание','studioPlanSMRBuilding'],['log','СМР Здание из сруба','studioPlanSMRLog']];
const st=document.createElement('style');
st.textContent='.zfr,.zft{border:1px solid var(--line);border-radius:10px;padding:8px 10px;margin:6px 0}.zfr-l{font-size:12px;color:var(--muted);margin-bottom:2px}.zfr-h{display:flex;gap:6px}.zfr-h input{flex:1;min-width:0}.zfr-x{min-height:34px;padding:2px 10px}.zf-bt{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.zf-seg{display:flex;gap:6px;margin:4px 0 10px}.zf-seg button{flex:1;border-radius:999px;padding:6px 8px;font-size:14px}.zf-seg button.on{background:var(--accent);color:#fff;border-color:var(--accent)}.zft{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center}.zft .check{flex:1 1 220px;margin:0}.zft-c{flex:0 1 170px;min-width:120px}.fzx{margin-top:6px;font-size:13px;color:var(--muted);line-height:1.55}.fzx b{color:var(--ink)}.fzx .bad{color:#c4453d}.fzx .ok{color:#2a8a4a}.fzoff .fzx-fin{display:none}.zbp .zb-top{font-weight:600;margin:4px 0}.zbp .zb-bar{height:8px;border-radius:99px;background:rgba(127,127,127,.25);overflow:hidden}.zbp .zb-bar i{display:block;height:100%;width:0;background:var(--accent);transition:width .3s}.zbp .zb-rows{margin-top:8px;max-height:46vh;overflow:auto}.zbp .zb-r{display:flex;justify-content:space-between;gap:8px;padding:5px 2px;border-bottom:1px solid var(--line);font-size:13px}.zbp .zb-r.stage .zb-t{font-weight:600}.zbp .zb-r.wait{color:var(--muted)}.zbp .zb-r.run .zb-s{color:var(--accent)}.zbp .zb-r.ok .zb-s{color:#2a8a4a}.zbp .zb-r.err{color:#c4453d}.zbp .zb-msg{color:#c4453d;white-space:pre-wrap;margin:8px 0}.zbp small{display:block;color:var(--muted);margin-top:4px}.zpf{display:flex;gap:8px;align-items:center;justify-content:space-between;border:1px solid var(--line);border-radius:10px;padding:6px 10px;margin:4px 0;font-size:13px}.zpf span{overflow-wrap:anywhere}';
document.head.appendChild(st);
const num=v=>{const n=Number(String(v===null||v===undefined?'':v).split(' ').join('').split(',').join('.'));return isFinite(n)?n:0;};
const norm=v=>{const t=String(v||'').split(' ').join('').split(',').join('.');return t===''?'':(isFinite(Number(t))?t:'');};
const money=v=>{if(v===''||v===null||v===undefined)return '—';const n=Number(v);return isFinite(n)?n.toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽':'—';};
const ruD=d=>d?String(d).slice(8,10)+'.'+String(d).slice(5,7)+'.'+String(d).slice(0,4):'';
const msg=e=>String((e&&e.message)||e||'неизвестная ошибка');
const alive=x=>x&&x.deleted!=='true'&&x.deleted!==true;
const jp=s=>{try{return JSON.parse(s||'{}')||{};}catch(e){return {};}};
const cmp=(a,b)=>String(a.start).localeCompare(String(b.start))||String(a.title).localeCompare(String(b.title),'ru');
const r2=n=>Math.round(n*100)/100;
const nz=s=>String(s||'').toLowerCase().split('ё').join('е');
const canEditRole=()=>{const r=(state&&state.me)?(state.me.roleReal||state.me.role||''):'';return r==='admin'||r==='manager';};
let LAST={pid:'',types:[],stages:[],orders:[]},lastSid='',kt=0;

/* ---------- порядок строк Ганта: подрядчик целиком, внутри этапы по дате, под каждым его задачи ---------- */
const oTree=tree;
tree=function(ts){
 const out=oTree.apply(this,arguments);
 try{
  const sm=(state&&state.sections)||{};
  const roots=out.filter(x=>x.d===0);
  if(!roots.length||!roots.every(x=>sm[x.t.id]==='build'))return out;
  const blocks=[];let cur=null;
  out.forEach(x=>{if(x.d===0){cur={root:x.t,items:[x]};blocks.push(cur);}else if(cur)cur.items.push(x);});
  const by=new Map(ts.map(t=>[t.id,t]));
  const top=id=>{let t=by.get(id),n=0;while(t&&t.parentId&&by.has(t.parentId)&&n<12){t=by.get(t.parentId);n++;}return t?t.id:null;};
  const par=new Map(blocks.map(b=>[b.root.id,b.root.id]));
  const find=x=>{while(par.get(x)!==x)x=par.get(x);return x;};
  ts.forEach(t=>{const a=top(t.id);if(!a||!par.has(a))return;arr(t.deps).forEach(d=>{const b=top(d);if(!b||!par.has(b))return;const ra=find(a),rb=find(b);if(ra!==rb)par.set(ra,rb);});});
  const gm=new Map();
  blocks.forEach(b=>{const r=find(b.root.id);if(!gm.has(r))gm.set(r,[]);gm.get(r).push(b);});
  const list=[...gm.values()].map(g=>g.sort((a,b)=>cmp(a.root,b.root)));
  list.sort((a,b)=>cmp(a[0].root,b[0].root));
  const res=[];
  list.forEach(g=>g.forEach(b=>b.items.forEach(x=>res.push(x))));
  return res.length===out.length?res:out;
 }catch(e){return out;}
};

/* ---------- данные комплектации ---------- */
const sgetP=pid=>D.fcall('supplyGet',{projectId:pid},60000);
const sdo=(pid,op,pl)=>D.fcall('supplyDo',Object.assign({op:op,projectId:pid},pl),60000);
const setLast=(pid,d)=>{LAST={pid:pid,types:(d&&d.types)||[],stages:(d&&d.stages)||[],orders:(d&&d.orders)||[]};};
const oF=D.fcall;
D.fcall=function(name,params){
 const p=oF.apply(this,arguments);
 if(name==='supplyGet'){
  Promise.resolve(p).then(d=>{if(d&&d.types){setLast((params&&params.projectId)||'',d);kick();}}).catch(()=>{});
 }
 return p;
};
const fzr=()=>(typeof window.fzReload==='function')?window.fzReload():Promise.resolve();
async function refreshAll(pid){
 try{setLast(pid,await sgetP(pid));}catch(e){}
 try{await fzr();}catch(e){}
 try{await reload();}catch(e){}
 kick();
}
function contracts(){
 const tmap=new Map(LAST.types.filter(alive).map(t=>[t.id,t])),smap=new Map(LAST.stages.filter(alive).map(s=>[s.id,s])),out=[];
 LAST.orders.filter(o=>alive(o)&&o.title==='@H').forEach(o=>{
  const s=smap.get(o.stageId),t=s&&tmap.get(s.typeId);
  if(!t||String(t.title).indexOf(CT)!==0)return;
  const j=jp(o.note);
  out.push({H:o,t:t,name:String(t.title).slice(CT.length),company:t.partner||'',g:j.g||'',rep:j.n||'',phone:j.p||'',addr:j.a||'',fact:j.f||'',sum:o.amount||'',start:o.payDate||'',end:o.deliveryDate||'',j:j});
 });
 return out;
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
const contractFor=(g,list)=>g?((list||contracts()).find(c=>g.ids.indexOf(c.g)>=0)||null):null;
function payRows(g,c){
 const q=new Map();
 LAST.orders.filter(o=>alive(o)&&o.title==='@Q'&&o.stageId===c.H.stageId).forEach(o=>{const j=jp(o.note);if(j.t)q.set(j.t,{amount:o.amount,paid:!!j.pd,x:!!j.x});});
 const reg=g.roots.filter(t=>!(q.get(t.id)||{}).x),base=num(c.sum);
 const rows=reg.map((t,i)=>({t:t,q:q.get(t.id)||null,role:reg.length===1?'full':(i===0?'adv':(i===reg.length-1?'fin':'mid')),amount:null}));
 const planned=rows.filter(r=>r.role==='adv'||r.role==='mid').reduce((s,r)=>s+(r.q&&r.q.amount!==''?num(r.q.amount):0),0);
 rows.forEach(r=>{
  if(r.role==='fin')r.amount=base?r2(base-planned):null;
  else if(r.role==='full')r.amount=base?base:null;
  else r.amount=(r.q&&r.q.amount!==''&&r.q.amount!==undefined)?num(r.q.amount):null;
  r.paid=!!(r.q&&r.q.paid);r.done=r.t.status==='Готово';
 });
 return rows;
}
function sumsOk(){const r=(state&&state.me)?(state.me.roleReal||state.me.role||''):'';return r==='admin'||r==='manager'||r==='observer';}
function extrasHtml(g,c){
 const gs=g.roots.reduce((m,t)=>String(t.start)<m?String(t.start):m,String(g.roots[0].start)),ge=g.roots.reduce((m,t)=>String(t.end)>m?String(t.end):m,String(g.roots[0].end));
 const p=[];
 if(c.addr)p.push('Адрес: <b>'+E(c.addr)+'</b>');
 if(c.start||c.end)p.push('Срок по договору: <b>'+(ruD(c.start)||'—')+' – '+(ruD(c.end)||'—')+'</b>');
 let pl='План в Ганте: <b>'+ruD(gs)+' – '+ruD(ge)+'</b>';
 if(c.end){const n=days(c.end,ge);pl+=' <span class="'+(n>0?'bad':'ok')+'">('+(n>0?'позже договора на '+n+' дн.':(n<0?'раньше договора на '+(-n)+' дн.':'по договору'))+')</span>';}
 p.push(pl);
 if(c.fact){let f='Фактически завершено: <b>'+ruD(c.fact)+'</b>';if(c.end){const n=days(c.end,c.fact);f+=' <span class="'+(n>0?'bad':'ok')+'">('+(n>0?'просрочка '+n+' дн.':(n<0?'раньше на '+(-n)+' дн.':'в срок'))+')</span>';}p.push(f);}
 let h='<div>'+p.join(' · ')+'</div>';
 if(sumsOk()){
  const rows=payRows(g,c),nx=rows.find(r=>!r.paid&&r.amount!==null&&r.amount!==undefined&&r.amount>0);
  let t;
  if(!rows.length||rows.every(r=>r.amount===null))t='Выплаты: укажите суммы у этапов';
  else if(!nx)t='Все выплаты внесены';
  else if(nx.done)t='К выплате сейчас: <b>'+E(nx.t.title)+' — '+money(nx.amount)+'</b>';
  else t='Ближайшая выплата: <b>'+E(nx.t.title)+' — '+money(nx.amount)+'</b> после завершения этапа (план '+ruD(nx.t.end)+')';
  h+='<div class="fzx-fin">'+t+'</div>';
 }
 return h;
}
function augment(){
 try{
  document.querySelectorAll('.buildtpl').forEach(b=>{if(b.querySelector('[data-buildtpl],[data-smrk]'))b.remove();});
  if(!state||typeof view==='undefined'||view!=='projects'||!projectId||LAST.pid!==projectId)return;
  const bands=document.querySelectorAll('#content .fzg[data-sid]');
  if(!bands.length)return;
  const G=groupsNow(),C=contracts();
  bands.forEach(b=>{
   const g=G.find(x=>x.ids[0]===b.dataset.sid)||G.find(x=>x.ids.indexOf(b.dataset.sid)>=0);
   const c=g&&contractFor(g,C);
   const old=b.querySelector('.fzx');
   if(!c){if(old)old.remove();return;}
   const tb=b.querySelector('.fzg-h b');
   if(tb&&tb.textContent!==c.name)tb.textContent=c.name;
   const h=extrasHtml(g,c),box=b.querySelector('.fzg-b');
   if(!box)return;
   if(old&&old.__h===h)return;
   if(old)old.remove();
   const el=document.createElement('div');
   el.className='fzx';el.innerHTML=h;el.__h=h;
   const m=box.querySelector('.fzg-m');
   if(m)m.after(el);else box.prepend(el);
  });
 }catch(e){}
}
function kick(){clearTimeout(kt);kt=setTimeout(augment,80);}
try{const cn=document.getElementById('content');if(cn)new MutationObserver(kick).observe(cn,{childList:true,subtree:true});}catch(e){}

/* ---------- запись данных ---------- */
async function ordAddId(pid,stageId,pl){
 const r=await sdo(pid,'orderAdd',Object.assign({stageId:stageId,discount:'',partner:'',payDate:'',deliveryDate:'',fileUrl:'',amount:''},pl));
 if(typeof r==='string'&&r.length>8)return r;
 const d=await sgetP(pid);
 const o=(d.orders||[]).filter(x=>alive(x)&&x.stageId===stageId&&x.title===pl.title).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)))[0];
 return o?o.id:'';
}
async function mkContract(pid,name,h,firstStage){
 const title=CT+name.slice(0,150);
 let r=await sdo(pid,'typeAdd',{title:title,partner:h.company});
 let tid=(typeof r==='string'&&r.length>8)?r:'';
 if(!tid){const d=await sgetP(pid);const t=(d.types||[]).filter(x=>alive(x)&&x.title===title).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)))[0];tid=t&&t.id;}
 if(!tid)throw Error('договор не создался');
 r=await sdo(pid,'stageAdd',{typeId:tid,title:'@',deliveryDate:''});
 let sid=(typeof r==='string'&&r.length>8)?r:'';
 if(!sid){const d=await sgetP(pid);const s=(d.stages||[]).find(x=>alive(x)&&x.typeId===tid);sid=s&&s.id;}
 if(!sid)throw Error('не удалось создать служебный раздел');
 const hid=await ordAddId(pid,sid,{title:'@H',note:JSON.stringify({n:h.rep,p:h.phone,g:firstStage,a:h.addr}),amount:h.sum,payDate:h.start,deliveryDate:h.end});
 return {tid:tid,sid:sid,hid:hid};
}
const addQ=(pid,stageId,taskId,amount)=>sdo(pid,'orderAdd',{stageId:stageId,title:'@Q',note:JSON.stringify({t:taskId,x:0,pd:0,pa:''}),amount:amount,discount:'',partner:'',payDate:'',deliveryDate:'',fileUrl:''});
async function mkStage(pid,title,start,end,deps){
 return call('taskCreate',{projectId:pid,parentId:'',section:'build',title:title,start:start,end:end,assigneeId:'',deps:deps||[],lag:0,kind:'stage',calendarEnabled:false});
}
async function uploadFiles(pid,c,fd,fs,say){
 const send=async(key,list,tag)=>{
  for(let i=0;i<list.length;i++){
   const f=list[i],t=tag+', файл '+(i+1)+' из '+list.length+': '+f.name;
   say(t+' — 0%');
   await D.upload(key,f,p=>say(t+' — '+p+'%'));
  }
 };
 if(fd.length&&c.hid)await send('supply:'+pid+'#'+c.hid,fd,'Договор');
 if(fs.length){
  const id=await ordAddId(pid,c.sid,{title:'@F',note:'{}'});
  if(!id)throw Error('не удалось создать раздел для сметы');
  await send('supply:'+pid+'#'+id,fs,'Смета');
 }
}

/* ---------- экран хода работы ---------- */
function progUI(steps){
 const f=$('editform'),n=steps.length,t0=Date.now();
 f.innerHTML='<div class="nbp zbp"><div class="zb-top" id="zb_top"></div><div class="zb-bar"><i id="zb_all"></i></div><small id="zb_time"></small><div class="zb-rows">'+steps.map((s,i)=>'<div class="zb-r '+(s.k||'task')+' wait" id="zb_r'+i+'"><span class="zb-t">'+E(s.t)+'</span><span class="zb-s" id="zb_s'+i+'">ждёт</span></div>').join('')+'</div><div class="zb-msg hidden" id="zb_msg"></div><div class="footer"><button type="button" id="zb_done" data-action="close" class="primary hidden">Закрыть</button></div></div>';
 let done=0,timer=0,cur='';
 const upd=()=>{const e=$('zb_top');if(!e)return;e.textContent=cur||('Выполнено '+done+' из '+n);$('zb_all').style.width=Math.round(done/n*100)+'%';const s=Math.round((Date.now()-t0)/1000);$('zb_time').textContent='Прошло '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+'. Не закрывайте страницу.';};
 timer=setInterval(upd,1000);upd();
 const set=(i,state,txt)=>{const r=$('zb_r'+i),s=$('zb_s'+i);if(!r)return;r.className='zb-r '+(steps[i].k||'task')+' '+state;if(s)s.textContent=txt;if(state==='run'){try{r.scrollIntoView({block:'nearest'});}catch(e){}}};
 return {
  run(i){cur='Сейчас: '+steps[i].t;set(i,'run','сохраняется…');upd();},
  ok(i){done++;cur='';set(i,'ok','готово ✓');upd();},
  err(i,m){done++;cur='';set(i,'err','ошибка');const e=$('zb_msg');if(e){e.textContent=(e.textContent?e.textContent+'\n':'')+m;e.classList.remove('hidden');}upd();},
  skip(i){done++;set(i,'wait','пропущено');upd();},
  text(t){cur=t;upd();},
  end(text,bad){clearInterval(timer);cur=text;upd();const b=$('zb_done');if(b)b.classList.remove('hidden');const t=$('zb_top');if(t&&bad)t.style.color='#c4453d';$('zb_all').style.width='100%';}
 };
}

/* ---------- форма «Строительно-монтажные работы» ---------- */
const rowT=nm=>`<div class='zfr'><div class='zfr-l'></div><div class='zfr-h'><input class='zfr-n' maxlength='200' value='${E(nm)}'><button type='button' class='zfr-x' data-zfr='del' title='Убрать этап'>✕</button></div><div class='formgrid'><label>Начало<input type='date' class='zfr-a'></label><label>Окончание<input type='date' class='zfr-b'></label></div><label>Смета этапа / сумма выплаты, ₽<input class='zfr-s' inputmode='decimal'></label></div>`;
const DUMMY="<div hidden><input id='fz_q'><select id='fz_sec'></select><input id='fz_name'><input id='fz_s1'><input id='fz_s2'><p id='fz_note'></p><input id='fz_co'><input id='fz_rep'><input id='fz_ph'><input id='fz_sum'><input id='fz_d1'><input id='fz_fd' type='file'><input id='fz_fs' type='file'><p id='fz_fdl'></p><p id='fz_fsl'></p><p id='fz_fst'></p></div>";
function hdrBlock(){
 return `<label>Подрядчик (компания)<input id='zf_co' maxlength='150' autocomplete='off'></label><div class='formgrid'><label>Представитель по договору<input id='zf_rep' maxlength='80' autocomplete='off'></label><label>Телефон представителя<input id='zf_ph' type='tel' inputmode='tel' maxlength='40' autocomplete='off'></label></div><label>Адрес объекта работ<input id='zf_ad' maxlength='200' autocomplete='off'></label><label>Сумма договора, ₽<input id='zf_sum' inputmode='decimal'></label>`;
}
function openNew(){
 const stg=(state.tasks||[]).filter(t=>t.projectId===projectId&&!t.parentId&&(state.sections||{})[t.id]==='build').sort(cmp);
 const opt=EXTRA.map(n=>`<option value='${E(n)}'>${E(n)}</option>`).join('');
 const ex=stg.map(t=>`<option value='${E(t.id)}'>${E(t.title)}</option>`).join('');
 const html=`<h2>Строительно-монтажные работы</h2>${DUMMY}<div class='zf-seg'><button type='button' data-zfm='own' class='on'>Свой подрядчик</button><button type='button' data-zfm='tpl'>Шаблон СМР</button></div>
<div id='zf_own'><label>Поиск по разделам<input id='zf_q' type='search' autocomplete='off' placeholder='Начните вводить: лестница, электрика, окна…'></label><label>Раздел из списка<select id='zf_sec'><option value=''>— выберите раздел —</option>${opt}<option value='*'>Свой раздел…</option></select></label><label>Направление (название раздела)<input id='zf_name' maxlength='150'></label>
<label>Или взять уже существующий этап Ганта<select id='zf_ex'><option value=''>— создать новые этапы —</option>${ex}</select></label>
<div class='formgrid'><label>Начало работ<input id='zf_s1' type='date' value='${today()}'></label><label>Окончание работ<input id='zf_s2' type='date' value='${plus(today(),29)}'></label></div>
<div id='zf_rowsbox'><h3>Этапы и оплата</h3><div id='zf_rows'>${rowT('Аванс')}${rowT('Промежуточный этап')}${rowT('Расчёт и приёмка')}</div><div class='zf-bt'><button type='button' id='zf_radd'>+ Промежуточный этап</button><button type='button' id='zf_rsp'>Распределить сроки поровну</button></div><p class='notice'>Этапы создаются в Ганте цепочкой и относятся к одному подрядчику: первый — аванс, последний — расчёт (его сумма считается сама: договор минус остальные выплаты). Оставьте один этап, если оплата одна. Задачи и подзадачи добавляются внутри этапов в Ганте.</p></div></div>
<div id='zf_tpl' class='hidden'><label>Шаблон<select id='zf_tsel'>${TPLS.map(t=>`<option value='${t[0]}'>${E(t[1])}</option>`).join('')}</select></label><label>Название подрядчика / направления<input id='zf_tname' maxlength='150' value='${E(TPLS[0][1])}'></label><label>Дата начала работ<input id='zf_tstart' type='date' value='${today()}'></label><label class='check'><input type='checkbox' id='zf_ttasks' checked><span>Добавить задачи этапов (иначе только этапы)</span></label><div id='zf_tst'></div><p class='notice'>Этапы шаблона связаны зависимостями, поэтому это один подрядчик: первый этап — аванс, последний — расчёт. Смету этапа можно ввести сейчас или позже. Шапку подрядчика можно заполнить сразу или оставить пустой.</p></div>
<h3>Шапка подрядчика</h3>${hdrBlock()}
<label>Договор: файлы с устройства (можно несколько)<input id='zf_fd' type='file' multiple></label><label>Смета: файлы с устройства (можно несколько)<input id='zf_fs' type='file' multiple></label><p class='notice'>Файлы загрузятся после сохранения. Позже их можно догрузить и удалить кнопками «Договор» и «Смета» в шапке раздела.</p>`;
 let mode='own';
 oShow.call(null,html,async()=>{await (mode==='own'?submitOwn:submitTpl)();});
 setupNew(m=>{mode=m;});
}
function setupNew(setMode){
 const rb=$('zf_rows'),form=$('editform');
 const rowsEl=()=>[...rb.querySelectorAll('.zfr')];
 const relabel=()=>{
  const r=rowsEl(),n=r.length;
  r.forEach((e,i)=>{
   const last=i===n-1;
   e.querySelector('.zfr-l').textContent=n===1?'Оплата':(i===0?'Аванс':(last?'Расчёт и приёмка (сумма считается сама)':'Промежуточный платёж'));
   const s=e.querySelector('.zfr-s');
   s.disabled=last&&n>1;
   s.placeholder=(last&&n>1)?'остаток договора':'';
   if(last&&n>1)s.value='';
   e.querySelector('[data-zfr="del"]').style.display=n>1?'':'none';
  });
 };
 const spread=()=>{
  const s1=$('zf_s1').value,s2=$('zf_s2').value;
  if(!s1||!s2||s2<s1)return;
  const r=rowsEl(),n=r.length,total=days(s1,s2)+1,seg=Math.max(1,Math.floor(total/n));
  r.forEach((e,i)=>{
   if(e.dataset.man)return;
   e.querySelector('.zfr-a').value=plus(s1,Math.min(i*seg,total-1));
   e.querySelector('.zfr-b').value=i===n-1?s2:plus(s1,Math.min((i+1)*seg-1,total-1));
  });
 };
 const tplOps=()=>{const t=TPLS.find(x=>x[0]===$('zf_tsel').value)||TPLS[0],f=window[t[2]];return typeof f==='function'?f($('zf_tstart').value||today(),null):[];};
 const drawTpl=()=>{
  const ops=tplOps(),sts=ops.filter(o=>o.kind==='stage');
  $('zf_tst').innerHTML=sts.map(s=>{const n=ops.filter(o=>o.parent===s.key).length;return `<div class='zft'><label class='check'><input type='checkbox' data-zst='${E(s.key)}' checked><span><b>${E(s.title)}</b> <small>${n} задач · ${ruD(s.start)} – ${ruD(s.end)}</small></span></label><input class='zft-c' data-zc='${E(s.key)}' inputmode='decimal' placeholder='Смета, ₽ (или позже)'></div>`;}).join('')||'<p class="notice">Шаблон не загружен, обновите страницу.</p>';
 };
 setMode('own');
 form.addEventListener('click',e=>{
  const m=e.target.closest?e.target.closest('[data-zfm]'):null;
  if(m){
   const v=m.dataset.zfm;setMode(v);
   form.querySelectorAll('[data-zfm]').forEach(b=>b.classList.toggle('on',b.dataset.zfm===v));
   $('zf_own').classList.toggle('hidden',v!=='own');$('zf_tpl').classList.toggle('hidden',v!=='tpl');
   if(v==='tpl'&&!$('zf_tst').children.length)drawTpl();
   return;
  }
  const x=e.target.closest?e.target.closest('[data-zfr="del"]'):null;
  if(x&&rowsEl().length>1){x.closest('.zfr').remove();relabel();spread();}
 });
 $('zf_radd').onclick=()=>{const r=rowsEl(),d=document.createElement('div');d.innerHTML=rowT('Промежуточный этап');r[r.length-1].before(d.firstChild);relabel();spread();};
 $('zf_rsp').onclick=()=>{rowsEl().forEach(e=>{delete e.dataset.man;});spread();};
 rb.addEventListener('input',e=>{if(e.target.classList&&(e.target.classList.contains('zfr-a')||e.target.classList.contains('zfr-b')))e.target.closest('.zfr').dataset.man='1';});
 form.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.type!=='file'&&e.target.type!=='search')e.preventDefault();});
 $('zf_s1').addEventListener('change',()=>{const a=$('zf_s1').value;if(a&&$('zf_s2').value<a)$('zf_s2').value=plus(a,29);spread();});
 $('zf_s2').addEventListener('change',spread);
 $('zf_ex').addEventListener('change',()=>{
  const v=$('zf_ex').value;
  $('zf_rowsbox').classList.toggle('hidden',!!v);
  if(v){const t=(state.tasks||[]).find(x=>x.id===v);if(t&&!$('zf_name').value.trim())$('zf_name').value=String(t.title).replace(/^[0-9. )]+/,'').trim();}
 });
 const sel=$('zf_sec'),q=$('zf_q'),master=sel.innerHTML;
 const mm=document.createElement('select');mm.innerHTML=master;
 const filt=()=>{
  const tk=nz(q.value).trim().split(' ').filter(Boolean);
  const opts=[...mm.options].filter(o=>o.value&&o.value!=='*'&&tk.every(t=>nz(o.textContent).indexOf(t)>=0));
  sel.innerHTML='<option value="">'+(tk.length?('— найдено: '+opts.length+' —'):'— выберите раздел —')+'</option>'+opts.map(o=>'<option value="'+E(o.value)+'">'+E(o.textContent)+'</option>').join('')+'<option value="*">Свой раздел…</option>';
  sel.size=tk.length?Math.min(10,opts.length+3):1;
 };
 q.addEventListener('input',filt);
 sel.addEventListener('change',()=>{
  const v=sel.value;sel.size=1;
  if(!v)return;
  if(v==='*'){$('zf_name').value='';$('zf_name').focus();return;}
  $('zf_name').value=v;
 });
 $('zf_tsel').addEventListener('change',()=>{const t=TPLS.find(x=>x[0]===$('zf_tsel').value);if(t)$('zf_tname').value=t[1];drawTpl();});
 $('zf_tstart').addEventListener('change',drawTpl);
 relabel();spread();
}
function readHdr(){
 return {company:$('zf_co').value.trim(),rep:$('zf_rep').value.trim().slice(0,80),phone:$('zf_ph').value.trim().slice(0,40),addr:$('zf_ad').value.trim().slice(0,200),sum:norm($('zf_sum').value),start:'',end:''};
}
function readFiles(){return {fd:[...($('zf_fd').files||[])],fs:[...($('zf_fs').files||[])]};}
function stepper(ui){
 let si=0;const errs=[];
 const step=async(fn,label)=>{const i=si++;ui.run(i);try{const r=await fn();ui.ok(i);return {ok:true,v:r};}catch(e){const m=label+': '+msg(e);ui.err(i,m);errs.push(m);return {ok:false};}};
 return {step:step,errs:errs,skip:n=>{for(let k=0;k<n;k++)ui.skip(si++);},get at(){return si;}};
}
async function submitOwn(){
 const pid=projectId,name=$('zf_name').value.trim();
 if(!name)throw Error('Укажите направление (название раздела)');
 const h=readHdr(),files=readFiles(),exId=$('zf_ex').value;
 let rows=[],s1='',s2='';
 if(exId){
  const t=(state.tasks||[]).find(x=>x.id===exId);
  if(!t)throw Error('Этап не найден, обновите страницу');
  s1=t.start;s2=t.end;
 }else{
  rows=[...document.querySelectorAll('#zf_rows .zfr')].map((e,i,a)=>({n:e.querySelector('.zfr-n').value.trim(),a:e.querySelector('.zfr-a').value,b:e.querySelector('.zfr-b').value,s:norm(e.querySelector('.zfr-s').value),last:i===a.length-1&&a.length>1})).filter(r=>r.n);
  if(!rows.length)throw Error('Добавьте хотя бы один этап');
  rows.forEach(r=>{if(!r.a||!r.b||r.b<r.a)throw Error('Проверьте сроки этапа «'+r.n+'»: укажите начало и окончание');});
  s1=rows.map(r=>r.a).reduce((a,b)=>b<a?b:a);s2=rows.map(r=>r.b).reduce((a,b)=>b>a?b:a);
  const planned=rows.filter(r=>!r.last).reduce((s,r)=>s+num(r.s),0),base=num(h.sum);
  if(base&&planned>base&&!confirm('Сумма выплат ('+money(planned)+') больше суммы договора ('+money(base)+'). Продолжить?'))return;
 }
 h.start=s1;h.end=s2;
 const hasF=files.fd.length||files.fs.length,nPay=rows.filter(r=>r.s&&!r.last).length;
 const steps=[];
 if(!exId)steps.push({t:'Этап «'+rows[0].n+'» в Ганте',k:'stage'});
 steps.push({t:'Шапка подрядчика «'+name+'»',k:'stage'});
 for(let i=1;i<rows.length;i++)steps.push({t:'Этап «'+rows[i].n+'» в Ганте',k:'stage'});
 if(nPay)steps.push({t:'Суммы выплат ('+nPay+')',k:'task'});
 if(hasF)steps.push({t:'Файлы договора и сметы',k:'task'});
 steps.push({t:'Обновление экрана',k:'task'});
 const ui=progUI(steps),S=stepper(ui),ids=[];
 let firstId=exId,c=null;
 if(!exId){
  const r0=await S.step(async()=>{const id=await mkStage(pid,rows[0].n,rows[0].a,rows[0].b,[]);ids.push(id);firstId=id;},'этап «'+rows[0].n+'»');
  if(!r0.ok){S.skip(steps.length-1);ui.end('Раздел не создан: '+S.errs.join('; '),true);return;}
 }
 const rc=await S.step(async()=>{c=await mkContract(pid,name,h,firstId);},'шапка подрядчика');
 let stop=false;
 for(let i=1;i<rows.length;i++){
  if(stop){S.skip(1);continue;}
  const r=await S.step(async()=>{ids.push(await mkStage(pid,rows[i].n,rows[i].a,rows[i].b,[ids[i-1]]));},'этап «'+rows[i].n+'»');
  if(!r.ok)stop=true;
 }
 if(nPay)await S.step(async()=>{
  if(!c)throw Error('нет шапки подрядчика, суммы не записаны');
  for(let i=0;i<ids.length;i++){if(rows[i]&&rows[i].s&&!rows[i].last)await addQ(pid,c.sid,ids[i],rows[i].s);}
 },'суммы выплат');
 if(hasF)await S.step(async()=>{
  if(!c)throw Error('нет шапки подрядчика, файлы не загружены');
  await uploadFiles(pid,c,files.fd,files.fs,t=>ui.text(t));
 },'файлы');
 await S.step(()=>refreshAll(pid),'обновление экрана');
 ui.end(S.errs.length?('Создано с замечаниями. Недостающее можно добавить в шапке раздела и кнопкой «+ Этап».'):'Готово: раздел, шапка, этапы и выплаты созданы.',S.errs.length>0);
}
async function submitTpl(){
 const pid=projectId,t=TPLS.find(x=>x[0]===$('zf_tsel').value)||TPLS[0],plan=window[t[2]];
 if(typeof plan!=='function')throw Error('Шаблон не загружен, обновите страницу');
 const name=$('zf_tname').value.trim();
 if(!name)throw Error('Укажите название подрядчика');
 const start=$('zf_tstart').value;
 if(!start)throw Error('Укажите дату начала');
 const ops0=plan(start,null),picked=new Set([...document.querySelectorAll('#zf_tst [data-zst]:checked')].map(i=>i.dataset.zst));
 if(!picked.size)throw Error('Выберите хотя бы один этап шаблона');
 const withTasks=$('zf_ttasks').checked;
 let ops;
 if(withTasks){
  const sel=new Set(ops0.filter(o=>o.kind==='task'&&picked.has(o.parent)).map(o=>o.key));
  ops=plan(start,sel);
 }else{
  ops=ops0.filter(o=>o.kind==='stage'&&picked.has(o.key)).map(o=>Object.assign({},o,{deps:o.deps.filter(k=>picked.has(k))}));
 }
 const costs={};
 document.querySelectorAll('#zf_tst [data-zc]').forEach(i=>{const v=norm(i.value);if(v!=='')costs[i.dataset.zc]=v;});
 const h=readHdr(),files=readFiles();
 const stOps=ops.filter(o=>o.kind==='stage').sort((a,b)=>String(a.start).localeCompare(String(b.start)));
 if(!stOps.length)throw Error('Нет этапов для создания');
 h.start=stOps[0].start;h.end=stOps.reduce((m,o)=>String(o.end)>m?String(o.end):m,'');
 if(h.sum===''){const tot=Object.keys(costs).filter(k=>picked.has(k)).reduce((s,k)=>s+num(costs[k]),0);if(tot)h.sum=String(r2(tot));}
 const hasF=files.fd.length||files.fs.length,payKeys=stOps.slice(0,-1).map(o=>o.key).filter(k=>costs[k]);
 const steps=[];
 ops.forEach(o=>{
  steps.push({t:(o.kind==='stage'?'Этап «':'Задача «')+o.title+'»',k:o.kind==='stage'?'stage':'task'});
  if(o.key===stOps[0].key)steps.push({t:'Шапка подрядчика «'+name+'»',k:'stage'});
 });
 if(payKeys.length)steps.push({t:'Сметы этапов ('+payKeys.length+')',k:'task'});
 if(hasF)steps.push({t:'Файлы договора и сметы',k:'task'});
 steps.push({t:'Обновление экрана',k:'task'});
 const ui=progUI(steps),S=stepper(ui),ids=new Map();
 let c=null,broke=false;
 for(const x of ops){
  if(broke){S.skip(x.key===stOps[0].key?2:1);continue;}
  const r=await S.step(async()=>{
   const id=await call('taskCreate',{projectId:pid,parentId:x.parent?ids.get(x.parent):'',section:'build',title:x.title,start:x.start,end:x.end,assigneeId:'',deps:x.deps.map(k=>ids.get(k)).filter(Boolean),lag:x.lag||0,kind:x.kind,calendarEnabled:false,note:x.note||'',isFixedDuration:!!x.fixed});
   ids.set(x.key,id);
  },'«'+x.title+'»');
  if(!r.ok){broke=true;if(x.key===stOps[0].key)S.skip(1);continue;}
  if(x.key===stOps[0].key)await S.step(async()=>{c=await mkContract(pid,name,h,ids.get(x.key));},'шапка подрядчика');
 }
 if(payKeys.length)await S.step(async()=>{
  if(!c)throw Error('нет шапки подрядчика, сметы не записаны');
  for(const key of payKeys){if(ids.get(key))await addQ(pid,c.sid,ids.get(key),costs[key]);}
 },'сметы этапов');
 if(hasF)await S.step(async()=>{
  if(!c)throw Error('нет шапки подрядчика, файлы не загружены');
  await uploadFiles(pid,c,files.fd,files.fs,t=>ui.text(t));
 },'файлы');
 await S.step(()=>refreshAll(pid),'обновление экрана');
 ui.end(S.errs.length?'Создано с замечаниями. Недостающее можно добавить в шапке раздела и кнопкой «+ Этап».':'Готово: этапы, шапка и сметы созданы.',S.errs.length>0);
}

/* ---------- шапка: дополнительные поля при редактировании ---------- */
function extraFields(c,name){
 return `<label>Направление (название раздела)<input id='zf_hname' maxlength='150' value='${E(name||'')}'></label><label>Адрес объекта работ<input id='zf_had' maxlength='200' value='${E(c?c.addr:'')}'></label><div class='formgrid'><label>Дата окончания по договору<input id='zf_hend' type='date' value='${E(c?c.end:'')}'></label><label>Фактическая дата окончания<input id='zf_hact' type='date' value='${E(c?c.fact:'')}'></label></div>`;
}
async function saveExtras(sid,ex){
 const pid=projectId;
 try{await fzr();}catch(e){}
 setLast(pid,await sgetP(pid));
 const g=groupOf(sid),c=contractFor(g);
 if(!c)throw Error('договор не найден');
 const name=ex.name.trim();
 if(name&&name!==c.name)await sdo(pid,'typeEdit',{id:c.t.id,title:CT+name.slice(0,150),partner:c.company});
 const o=c.H,j=Object.assign({},c.j,{a:ex.addr.trim().slice(0,200),f:ex.act});
 await sdo(pid,'orderEdit',{id:o.id,title:o.title,note:JSON.stringify(j),amount:o.amount||'',discount:o.discount||'',partner:o.partner||'',payDate:o.payDate||'',deliveryDate:ex.end,fileUrl:o.fileUrl||''});
 await refreshAll(pid);
}
function openAdd(sid){
 const g=groupOf(sid);
 if(!g){toast('Раздел не найден, обновите страницу');return;}
 const last=g.roots[g.roots.length-1],c=contractFor(g);
 const s=plus(last.end,1);
 oShow.call(null,`<h2>Новый этап подрядчика</h2><p class='notice'>${E(c?c.name:last.title)}. Этап встанет после «${E(last.title)}» и войдёт в оплату: прежний последний этап станет промежуточным.</p><label>Название этапа<input id='za_n' maxlength='200' value='Расчёт и приёмка'></label><div class='formgrid'><label>Начало<input id='za_a' type='date' value='${s}'></label><label>Окончание<input id='za_b' type='date' value='${plus(s,6)}'></label></div><label>Смета этапа / сумма выплаты, ₽<input id='za_s' inputmode='decimal'></label><p class='notice'>Если этап последний, его сумма считается сама (договор минус остальные выплаты) и поле можно не заполнять.</p>`,async()=>{
  const n=$('za_n').value.trim(),a=$('za_a').value,b=$('za_b').value,sum=norm($('za_s').value);
  if(!n)throw Error('Укажите название этапа');
  if(!a||!b||b<a)throw Error('Проверьте сроки этапа');
  const id=await mkStage(projectId,n,a,b,[last.id]);
  const errs=[];
  if(sum&&c){try{await addQ(projectId,c.H.stageId,id,sum);}catch(e){errs.push('сумма этапа: '+msg(e));}}
  try{$('dialog').close();}catch(e){}
  await refreshAll(projectId);
  if(errs.length)throw Error('Этап создан, но '+errs.join('; '));
 });
}

/* ---------- выплата этапа: сумма, оплачено, подтверждение ---------- */
async function openPay(tid){
 const pid=projectId;
 if(!canEditRole()){toast('Выплаты вносят руководитель и менеджер');return;}
 try{await fzr();}catch(e){}
 setLast(pid,await sgetP(pid));
 const g=groupOf(tid),c=contractFor(g);
 if(!c){toast('Сначала заполните шапку подрядчика: кнопка «✎ Данные» в шапке раздела');return;}
 const rows=payRows(g,c),r=rows.find(x=>x.t.id===tid);
 if(!r){toast('Этап не найден в оплате');return;}
 const qo=LAST.orders.find(o=>alive(o)&&o.title==='@Q'&&o.stageId===c.H.stageId&&jp(o.note).t===tid)||null,j=qo?jp(qo.note):{};
 const key=qo?'supply:'+pid+'#'+qo.id:'';
 let files=[];
 if(qo){try{const r0=await call('fileList',{taskId:key});files=(r0&&r0.files)||[];}catch(e){}}
 const RN={adv:'Аванс',mid:'Промежуточный платёж',fin:'Расчёт',full:'Оплата'};
 const manual=r.role==='adv'||r.role==='mid';
 const info=manual?'Сумма этой выплаты задаётся вручную.':('Сумма считается сама: '+(r.role==='full'?'вся сумма договора':'договор минус остальные выплаты')+(r.amount!==null?' — сейчас '+money(r.amount):' — укажите сумму договора в «✎ Данные»')+'.');
 const fl=files.map(f=>`<div class='zpf' data-zpf='${E(f.id)}'><span>${E(f.name)}</span><button type='button' class='danger' data-zpdel='${E(f.id)}'>Удалить</button></div>`).join('');
 oShow.call(null,`<h2>Выплата: ${E(r.t.title)}</h2><p class='notice'>${E(c.name)} · ${RN[r.role]}. ${info}</p>${manual?`<label>Сумма выплаты, ₽<input id='zp_a' inputmode='decimal' value='${E(qo&&qo.amount?qo.amount:'')}'></label>`:''}<label class='check'><input type='checkbox' id='zp_paid' ${j.pd?'checked':''} ${r.done||j.pd?'':'disabled'}><span>Оплачено</span></label>${r.done||j.pd?'':`<p class='notice'>Оплатить можно после того, как этап отмечен выполненным (статус «Готово»).</p>`}<label>Дата оплаты<input id='zp_pd' type='date' value='${E(j.pa||today())}'></label><h3>Подтверждение оплаты</h3><div id='zp_fl'>${fl||`<p class='notice'>Файлов пока нет.</p>`}</div><label>Добавить файлы подтверждения<input id='zp_f' type='file' multiple></label>`,async()=>{
  const amount=manual?norm($('zp_a').value):null;
  const paid=!!$('zp_paid').checked&&!$('zp_paid').disabled,pdate=$('zp_pd').value||today();
  const add=[...($('zp_f').files||[])];
  const note=JSON.stringify(Object.assign({},j,{t:tid,x:j.x?1:0,pd:paid?1:0,pa:paid?pdate:''}));
  let id=qo?qo.id:'';
  if(qo)await sdo(pid,'orderEdit',{id:qo.id,title:qo.title,note:note,amount:amount===null?(qo.amount||''):amount,discount:qo.discount||'',partner:qo.partner||'',payDate:qo.payDate||'',deliveryDate:qo.deliveryDate||'',fileUrl:qo.fileUrl||''});
  else id=await ordAddId(pid,c.H.stageId,{title:'@Q',note:note,amount:amount===null?'':amount});
  if(add.length){
   if(!id)throw Error('не удалось создать запись выплаты для файлов');
   for(let i=0;i<add.length;i++){const f=add[i];toast('Подтверждение, файл '+(i+1)+' из '+add.length+': '+f.name);await D.upload('supply:'+pid+'#'+id,f,p=>{});}
  }
  try{$('dialog').close();}catch(e){}
  await refreshAll(pid);
 });
 const box=$('zp_fl');
 if(box)box.addEventListener('click',async e=>{
  const b=e.target.closest?e.target.closest('[data-zpdel]'):null;
  if(!b)return;
  if(!confirm('Удалить файл?'))return;
  try{await call('fileDelete',{taskId:key,id:b.dataset.zpdel});const row=box.querySelector('[data-zpf="'+b.dataset.zpdel+'"]');if(row)row.remove();}
  catch(err){toast('Не удалось удалить: '+msg(err));}
 });
}

document.addEventListener('click',e=>{
 const q=e.target&&e.target.closest?e.target.closest('[data-fzq]'):null;
 if(q){e.stopImmediatePropagation();e.preventDefault();openPay(q.dataset.fzq).catch(err=>toast('Не удалось открыть выплату: '+msg(err)));return;}
 const b=e.target&&e.target.closest?e.target.closest('[data-fzs][data-sid]'):null;
 if(!b)return;
 lastSid=b.dataset.sid;
 if(b.dataset.fzs==='add'){e.stopImmediatePropagation();e.preventDefault();openAdd(b.dataset.sid);}
},true);

showForm=function(html,fn){
 if(typeof html==='string'&&typeof fn==='function'){
  if(html.indexOf("id='fz_sec'")>=0&&html.indexOf("id='fz_name'")>=0&&html.indexOf('zf_own')<0){
   try{openNew();return;}catch(e){toast('Не удалось открыть форму: '+msg(e));return;}
  }
  if(html.indexOf("id='fz_co'")>=0&&html.indexOf("id='fz_sec'")<0&&html.indexOf('zf_')<0){
   const sid=lastSid,g=sid?groupOf(sid):null,c=g?contractFor(g):null;
   const block=extraFields(c,c?c.name:(g?g.roots[0].title:''));
   const m=html.indexOf("id='fz_d1'");
   let at=-1;
   if(m>=0){at=html.indexOf('</div>',m);if(at>=0)at+=6;}
   html=at>=0?html.slice(0,at)+block+html.slice(at):html+block;
   const wrapped=async function(){
    const ex={name:($('zf_hname')||{}).value||'',addr:($('zf_had')||{}).value||'',end:($('zf_hend')||{}).value||'',act:($('zf_hact')||{}).value||''};
    const r=await fn.apply(this,arguments);
    try{await saveExtras(sid,ex);}catch(err){toast('Основные данные сохранены, но адрес, сроки или название не записались: '+msg(err));}
    return r;
   };
   return oShow.call(this,html,wrapped);
  }
 }
 return oShow.apply(this,arguments);
};
const oRender=render;
render=function(){const r=oRender.apply(this,arguments);kick();return r;};
})();
