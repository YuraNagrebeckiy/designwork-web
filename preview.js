
'use strict';
/* Быстрый просмотр файлов без скачивания (PDF, Word, Excel, CSV, текст, картинки) поверх окна и экран «Назад» для сохранения в PDF.
   1) Просмотр открывается сразу поверх любого окна на весь экран (компьютер и телефон) с кнопками «Назад» и «Скачать».
   2) Если файл лежит на Диске с общим доступом, просмотр открывается мгновенно: сначала облегчённая картинка первой страницы, затем встроенный просмотр Диска (PDF, Word .doc/.docx, Excel, PowerPoint, картинки). Скачивать файл для этого не нужно.
   3) Остальные файлы читаются как раньше: PDF рисуется страницами в упрощённом качестве и только тем, что видно на экране, Word .docx, Excel, CSV, текст.
   4) Окно PDF (window.open с пустой страницей) открывается внутри приложения с кнопкой «Назад» и кнопкой «Печать / PDF». */
(function(){
const D=window.DIO;
if(!D||typeof document==='undefined')return;
const E=typeof esc==='function'?esc:(s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
const st=document.createElement('style');
st.textContent='#pvx{width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;margin:0;padding:0;border:0;border-radius:0;background:var(--bg,#f6f3f2);color:var(--ink,#222);overflow:hidden;z-index:2147483600}#pvx::backdrop{background:rgba(0,0,0,.45)}#pvx[open]{display:flex;flex-direction:column}.pvx-bar{display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top) + 8px) 10px 8px;border-bottom:1px solid var(--line,#ddd);background:var(--panel-solid,#fff)}.pvx-bar b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:15px}.pvx-bar button{min-height:38px;padding:4px 12px;border-radius:10px;white-space:nowrap}.pvx-body{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:10px 10px calc(env(safe-area-inset-bottom) + 16px)}.pvx-body img{display:block;max-width:100%;margin:0 auto}.pvx-body canvas{display:block;max-width:100%;margin:0 auto 10px;background:#fff;box-shadow:0 1px 6px rgba(0,0,0,.18)}.pvx-body iframe{width:100%;height:100%;min-height:70dvh;border:0;background:#fff}.pvx-ph{position:absolute;left:0;right:0;top:0;bottom:0;background:#fff}.pvx-ph .th{position:absolute;left:0;right:0;top:0;bottom:0;overflow:hidden;background:#fff}.pvx-ph .th img{width:100%;margin:0;opacity:.85}.pvx-ph iframe{position:absolute;left:0;top:0;width:100%;height:100%;min-height:0;opacity:0;transition:opacity .25s}.pvx-ph iframe.on{opacity:1}.pvx-hint{position:absolute;left:0;right:0;bottom:10px;text-align:center;font-size:13px;color:#555;pointer-events:none}.pvx-doc{background:#fff;color:#111;border-radius:10px;padding:14px 16px;font-size:15px;line-height:1.55;overflow-wrap:anywhere}.pvx-doc img{max-width:100%}.pvx-doc table{border-collapse:collapse;max-width:100%}.pvx-doc td,.pvx-doc th{border:1px solid #bbb;padding:4px 6px;font-size:13px;vertical-align:top}.pvx-tabs{display:flex;gap:6px;overflow-x:auto;margin-bottom:8px}.pvx-tabs button{min-height:34px;padding:2px 12px;border-radius:999px;white-space:nowrap}.pvx-tabs button.on{background:var(--accent,#9b1c24);border-color:var(--accent,#9b1c24);color:#fff}.pvx-sheet{overflow:auto;background:#fff;border-radius:10px;padding:6px}.pvx-msg{padding:24px 8px;text-align:center;color:var(--muted,#777)}.pvx-pre{white-space:pre-wrap;margin:0;font:13px/1.5 ui-monospace,Menlo,monospace}.frow,.sf-row,.fzf-row{padding:10px 12px;border-radius:12px;gap:8px}.frow .fn,.sf-row .fn,.fzf-row .fn{flex:1 1 100%}.frow button,.frow .btnlike,.sf-row button,.sf-row a,.fzf-row button,.fzf-row a{flex:1 1 0;min-height:40px;justify-content:center;text-align:center}';
document.head.appendChild(st);
const dlg=document.createElement('dialog');
dlg.id='pvx';
document.body.appendChild(dlg);
let want=0,cur=null,urls=[],pushed=false;
const active=()=>Date.now()-want<90000;
const libs={};
const load=u=>libs[u]||(libs[u]=new Promise((ok,bad)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>bad(Error('не загрузилась библиотека просмотра'));document.head.appendChild(s);}));
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',PDFW='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',MAM='https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js',XLS='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
const extOf=n=>{const m=/\.([A-Za-z0-9]+)$/.exec(String(n||''));return m?m[1].toLowerCase():'';};
const IMG=['jpg','jpeg','png','gif','webp','bmp','svg'],OK=['pdf','doc','rtf','docx','xlsx','xls','csv','txt','md','json'].concat(IMG);
const FM=new Map();
const LEG=['doc','rtf','odt','ppt','pptx','odp'];
const drv=m=>!!(m&&m.f&&!m.f.yd&&D.okId&&D.okId(m.f.driveId));
const direct=m=>!!(m&&m.shared&&m.f&&!m.f.yd&&D.okId&&D.okId(m.f.driveId));
function shell(title,dl){
 dlg.innerHTML='<div class="pvx-bar"><button type="button" data-pvx="back">← Назад</button><b>'+E(title)+'</b>'+(dl?'<button type="button" data-pvx="dl">Скачать</button>':'')+'</div><div class="pvx-body" id="pvx_body"><p class="pvx-msg">Открываю…</p></div>';
 if(!dlg.open){try{dlg.showModal();}catch(e){dlg.setAttribute('open','');}}
 if(!pushed){try{history.pushState({pvx:1},'');pushed=true;}catch(e){}}
 return document.getElementById('pvx_body');
}
function closePv(fromPop){
 if(dlg.open)dlg.close();
 urls.forEach(u=>{try{URL.revokeObjectURL(u);}catch(e){}});urls=[];cur=null;dlg.innerHTML='';
 if(pushed){pushed=false;if(!fromPop){try{if(history.state&&history.state.pvx)history.back();}catch(e){}}}
}
window.addEventListener('popstate',()=>{if(dlg.open)closePv(true);else pushed=false;});
dlg.addEventListener('cancel',e=>{e.preventDefault();closePv();});
dlg.addEventListener('click',e=>{
 const b=e.target.closest?e.target.closest('[data-pvx]'):null;
 if(!b)return;
 if(b.dataset.pvx==='back')closePv();
 else if(b.dataset.pvx==='dl'&&cur){
  if(cur.url)oOpen.call(D,cur.url);
  else if(cur.drive)oOpen.call(D,D.dl(cur.drive));
  else D.saveBlob.__orig?D.saveBlob.__orig(cur.blob,cur.name):D.saveBlob(cur.blob,cur.name);
 }
 else if(b.dataset.pvx==='print'){const f=dlg.querySelector('iframe');try{f.contentWindow.focus();f.contentWindow.print();}catch(err){}}
 else if(b.dataset.pvx==='tab'){
  const i=Number(b.dataset.i);
  dlg.querySelectorAll('[data-pvx="tab"]').forEach(x=>x.classList.toggle('on',x===b));
  dlg.querySelectorAll('.pvx-sheet').forEach((s,k)=>{s.style.display=k===i?'':'none';});
 }
});
/* Мгновенный просмотр файла с Диска: облегчённая картинка первой страницы, затем встроенный просмотр Диска */
function openDrive(f){
 const id=f.driveId,name=f.name||'Файл',mime=String(f.mime||''),ext=extOf(name);
 cur={drive:id,name:name};
 const body=shell(name,true);
 if(mime.indexOf('image/')===0||IMG.indexOf(ext)>=0){
  body.innerHTML='<img alt="" src="'+E(D.thumb(id,1600))+'">';
  return;
 }
 body.style.position='relative';body.style.padding='0';
 body.innerHTML='<div class="pvx-ph"><div class="th"><img alt="" src="'+E(D.thumb(id,900))+'"></div><iframe src="'+E(D.view(id))+'" allow="autoplay; fullscreen" title="'+E(name)+'"></iframe></div><p class="pvx-hint" id="pvx_hint">Загружаю полный просмотр…</p>';
 const fr=body.querySelector('iframe'),th=body.querySelector('.th img');
 fr.addEventListener('load',()=>{fr.classList.add('on');const h=document.getElementById('pvx_hint');if(h)h.remove();setTimeout(()=>{const t=body.querySelector('.th');if(t)t.remove();},400);});
 th.addEventListener('error',()=>{const t=body.querySelector('.th');if(t)t.remove();});
}
async function showPdf(body,blob){
 try{
  await load(PDFJS);
  const lib=window.pdfjsLib;
  lib.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob(['importScripts("'+PDFW+'");'],{type:'text/javascript'}));
  const pdf=await lib.getDocument({data:new Uint8Array(await blob.arrayBuffer())}).promise;
  body.innerHTML='';
  const w=Math.max(280,Math.min(body.clientWidth-20,1000));
  const p1=await pdf.getPage(1),v1=p1.getViewport({scale:1}),h1=Math.floor(v1.height*(w/v1.width));
  const cs=[];
  for(let i=1;i<=pdf.numPages;i++){const c=document.createElement('canvas');c.width=w;c.height=h1;c.style.width=w+'px';c.style.height=h1+'px';c.dataset.i=i;body.appendChild(c);cs.push(c);}
  const rend=async c=>{
   if(c.__d)return;c.__d=1;
   try{
    const pg=await pdf.getPage(Number(c.dataset.i)),v0=pg.getViewport({scale:1}),v=pg.getViewport({scale:w/v0.width});
    c.width=Math.floor(v.width);c.height=Math.floor(v.height);c.style.width=c.width+'px';c.style.height=c.height+'px';
    await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise;
    c.style.height='';
   }catch(e){}
  };
  if('IntersectionObserver' in window){
   const io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){io.unobserve(en.target);rend(en.target);}}),{root:body,rootMargin:'900px 0px'});
   cs.forEach(c=>io.observe(c));
  }else{for(const c of cs)await rend(c);}
 }catch(e){
  const u=URL.createObjectURL(blob);urls.push(u);
  body.innerHTML='<iframe src="'+u+'" title="PDF"></iframe>';
 }
}
const dec1251=a=>new TextDecoder('windows-1251').decode(a);
function docText(buf){
 const out=[],letters=s=>(s.match(/[A-Za-z\u0410-\u044f\u0401\u0451]/g)||[]).length;
 const good=(r,min,ratio)=>r.length>=min&&/\s/.test(r)&&letters(r)>r.length*ratio;
 for(let st0=0;st0<2;st0++){
  let run='';
  const fl=()=>{if(good(run,12,0.5))out.push(run);run='';};
  for(let i=st0;i+1<buf.length;i+=2){
   const c=buf[i]|(buf[i+1]<<8);
   if((c>=0x20&&c<0x7f)||(c>=0x400&&c<0x500)||c===0x0d||c===0x0a||c===0x09||c===0xa0||c===0xab||c===0xbb||c===0x2013||c===0x2014||c===0x2116||c===0x201c||c===0x201d||c===0x2022)run+=(c===0x0d?'\n':String.fromCharCode(c));
   else fl();
  }
  fl();
 }
 let bytes=[];
 const fl8=()=>{
  if(bytes.length>=30){const r=dec1251(new Uint8Array(bytes)).replace(/\r/g,'\n');if(good(r,30,0.55)&&/[\u0410-\u044f]/.test(r))out.push(r);}
  bytes=[];
 };
 for(let i=0;i<buf.length;i++){
  const b=buf[i];
  if((b>=0x20&&b<0x7f)||b>=0xc0||b===0xa8||b===0xb8||b===0x0d||b===0x09||b===0x96||b===0x97||b===0xab||b===0xbb||b===0xb9)bytes.push(b);
  else fl8();
 }
 fl8();
 const seen=new Set();
 return out.filter(r=>{const k=r.slice(0,60);if(seen.has(k))return false;seen.add(k);return true;}).join('\n\n');
}
async function showDoc(body,blob,ext){
 const buf=new Uint8Array(await blob.arrayBuffer());
 let txt='';
 if(ext==='rtf'){
  const s0=dec1251(buf);
  txt=s0.replace(/\{\\\*[^{}]*\}/g,'').replace(/\\par[d]?/g,'\n').replace(/\\'([0-9a-fA-F]{2})/g,(m,h)=>dec1251(new Uint8Array([parseInt(h,16)]))).replace(/\\u(-?\d+)\??/g,(m,n)=>String.fromCharCode(Number(n)<0?Number(n)+65536:Number(n))).replace(/\\[a-zA-Z]+-?\d* ?/g,'').replace(/[{}]/g,'');
 }else txt=docText(buf);
 txt=txt.trim();
 if(txt.length<20){body.innerHTML='<p class="pvx-msg">Не удалось прочитать старый файл Word. Нажмите «Скачать».</p>';return;}
 body.innerHTML='<p class="pvx-msg" style="padding:0 0 8px">Старый формат Word: показан приблизительный текст без оформления, таблиц и картинок. Полный вид даст кнопка «Скачать».</p><div class="pvx-doc"><pre class="pvx-pre">'+E(txt.slice(0,200000))+'</pre></div>';
}
async function showDocx(body,blob){
 await load(MAM);
 const r=await window.mammoth.convertToHtml({arrayBuffer:await blob.arrayBuffer()});
 const d=document.createElement('div');d.className='pvx-doc';
 d.innerHTML=String(r.value||'').replace(/<script[\s\S]*?<\/script>/gi,'')||'<p class="pvx-msg">Документ пустой</p>';
 body.innerHTML='';body.appendChild(d);
}
async function showSheets(body,blob,isText){
 await load(XLS);
 const X=window.XLSX,wb=isText?X.read(await blob.text(),{type:'string'}):X.read(await blob.arrayBuffer(),{type:'array'});
 const names=wb.SheetNames||[];
 if(!names.length){body.innerHTML='<p class="pvx-msg">Файл пустой</p>';return;}
 let tabs='',sheets='';
 names.forEach((n,i)=>{
  const ws=wb.Sheets[n];
  try{const r=X.utils.decode_range(ws['!ref']||'A1');if(r.e.r>400){r.e.r=400;ws['!ref']=X.utils.encode_range(r);}}catch(e){}
  const m=/<table[\s\S]*<\/table>/i.exec(X.utils.sheet_to_html(ws));
  sheets+='<div class="pvx-sheet"'+(i?' style="display:none"':'')+'>'+(m?m[0]:'<p class="pvx-msg">Пустой лист</p>')+'</div>';
  tabs+='<button type="button" data-pvx="tab" data-i="'+i+'" class="'+(i?'':'on')+'">'+E(n)+'</button>';
 });
 body.innerHTML=(names.length>1?'<div class="pvx-tabs">'+tabs+'</div>':'')+sheets;
}
async function show(blob,name){
 cur={blob:blob,name:name};
 const body=shell(name,true),ext=extOf(name),mime=String(blob.type||'');
 try{
  if(ext==='pdf'||mime==='application/pdf')await showPdf(body,blob);
  else if(IMG.indexOf(ext)>=0||mime.indexOf('image/')===0){const u=URL.createObjectURL(blob);urls.push(u);body.innerHTML='<img alt="" src="'+u+'">';}
  else if(ext==='docx')await showDocx(body,blob);
  else if(ext==='doc'||ext==='rtf')await showDoc(body,blob,ext);
  else if(ext==='xlsx'||ext==='xls')await showSheets(body,blob,false);
  else if(ext==='csv')await showSheets(body,blob,true);
  else if(ext==='txt'||ext==='md'||ext==='json'||mime.indexOf('text/')===0){const t=await blob.text();body.innerHTML='<div class="pvx-doc"><pre class="pvx-pre">'+E(t.slice(0,200000))+'</pre></div>';}
  else body.innerHTML='<p class="pvx-msg">Для этого типа файла просмотр недоступен. Нажмите «Скачать».</p>';
 }catch(e){
  body.innerHTML='<p class="pvx-msg">Не удалось открыть: '+E((e&&e.message)||String(e))+'. Нажмите «Скачать».</p>';
 }
}
async function showUrl(u,name,meta){
 const m=/drive\.usercontent\.google\.com\/download\?id=([A-Za-z0-9_-]+)/.exec(u);
 if(m){openDrive({driveId:m[1],name:name||'Файл',mime:''});return;}
 const f=meta&&meta.f,nm=(f&&f.name)||name||'Файл';
 shell(nm,true);
 cur={url:u,name:nm};
 const say=t=>{if(!cur||cur.url!==u)return;const e=document.getElementById('pvx_body');if(e)e.innerHTML='<p class="pvx-msg">'+E(t)+'</p>';};
 let blob=null;
 if(meta&&meta.taskId&&f){
  say('Загрузка…');
  try{blob=await D.fetchAll(meta.taskId,f.id,f.size,p=>say('Загрузка — '+p+'%'));}catch(e){blob=null;}
  if(blob&&!blob.size)blob=null;
 }
 if(!blob){
  try{const r=await fetch(u);if(!r.ok)throw Error('HTTP '+r.status);blob=await r.blob();}catch(e){blob=null;}
 }
 if(!cur||cur.url!==u)return;
 if(blob){await show(blob,nm);return;}
 const b=document.getElementById('pvx_body');
 if(b&&IMG.indexOf(extOf(nm))>=0)b.innerHTML='<img alt="" src="'+E(u)+'">';
 else say('Не удалось открыть файл прямо в приложении. Нажмите «Скачать».');
}
function showHtml(html){
 dlg.innerHTML='<div class="pvx-bar"><button type="button" data-pvx="back">← Назад</button><b>Предпросмотр PDF</b><button type="button" class="primary" data-pvx="print">Печать / PDF</button></div><div class="pvx-body" style="padding:0"><iframe id="pvx_f"></iframe></div>';
 if(!dlg.open){try{dlg.showModal();}catch(e){dlg.setAttribute('open','');}}
 if(!pushed){try{history.pushState({pvx:1},'');pushed=true;}catch(e){}}
 const f=document.getElementById('pvx_f');
 f.srcdoc=html;
}

/* ---------- перехват «Скачать» после нажатия «Просмотр» ---------- */
const oSave=D.saveBlob,oOpen=D.openUrl,oF=D.fcall;
const saveHook=function(blob,name){if(active()){want=0;show(blob,name);return;}return oSave.apply(this,arguments);};
saveHook.__orig=oSave;
D.saveBlob=saveHook;
D.openUrl=function(u){if(active()){want=0;showUrl(u,'Файл');return;}return oOpen.apply(this,arguments);};
D.fcall=async function(name,params){
 const r=await oF.apply(this,arguments);
 if(name==='fileList'&&r&&r.files){try{r.files.forEach(f=>FM.set(f.id,{f:f,shared:!!r.shared}));}catch(e){}}
 if(name==='fileUrl'&&active()&&r&&r.href){want=0;showUrl(r.href,'Файл',{taskId:params&&params.taskId,f:(FM.get(params&&params.id)||{}).f});return Object.assign({},r,{href:'javascript:void(0)'});}
 return r;
};

function waitFeedback(stamp,name){
 if(want!==stamp)return;
 shell(name,false);
 const t0=Date.now();
 const iv=setInterval(()=>{
  const b=document.getElementById('pvx_body');
  if(!dlg.open||!b||cur||want!==stamp||Date.now()-t0>90000){
   clearInterval(iv);
   if(dlg.open&&b&&!cur&&want===stamp){want=0;b.innerHTML='<p class="pvx-msg">Файл не открылся. Нажмите «Назад» и попробуйте «Скачать».</p>';}
   return;
  }
  const m=document.getElementById('message'),p=document.querySelector('#fl_state,#sf_state,#fzf_state');
  let t='';
  if(m&&!m.classList.contains('hidden')&&m.textContent.trim())t=m.textContent.trim();
  else if(p&&p.textContent.trim())t=p.textContent.trim();
  if(t)b.innerHTML='<p class="pvx-msg">'+E(t)+'</p>';
 },700);
}
/* ---------- кнопка «Просмотр» в списках файлов ---------- */
const DL='[data-fa="dl"],[data-sf="dl"],[data-fza="dl"]';
function decorate(){
 document.querySelectorAll('.frow,.sf-row,.fzf-row').forEach(row=>{
  if(row.querySelector('.pvb'))return;
  const dl=row.querySelector(DL);
  if(!dl)return;
  if([].some.call(row.querySelectorAll('button'),b=>/Просмотр/.test(b.textContent)&&!b.classList.contains('pvb')))return;
  const nm=row.querySelector('.fn b'),ext=extOf(nm?nm.textContent:'');
  const m0=FM.get(dl.dataset.fid);
  if(OK.indexOf(ext)<0&&!direct(m0)&&!(drv(m0)&&LEG.indexOf(ext)>=0))return;
  const b=document.createElement('button');
  b.type='button';b.className='pvb';b.textContent='Просмотр';
  dl.before(b);
 });
}
/* собственные кнопки «Просмотр» (файлы задач, договоры и сметы): вместо встроенного окна открываем просмотр поверх */
document.addEventListener('click',e=>{
 const v=e.target.closest?e.target.closest('[data-fa="view"],[data-fza="view"]'):null;
 if(!v)return;
 const m=FM.get(v.dataset.fid);
 if(!direct(m))return;
 e.preventDefault();e.stopImmediatePropagation();
 openDrive(m.f);
},true);
document.addEventListener('click',e=>{
 const b=e.target.closest?e.target.closest('.pvb'):null;
 if(!b)return;
 e.preventDefault();e.stopPropagation();
 const dl=b.parentElement.querySelector(DL);
 if(!dl)return;
 const m=FM.get(dl.dataset.fid);
 if(direct(m)||(drv(m)&&LEG.indexOf(extOf(m.f.name))>=0)){openDrive(m.f);return;}
 const stamp=Date.now();
 want=stamp;
 const nmEl=b.closest('.frow,.sf-row,.fzf-row'),nmB=nmEl&&nmEl.querySelector('.fn b');
 dl.click();
 waitFeedback(stamp,nmB?nmB.textContent:'Файл');
},true);
let t=0;
new MutationObserver(()=>{clearTimeout(t);t=setTimeout(decorate,60);}).observe(document.body,{childList:true,subtree:true});

/* ---------- окно PDF внутри приложения ---------- */
const oWin=window.open;
window.open=function(url){
 if(url===''||url===undefined||url===null||url==='about:blank'){
  let buf='';
  const w={closed:false,focus(){},print(){},close(){closePv();},location:{href:''},
   document:{open(){},write(){buf+=[].join.call(arguments,'');},writeln(){buf+=[].join.call(arguments,'')+'\n';},close(){showHtml(buf);}}};
  return w;
 }
 return oWin.apply(this,arguments);
};
})();
