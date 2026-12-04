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
function relabel(){
 document.querySelectorAll('#pdfw [data-pp="save"]').forEach(b=>b.setAttribute('data-pp','save3'));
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
