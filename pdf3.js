
'use strict';
/* PDF СМР, правки окна: сплошной фон (без просвечивания), вёрстка на телефоне, печать через новое окно (работает на iPhone). */
(function(){
if(typeof document==='undefined'||typeof state==='undefined')return;
const MM=3.7795,MG=8,PW=1060,PAPER={A4:[210,297],A3:[297,420]};
const LS=k=>{try{return localStorage.getItem(k);}catch(e){return null;}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const st=document.createElement('style');
st.textContent='#pdfw{background:rgba(10,12,18,.6)!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}#pdfw .in{background:#fff!important;color:#202633!important;opacity:1!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}html[data-theme=dark] #pdfw .in{background:#20242d!important;color:#edf0f7!important}#pdfw aside input[type=checkbox]{width:20px!important;min-height:20px!important;height:20px!important;flex:none!important;margin:0!important;padding:0!important}#pdfw aside label.ck{flex:0 1 auto;min-width:0}#pdfw aside label.ck span{min-width:0;overflow-wrap:anywhere}#pdfw aside select{width:auto!important;min-height:38px!important}#pdfw aside button,#pdfw .h button{min-height:36px!important;font-size:14px!important;padding:4px 12px!important}#pdfw aside .row2 button{padding:4px 10px!important}#pdfw .pv{-webkit-overflow-scrolling:touch}@media(max-width:760px){#pdfw .in{width:100vw!important;height:100dvh!important;border-radius:0!important}#pdfw aside{max-height:46%!important;gap:8px 10px!important;padding:8px 10px!important}#pdfw .h{padding:8px 10px}#pdfw .h b{font-size:15px}#pdfw aside .secs label.ck{flex:1 1 100%}#pdfw .pv{padding:8px!important}}';
document.head.appendChild(st);
/* Цвета Ганта в PDF: выполнено — светлый пастельно-зелёный, в процессе — светлый пастельно-бежевый, пауза — светлый пастельно-янтарный; под Гантом условные обозначения */
const GC={'#2a9d8f':['#b9e4c4','#7fbf93'],'#5b6fd6':['#eadfc8','#cdb88f'],'#c9a227':['#f4dcaa','#d9b96c']};
const sw=(bg,bd)=>'<span style="display:inline-block;width:24px;height:10px;border-radius:2px;background:'+bg+';border:1px solid '+bd+';vertical-align:middle;margin-right:5px"></span>';
function legendHtml(svg){
 const it=[];
 it.push(sw('#b9e4c4','#7fbf93')+'Задача выполнена');
 it.push(sw('#eadfc8','#cdb88f')+'Задача в процессе (не выполнена)');
 if(svg.querySelector('rect[stroke="#d9b96c"]'))it.push(sw('#f4dcaa','#d9b96c')+'Пауза');
 it.push('<span style="color:#56635b;font-size:9px;margin-right:5px">NN%</span>Готовность этапа (доля выполненных подзадач)');
 it.push('<span style="display:inline-block;width:0;height:12px;border-left:2px solid #d92b2b;vertical-align:middle;margin:0 8px 0 10px"></span>Сегодня — дата сохранения');
 it.push('<span style="color:#7a5cc0;font-weight:bold;margin-right:5px">&rarr;</span>Связь: окончание предыдущего задаёт старт следующего');
 if(svg.textContent.indexOf('\u2713')>=0)it.push('<span style="color:#1f6b3d;font-weight:bold;margin-right:5px">\u2713</span>Платёж по этапу внесён');
 if(svg.querySelector('rect[fill="#f3f3f3"]'))it.push(sw('#f3f3f3','#ccc')+'Выходные дни');
 return '<div class="gleg" style="display:flex;flex-wrap:wrap;gap:4px 18px;margin:-6px 0 12px;padding:6px 8px;border:1px solid #bbb;border-radius:3px;background:#fafafa;font:11px/1.3 Arial,Helvetica,sans-serif;color:#222"><b style="margin-right:2px">Условные обозначения:</b>'+it.map(x=>'<span style="white-space:nowrap">'+x+'</span>').join('')+'</div>';
}
const cmpT=(a,b)=>String(a.start).localeCompare(String(b.start))||String(a.title).localeCompare(String(b.title),'ru');
function pctMap(){
 const ts=(state.tasks||[]).filter(t=>t.projectId===projectId),km=new Map();
 ts.forEach(x=>{if(x.parentId){if(!km.has(x.parentId))km.set(x.parentId,[]);km.get(x.parentId).push(x);}});
 const pct=t=>{
  if(t.status==='Готово')return 1;
  let n=0,d=0,g=0;const s=[t];
  while(s.length&&g++<3000){const c=s.pop(),k=km.get(c.id);if(!k||!k.length){if(c.id!==t.id){n++;if(c.status==='Готово')d++;}}else k.forEach(z=>s.push(z));}
  return n?d/n:0;
 };
 return {ts:ts.slice().sort(cmpT),pct:pct};
}
function addPct(svg){
 let M;try{M=pctMap();}catch(e){return;}
 const NS='http://www.w3.org/2000/svg',used=new Set();
 const vb=svg.viewBox&&svg.viewBox.baseVal,W=vb?vb.width:1060;
 const bars=[...svg.querySelectorAll('rect[rx="3"]')];
 const marks=[...svg.querySelectorAll('text')].filter(x=>x.textContent==='\u2713');
 [...svg.querySelectorAll('text[font-size="10"],text[font-size="9"]')].filter(z=>{const xx=parseFloat(z.getAttribute('x'));return xx>=12&&xx<=44&&z.getAttribute('text-anchor')!=='middle';}).forEach(tx=>{
  const lab=tx.textContent,y=parseFloat(tx.getAttribute('y'));
  const t=M.ts.find(z=>!used.has(z.id)&&(String(z.title).length>50?String(z.title).slice(0,50)+'\u2026':String(z.title))===lab);
  if(!t)return;
  used.add(t.id);
  const bar=bars.find(r=>Math.abs(parseFloat(r.getAttribute('y'))-(y-9))<0.6);
  if(!bar)return;
  const bx=parseFloat(bar.getAttribute('x')),bw=parseFloat(bar.getAttribute('width')),p=Math.round(M.pct(t)*100)+'%';
  const inside=bw>=30,hasMark=marks.some(m=>Math.abs(parseFloat(m.getAttribute('y'))-y)<0.6);
  const el=document.createElementNS(NS,'text');
  el.setAttribute('font-size','8');
  el.setAttribute('y',String(y-0.5));
  el.setAttribute('font-family','Arial,Helvetica,sans-serif');
  if(inside){el.setAttribute('x',String(bx+bw-3));el.setAttribute('text-anchor','end');el.setAttribute('fill','#56635b');}
  else{el.setAttribute('x',String(Math.min(bx+bw+3+(hasMark?10:0),W-22)));el.setAttribute('fill','#6a6f6c');}
  el.textContent=p;
  bar.parentNode.appendChild(el);
 });
}
function gfix(){
 const svg=document.querySelector('#pdf_pg svg');
 if(!svg||svg.dataset.gp)return;
 svg.querySelectorAll('rect').forEach(r=>{const c=GC[(r.getAttribute('fill')||'').toLowerCase()];if(c){r.setAttribute('fill',c[0]);r.setAttribute('stroke',c[1]);r.setAttribute('stroke-width','0.8');}});
 svg.dataset.gp='1';
 addPct(svg);
 const nx=svg.nextElementSibling;
 if(!(nx&&nx.classList&&nx.classList.contains('gleg')))svg.insertAdjacentHTML('afterend',legendHtml(svg));
 try{window.dispatchEvent(new Event('resize'));}catch(e){}
}
function relabel(){
 document.querySelectorAll('#pdfw [data-pp="save"]').forEach(b=>b.setAttribute('data-pp','save3'));
 gfix();
}
try{new MutationObserver(relabel).observe(document.body,{childList:true,subtree:true});}catch(e){}
relabel();
function doPrint(){
 const pg=document.getElementById('pdf_pg'),fi=document.getElementById('pdf_fit');
 if(!pg||!fi){toast('Нечего сохранять');return;}
 const win=window.open('','_blank');
 if(!win){toast('Браузер заблокировал окно печати. Разрешите всплывающие окна для сайта и нажмите ещё раз.');return;}
 const m=/scale\(([\d.]+)\)/.exec(fi.style.transform||''),s=m?Number(m[1]):1;
 const paper=LS('dwPdfPaper')==='A3'?'A3':'A4',land=LS('dwPdfOr')!=='port',p=PAPER[paper];
 const w=land?p[1]:p[0],h=land?p[0]:p[1];
 const c=pg.cloneNode(true);
 c.querySelectorAll('[contenteditable]').forEach(e=>e.removeAttribute('contenteditable'));
 const sty=document.querySelector('#pdfw > style'),pgcss=sty?sty.textContent:'';
 const h1=c.querySelector('h1'),title=((h1&&h1.textContent)||'Объект')+' — СМР';
 const css=pgcss+'@page{size:'+paper+' '+(land?'landscape':'portrait')+';margin:0}html,body{margin:0;padding:0}.sheetp{width:'+w+'mm;height:'+(h-1)+'mm;padding:'+MG+'mm;box-sizing:border-box;overflow:hidden;background:#fff}.fitp{width:'+PW+'px;transform:scale('+s+');transform-origin:0 0}.tb{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;padding:8px 10px;background:#202633;color:#fff;font:14px Arial,sans-serif}.tb button{font:inherit;padding:9px 16px;border-radius:8px;border:0;background:#991720;color:#fff}@media screen{body{background:#cfd3da}.sheetp{margin:8px auto}}@media print{.tb{display:none}body{background:#fff}.sheetp{zoom:1!important;margin:0}}';
 const sc='(function(){var sp=document.querySelector(".sheetp");function f(){sp.style.zoom=Math.min(1,(innerWidth-16)/sp.offsetWidth);}f();addEventListener("resize",f);setTimeout(function(){try{print();}catch(e){}},700);})();';
 win.document.open();
 win.document.write('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+E(title)+'</title><style>'+css+'</style></head><body><div class="tb"><button type="button" onclick="print()">Печать / Сохранить как PDF</button><span>'+paper+', '+(land?'горизонтально':'вертикально')+'. На телефоне: «Печать», затем «Поделиться» и «Сохранить в Файлы».</span></div><div class="sheetp"><div class="fitp">'+c.outerHTML+'</div></div><script>'+sc+'<\/script></body></html>');
 win.document.close();
}
window.addEventListener('click',e=>{
 const t=e.target;
 if(!t||!t.closest)return;
 const b=t.closest('#pdfw [data-pp="save3"]');
 if(b){e.stopImmediatePropagation();e.preventDefault();doPrint();}
},true);
})();
