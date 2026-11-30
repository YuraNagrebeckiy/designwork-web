'use strict';
/* Автообновление каждую минуту перерисовывает страницу. Здесь перед перерисовкой запоминаются позиция прокрутки, введённый текст и фокус, после — восстанавливаются. */
(function(){
if(typeof document==='undefined'||typeof applyState!=='function')return;
let userAt=0;
['wheel','touchmove','keydown','mousedown'].forEach(n=>window.addEventListener(n,()=>{userAt=Date.now();},{passive:true,capture:true}));
function snap(){
 const c=document.getElementById('content');
 const k={x:window.scrollX,y:window.scrollY,box:[],f:[],a:null};
 c.querySelectorAll('.gantt-scroll').forEach((e,i)=>k.box.push([i,e.scrollLeft,e.scrollTop]));
 c.querySelectorAll('input,textarea').forEach(e=>{
  if(!e.id||e.type==='password'||e.type==='file'||e.type==='checkbox'||e.type==='radio')return;
  if(e.value!=='')k.f.push([e.id,e.value]);
 });
 const a=document.activeElement;
 if(a&&a.id&&c.contains(a))k.a=[a.id,a.selectionStart,a.selectionEnd];
 return k;
}
function restore(k){
 document.querySelectorAll('#content .gantt-scroll').forEach((e,i)=>{const b=k.box.find(x=>x[0]===i);if(b){e.scrollLeft=b[1];e.scrollTop=b[2];}});
 k.f.forEach(p=>{const e=document.getElementById(p[0]);if(e&&e.value===''&&e.tagName!=='SELECT')e.value=p[1];});
 if(k.a){
  const e=document.getElementById(k.a[0]);
  if(e&&document.activeElement!==e){
   try{e.focus({preventScroll:true});if(k.a[1]!==null&&e.setSelectionRange)e.setSelectionRange(k.a[1],k.a[2]);}catch(x){}
  }
 }
 window.scrollTo(k.x,k.y);
 setTimeout(()=>{if(Date.now()-userAt>400&&Math.abs(window.scrollY-k.y)>2)window.scrollTo(k.x,k.y);},150);
}
const oAS=applyState;
applyState=function(){
 let k=null;
 try{const c=document.getElementById('content');if(c&&!c.classList.contains('hidden'))k=snap();}catch(e){}
 const r=oAS.apply(this,arguments);
 try{if(k)restore(k);}catch(e){}
 return r;
};
})();
