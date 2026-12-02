'use strict';
/* Дополнение к smrfin.js: 1) поиск по списку разделов «Строительно-монтажные работы»; 2) загрузка файлов договора и сметы (несколько файлов за раз, просмотр и удаление позже).
   Файлы хранятся тем же способом, что и файлы комплектации (ключ supply:<объект>#<запись>). smrfin.js не меняется. */
(function(){
if(typeof document==='undefined'||typeof showForm==='undefined'||!window.DIO)return;
const D=window.DIO,E=esc,oF=D.fcall;
const st=document.createElement('style');
st.textContent='.fzf-row{border:1px solid var(--line);border-radius:10px;padding:8px 10px;margin:6px 0;display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center}.fzf-row .fn{flex:1 1 180px;min-width:0;overflow-wrap:anywhere}.fzf-row button,.fzf-row a{min-height:36px;padding:5px 10px}.fz-ca [data-fzf]{min-height:32px;padding:3px 10px}#fz_secq{margin-bottom:4px}#fzf_view{margin:10px 0;border:1px solid var(--line);border-radius:10px;padding:8px}#fzf_view img{max-width:100%;max-height:70dvh;display:block;margin:6px auto}#fzf_view iframe{width:100%;height:65dvh;border:0}';
document.head.appendChild(st);
const p2=n=>String(n).padStart(2,'0');
const fmtSize=n=>{n=Number(n)||0;if(n<1024)return n+' Б';if(n<1048576)return (n/1024).toFixed(1).replace('.',',')+' КБ';if(n<1073741824)return (n/1048576).toFixed(1).replace('.',',')+' МБ';return (n/1073741824).toFixed(2).replace('.',',')+' ГБ';};
const fmtAt=s=>{const d=new Date(s);return isNaN(d)?'':p2(d.getDate())+'.'+p2(d.getMonth()+1)+' '+p2(d.getHours())+':'+p2(d.getMinutes());};
const nz=s=>String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[\u00a0\u202f\s]+/g,' ');
const alive=x=>x&&x.deleted!=='true'&&x.deleted!==true;
const meR=()=>(state&&state.me)?(state.me.roleReal||state.me.role||''):'';
const pidNow=()=>(typeof projectId!=='undefined')?projectId:'';
const G={pid:'',types:[],stages:[],orders:[],counts:{},at:0,busy:false,forced:0};
let PD=[],PS=[],fzT='',files=[],busy=false,shared=false;
function go(u){const a=document.createElement('a');a.href=u;a.rel='noopener noreferrer';document.body.appendChild(a);a.click();a.remove();}
function stageOf(tid){return G.stages.find(s=>s.typeId===tid&&alive(s));}
function ord(tid,title){const s=stageOf(tid);return s?G.orders.find(o=>o.stageId===s.id&&o.title===title&&alive(o)):null;}
function accList(){
 const t=G.types.find(x=>x.title==='@дог-доступ'&&alive(x));
 if(!t)return [];
 const o=ord(t.id,'@C');
 try{const j=JSON.parse((o&&o.note)||'{}');return Array.isArray(j.f)?j.f:[];}catch(e){return [];}
}
function fileOk(){
 const r=meR();
 if(r==='admin'||r==='manager'||r==='observer')return true;
 if(r==='foreman')return accList().indexOf(state.me.id)>=0;
 return false;
}
function keyOf(cid,k){
 const o=ord(cid,k==='d'?'@H':'@F');
 return o?('supply:'+G.pid+'#'+o.id):'';
}
async function gload(force){
 const p=pidNow();
 if(!p||G.busy)return;
 if(!force&&G.pid===p&&Date.now()-G.at<60000)return;
 G.busy=true;
 try{
  const d=await oF.call(D,'supplyGet',{projectId:p},60000);
  let c={};
  try{c=(await oF.call(D,'fileCountsSupply',{projectId:p},40000))||{};}catch(e){}
  G.pid=p;G.types=d.types||[];G.stages=d.stages||[];G.orders=d.orders||[];G.counts=c;
 }catch(e){}
 finally{G.busy=false;G.at=Date.now();}
 decorate();
}
function decorate(){
 if(!state||!state.me)return;
 const cards=document.querySelectorAll('#finbox .fz-c,.fzg .fz-c');
 if(!cards.length)return;
 if(G.pid!==pidNow()){gload(false);return;}
 if(!fileOk())return;
 let miss=false;
 cards.forEach(c=>{
  const t=c.querySelector('[data-fz="toggle"]');
  if(!t)return;
  const cid=t.dataset.cid,ca=t.parentElement;
  if(!ord(cid,'@H'))miss=true;
  [['d','Договор'],['s','Смета']].forEach(x=>{
   const k=x[0],kk=keyOf(cid,k),n=kk?(G.counts[kk]||0):0,txt='📎 '+x[1]+(n?' ('+n+')':'');
   let b=ca.querySelector('[data-fzf="'+k+'"]');
   if(!b){b=document.createElement('button');b.type='button';b.dataset.fzf=k;b.dataset.cid=cid;ca.insertBefore(b,t);}
   if(b.textContent!==txt)b.textContent=txt;
  });
 });
 if(miss&&Date.now()-G.forced>8000){G.forced=Date.now();gload(true);}
}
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
const msg=t=>{const e=document.getElementById('fzf_state');if(e)e.textContent=t;};
async function refresh(){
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
  G.counts[fzT]=files.length;
  decorate();
 }catch(e){box.innerHTML=`<p class='error'>${E(e.message||String(e))}</p>`;}
}
async function mkF(pid,stageId){
 await oF.call(D,'supplyDo',{op:'orderAdd',projectId:pid,stageId:stageId,title:'@F',note:'{}',amount:'',discount:'',partner:'',payDate:'',deliveryDate:'',fileUrl:''},60000);
}
async function openFiles(cid,k){
 if(G.pid!==pidNow()||!ord(cid,'@H'))await gload(true);
 const H=ord(cid,'@H');
 if(!H){toast('Сначала сохраните шапку договора');return;}
 if(k==='s'&&!ord(cid,'@F')){
  try{await mkF(G.pid,H.stageId);await gload(true);}catch(e){toast(e.message||String(e));return;}
 }
 const key=keyOf(cid,k);
 if(!key){toast('Не удалось открыть файлы, обновите страницу');return;}
 const ty=G.types.find(t=>t.id===cid),nm=ty?String(ty.title).slice(5):'';
 fzT=key;files=[];busy=false;
 showForm(`<h2>${k==='d'?'Договор':'Смета'}: файлы</h2><p class='notice'>${E(nm)}</p><div id='fzf_list'><p class='notice'>Загрузка…</p></div><div id='fzf_view' class='hidden'></div><p class='notice' id='fzf_state'></p><div id='fzf_add'></div>`,async()=>{});
 const ft=document.getElementById('editform').querySelector('.footer');
 if(ft)ft.innerHTML=`<button type='button' data-action='close'>Закрыть</button>`;
 refresh();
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
function enhance(){
 const sel=document.getElementById('fz_sec');
 if(!sel||sel.dataset.fzs)return;
 sel.dataset.fzs='1';
 const master=document.createElement('select');
 master.innerHTML=sel.innerHTML;
 const lab=sel.closest('label');
 if(!lab)return;
 const w=document.createElement('label');
 w.innerHTML="Поиск по разделам<input id='fz_secq' type='search' autocomplete='off' placeholder='Начните вводить: лестница, электрика, окна…'>";
 lab.before(w);
 const q=w.querySelector('input');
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
 q.addEventListener('input',build);
 q.addEventListener('keydown',e=>{
  if(e.key!=='Enter')return;
  e.preventDefault();
  const o=[].find.call(sel.options,x=>x.value&&x.value!=='n:');
  if(o){sel.value=o.value;sel.dispatchEvent(new Event('change'));}
 });
 sel.addEventListener('change',()=>{sel.size=1;});
}
function injectFiles(){
 const d2=document.getElementById('fz_d2');
 if(!d2||document.getElementById('fz_fd'))return;
 const g=d2.closest('.formgrid');
 if(!g)return;
 PD=[];PS=[];
 g.insertAdjacentHTML('afterend',"<label>Договор: файлы с устройства (можно выбирать несколько раз, всё добавится)<input id='fz_fd' type='file' multiple></label><p class='notice' id='fz_fdl'></p><label>Смета: файлы с устройства (можно несколько)<input id='fz_fs' type='file' multiple></label><p class='notice' id='fz_fsl'></p><p class='notice' id='fz_fst'>Файлы загрузятся после сохранения шапки. Лишнее позже можно посмотреть и удалить кнопками «Договор» и «Смета» у договора.</p>");
}
function pendTxt(id,list){
 const e=document.getElementById(id);
 if(e)e.textContent=list.length?'Будут загружены ('+list.length+'): '+list.map(f=>f.name).join(', '):'';
}
function addPend(arr,files2){
 files2.forEach(f=>{if(!arr.some(x=>x.name===f.name&&x.size===f.size))arr.push(f);});
 return arr;
}
async function uploadPending(params,r){
 const pd=PD.slice(),ps=PS.slice();
 PD=[];PS=[];
 const pid=params.projectId||G.pid||pidNow();
 const say=t=>{const e=document.getElementById('fz_fst');if(e)e.textContent=t;};
 const d=await oF.call(D,'supplyGet',{projectId:pid},60000);
 const hid=params.op==='orderEdit'?String(params.id||''):(typeof r==='string'?r:(r&&r.id?String(r.id):''));
 let H=(d.orders||[]).find(o=>o.id===hid&&o.title==='@H');
 if(!H){const l=(d.orders||[]).filter(o=>o.stageId===params.stageId&&o.title==='@H');H=l[l.length-1];}
 if(!H)throw Error('не найдена шапка договора');
 const send=async(key,list,tag)=>{
  for(let i=0;i<list.length;i++){
   const f=list[i],t=tag+', файл '+(i+1)+' из '+list.length+': '+f.name;
   say(t+' — 0%');
   await D.upload(key,f,p=>say(t+' — '+p+'%'));
  }
 };
 if(pd.length)await send('supply:'+pid+'#'+H.id,pd,'Договор');
 if(ps.length){
  let F=(d.orders||[]).find(o=>o.stageId===H.stageId&&o.title==='@F'&&alive(o));
  if(!F){
   await mkF(pid,H.stageId);
   const d2=await oF.call(D,'supplyGet',{projectId:pid},60000),l=(d2.orders||[]).filter(o=>o.stageId===H.stageId&&o.title==='@F');
   F=l[l.length-1];
  }
  if(!F)throw Error('не удалось создать раздел для сметы');
  await send('supply:'+pid+'#'+F.id,ps,'Смета');
 }
 say('');
 G.at=0;
 gload(true);
}
D.fcall=async function(name,params){
 const r=await oF.apply(this,arguments);
 if(name==='supplyDo'&&params&&params.title==='@H'&&(params.op==='orderAdd'||params.op==='orderEdit')&&(PD.length||PS.length)){
  try{await uploadPending(params,r);}
  catch(err){toast('Договор сохранён, но файл не загрузился: '+(err.message||String(err))+'. Загрузить его можно кнопками «Договор» и «Смета» у договора.');}
 }
 return r;
};
document.addEventListener('click',async e=>{
 const t=e.target;
 if(!t||!t.closest)return;
 const o=t.closest('[data-fzf]');
 if(o){openFiles(o.dataset.cid,o.dataset.fzf);return;}
 const b=t.closest('[data-fza]');
 if(!b)return;
 const act=b.dataset.fza;
 if(act==='close'){closeView();return;}
 const f=files.find(x=>x.id===b.dataset.fid);
 if(!f||busy)return;
 if(act==='view'){viewFile(f);return;}
 busy=true;
 try{
  if(act==='dl')await download(f);
  else if(act==='del'){
   if(!confirm('Удалить файл «'+f.name+'»?'))return;
   await D.fcall('fileDelete',{taskId:fzT,id:f.id},60000);
   closeView();
   await refresh();
  }
 }catch(err){msg('');toast(err.message||String(err));}
 finally{busy=false;}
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
   await refresh();
  }
  msg('Готово');
 }catch(err){msg('');toast(err.message||String(err));await refresh();}
 finally{busy=false;}
});
const dlg=document.getElementById('dialog');
if(dlg)dlg.addEventListener('close',()=>{fzT='';busy=false;PD=[];PS=[];closeView();});
let raf=0;
new MutationObserver(()=>{
 if(raf)return;
 raf=requestAnimationFrame(()=>{raf=0;try{enhance();injectFiles();decorate();}catch(e){}});
}).observe(document.body,{childList:true,subtree:true});
})();
