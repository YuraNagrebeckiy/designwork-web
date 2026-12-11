'use strict';
(function(){
var st=document.createElement('style');
st.textContent='.ulb{margin:6px 0 12px}.ulb .ulc{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}.ulb .ulchip{display:inline-flex;align-items:center;gap:6px;padding:4px 6px 4px 10px;border:1px solid var(--line,#ccc);border-radius:999px;font-size:13px;max-width:100%}.ulb .ulchip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:260px}.ulb .ulchip button{border:0;background:rgba(127,127,127,.2);border-radius:50%;width:24px;height:24px;padding:0;line-height:24px;cursor:pointer;color:inherit}.ulb small{display:block;color:var(--muted,#777)}.ulb .ulall{margin-top:6px}';
document.head.appendChild(st);
var cur=null;
function q(id){return document.getElementById(id);}
function enhance(){
 var sel=q('f_deps');
 if(!sel||q('ul_box'))return;
 var lab=sel.closest('label');
 if(!lab||!lab.parentNode)return;
 var box=document.createElement('div');
 box.id='ul_box';
 box.className='ulb';
 var anchor=lab,nx=lab.nextElementSibling;
 if(nx&&nx.tagName==='SMALL')anchor=nx;
 anchor.parentNode.insertBefore(box,anchor.nextSibling);
 function draw(){
  var s=[].slice.call(sel.selectedOptions);
  box.style.display=lab.style.display==='none'?'none':'';
  if(!s.length){box.innerHTML='<small>Связей нет: задача идёт без последовательности.</small>';return;}
  box.innerHTML='<small>Связана с (нажмите ✕, чтобы убрать связь):</small><div class="ulc">'+s.map(function(o){return '<span class="ulchip"><span title="'+esc(o.textContent)+'">'+esc(o.textContent)+'</span><button type="button" data-ulx="'+esc(o.value)+'" aria-label="Убрать связь">✕</button></span>';}).join('')+'</div><button type="button" class="ulall" data-ulall="1">Убрать все связи (без последовательности)</button>';
 }
 function changed(){
  if(!sel.selectedOptions.length){
   var lag=q('f_lag');
   if(lag)lag.value='0';
   var nd=q('f_nodeps'),k=q('f_kind');
   if(nd&&k&&k.value==='stage'&&!nd.checked){nd.checked=true;nd.dispatchEvent(new Event('change',{bubbles:true}));}
  }
  sel.dispatchEvent(new Event('change',{bubbles:true}));
  draw();
 }
 box.addEventListener('click',function(e){
  var b=e.target.closest('button');
  if(!b)return;
  e.preventDefault();
  e.stopPropagation();
  if(b.dataset.ulx!==undefined){[].slice.call(sel.options).forEach(function(o){if(o.value===b.dataset.ulx)o.selected=false;});}
  else if(b.dataset.ulall){[].slice.call(sel.options).forEach(function(o){o.selected=false;});}
  else return;
  changed();
 });
 cur=draw;
 draw();
 try{new MutationObserver(draw).observe(sel,{childList:true});}catch(e){}
 setTimeout(draw,200);
}
var dlg=q('dialog');
if(dlg){
 new MutationObserver(function(){try{enhance();}catch(e){}}).observe(dlg,{childList:true,subtree:true});
}
document.addEventListener('change',function(e){
 var id=e.target&&e.target.id;
 if(cur&&(id==='f_deps'||id==='f_nodeps'||id==='f_kind'))setTimeout(function(){try{cur();}catch(x){}},0);
});
})();
