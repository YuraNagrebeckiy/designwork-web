'use strict';
/* Быстрый просмотр файлов без скачивания (PDF, Word, Excel, CSV, текст, картинки) и экран «Назад» для сохранения в PDF.
   1) Рядом с кнопкой «Скачать» в любом списке файлов появляется «Просмотр». Файл читается так же, как при скачивании, но открывается внутри приложения.
   2) Окно PDF (window.open с пустой страницей) открывается внутри приложения с кнопкой «Назад» и кнопкой «Печать / PDF». */
(function(){
const D=window.DIO;
if(!D||typeof document==='undefined')return;
const E=typeof esc==='function'?esc:(s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
const st=document.createElement('style');
st.textContent='#pvx{width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;margin:0;padding:0;border:0;background:var(--bg,#f6f3f2);color:var(--ink,#222);overflow:hidden}#pvx::backdrop{background:rgba(0,0,0,.45)}#pvx[open]{display:flex;flex-direction:column}.pvx-bar{display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top) + 8px) 10px 8px;border-bottom:1px solid var(--line,#ddd);background:var(--panel,#fff)}.pvx-bar b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:15px}.pvx-bar button{min-height:38px;padding:4px 12px;border-radius:10px;white-space:nowrap}.pvx-body{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:10px 10px calc(env(safe-area-inset-bottom) + 16px)}.pvx-body img{display:block;max-width:100%;margin:0 auto}.pvx-body canvas{display:block;max-width:100%;height:auto;margin:0 auto 10px;background:#fff;box-shadow:0 1px 6px rgba(0,0,0,.18)}.pvx-body iframe{width:100%;height:100%;min-height:70dvh;border:0;background:#fff}.pvx-doc{background:#fff;color:#111;border-radius:10px;padding:14px 16px;font-size:15px;line-height:1.55;overflow-wrap:anywhere}.pvx-doc img{max-width:100%}.pvx-doc table{border-collapse:collapse;max-width:100%}.pvx-doc td,.pvx-doc th{border:1px solid #bbb;padding:4px 6px;font-size:13px;vertical-align:top}.pvx-tabs{display:flex;gap:6px;overflow-x:auto;margin-bottom:8px}.pvx-tabs button{min-height:34px;padding:2px 12px;border-radius:999px;white-space:nowrap}.pvx-tabs button.on{background:var(--accent,#9b1c24);border-color:var(--accent,#9b1c24);color:#fff}.pvx-sheet{overflow:auto;background:#fff;border-radius:10px;padding:6px}.pvx-msg{padding:24px 8px;text-align:center;color:var(--muted,#777)}.pvx-pre{white-space:pre-wrap;margin:0;font:13px/1.5 ui-monospace,Menlo,monospace}.frow,.sf-row,.fzf-row{padding:10px 12px;border-radius:12px;gap:8px}.frow .fn,.sf-row .fn,.fzf-row .fn{flex:1 1 100%}.frow button,.frow .btnlike,.sf-row button,.sf-row a,.fzf-row button,.fzf-row a{flex:1 1 0;min-height:40px;justify-content:center;text-align:center}';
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
const IMG=['jpg','jpeg','png','gif','webp','bmp','svg'],OK=['pdf','docx','xlsx','xls','csv','txt','md','json'].concat(IMG);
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
 else if(b.dataset.pvx==='dl'&&cur){D.saveBlob.__orig?D.saveBlob.__orig(cur.blob,cur.name):D.saveBlob(cur.blob,cur.name);}
 else if(b.dataset.pvx==='print'){const f=dlg.querySelector('iframe');try{f.contentWindow.focus();f.contentWindow.print();}catch(err){}}
 else if(b.dataset.pvx==='tab'){
  const i=Number(b.dataset.i);
  dlg.querySelectorAll('[data-pvx="tab"]').forEach(x=>x.classList.toggle('on',x===b));
  dlg.querySelectorAll('.pvx-sheet').forEach((s,k)=>{s.style.display=k===i?'':'none';});
 }
});
async function showPdf(body,blob){
 try{
  await load(PDFJS);
  const lib=window.pdfjsLib;
  lib.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob(['importScripts("'+PDFW+'");'],{type:'text/javascript'}));
  const pdf=await lib.getDocument({data:new Uint8Array(await blob.arrayBuffer())}).promise;
  body.innerHTML='';
  const w=Math.max(280,body.clientWidth-20),dpr=Math.min(2,window.devicePixelRatio||1);
  for(let i=1;i<=pdf.numPages;i++){
   const pg=await pdf.getPage(i),v0=pg.getViewport({scale:1}),sc=w/v0.width,v=pg.getViewport({scale:sc*dpr});
   const c=document.createElement('canvas');c.width=Math.floor(v.width);c.height=Math.floor(v.height);c.style.width=Math.floor(v.width/dpr)+'px';
   body.appendChild(c);
   await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise;
  }
 }catch(e){
  const u=URL.createObjectURL(blob);urls.push(u);
  body.innerHTML='<iframe src="'+u+'" title="PDF"></iframe>';
 }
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
  else if(ext==='xlsx'||ext==='xls')await showSheets(body,blob,false);
  else if(ext==='csv')await showSheets(body,blob,true);
  else if(ext==='txt'||ext==='md'||ext==='json'||mime.indexOf('text/')===0){const t=await blob.text();body.innerHTML='<div class="pvx-doc"><pre class="pvx-pre">'+E(t.slice(0,200000))+'</pre></div>';}
  else body.innerHTML='<p class="pvx-msg">Для этого типа файла просмотр недоступен. Нажмите «Скачать».</p>';
 }catch(e){
  body.innerHTML='<p class="pvx-msg">Не удалось открыть: '+E((e&&e.message)||String(e))+'. Нажмите «Скачать».</p>';
 }
}
async function showUrl(u,name){
 const m=/drive\.usercontent\.google\.com\/download\?id=([A-Za-z0-9_-]+)/.exec(u);
 if(m){const body=shell(name||'Файл',false);body.innerHTML='<iframe src="'+E(D.view?D.view(m[1]):('https://drive.google.com/file/d/'+m[1]+'/preview'))+'" allow="autoplay; fullscreen"></iframe>';return;}
 const body=shell(name||'Файл',false);
 try{
  const r=await fetch(u);
  if(!r.ok)throw Error('HTTP '+r.status);
  const b=await r.blob();
  dlg.innerHTML='';
  await show(b,name||'Файл');
 }catch(e){
  body.innerHTML='<iframe src="https://docs.google.com/gview?embedded=1&url='+encodeURIComponent(u)+'"></iframe>';
 }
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
 if(name==='fileUrl'&&active()&&r&&r.href){want=0;showUrl(r.href,'Файл');return Object.assign({},r,{href:'javascript:void(0)'});}
 return r;
};

/* ---------- кнопка «Просмотр» в списках файлов ---------- */
const DL='[data-fa="dl"],[data-sf="dl"],[data-fza="dl"]';
function decorate(){
 document.querySelectorAll('.frow,.sf-row,.fzf-row').forEach(row=>{
  if(row.querySelector('.pvb'))return;
  const dl=row.querySelector(DL);
  if(!dl)return;
  if([].some.call(row.querySelectorAll('button'),b=>/Просмотр/.test(b.textContent)&&!b.classList.contains('pvb')))return;
  const nm=row.querySelector('.fn b'),ext=extOf(nm?nm.textContent:'');
  if(OK.indexOf(ext)<0)return;
  const b=document.createElement('button');
  b.type='button';b.className='pvb';b.textContent='Просмотр';
  dl.before(b);
 });
}
document.addEventListener('click',e=>{
 const b=e.target.closest?e.target.closest('.pvb'):null;
 if(!b)return;
 e.preventDefault();e.stopPropagation();
 const dl=b.parentElement.querySelector(DL);
 if(!dl)return;
 want=Date.now();
 dl.click();
 setTimeout(()=>{if(Date.now()-want>3000&&Date.now()-want<90000){}},3000);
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
