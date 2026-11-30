'use strict';
(function(){
if(typeof document==='undefined'||!window.DIO)return;
const D=window.DIO;
const st=document.createElement('style');
st.textContent='.s2-co{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px}.sc-ct{font-weight:400;font-size:13px;color:var(--muted);white-space:nowrap}.sc-ct a{color:inherit}';
document.head.appendChild(st);
const CRE=/(?:^|\s)Контакт:\s*([^\n]*?)\s*$/;
let quiet=0;
function parse(s){
 const pm=String(s||'').match(/(\+?\d[\d\s()\-]{5,})\s*$/);
 const phone=pm?pm[1].trim():'';
 const name=String(s||'').slice(0,pm?pm.index:String(s||'').length).replace(/[,;\s]+$/,'').trim();
 return {name:name,phone:phone};
}
function inject(){
 const co=document.getElementById('so_co');
 if(!co||document.getElementById('sc_name'))return;
 const lb=co.closest('label');
 if(!lb)return;
 lb.insertAdjacentHTML('afterend','<div class="formgrid"><label>Представитель компании (имя)<input id="sc_name" maxlength="80" autocomplete="off"></label><label>Телефон представителя<input id="sc_phone" type="tel" inputmode="tel" maxlength="40" placeholder="+7 900 000-00-00" autocomplete="off"></label></div>');
 const ta=document.getElementById('so_in');
 if(ta){
  const m=ta.value.match(CRE);
  if(m){
   const c=parse(m[1]);
   document.getElementById('sc_name').value=c.name;
   document.getElementById('sc_phone').value=c.phone;
   ta.value=ta.value.slice(0,m.index).trim();
  }
 }
}
const orig=D.fcall;
D.fcall=function(name,params){
 if(name==='supplyDo'&&params&&/^(offerAdd|offerEdit)$/.test(String(params.op))){
  const cn=document.getElementById('sc_name'),cp=document.getElementById('sc_phone');
  if(cn&&cp){
   params=Object.assign({},params);
   let info=String(params.info||'');
   const m=info.match(CRE);
   if(m)info=info.slice(0,m.index);
   info=info.trim();
   const n=cn.value.trim(),p=cp.value.trim();
   if(n||p)info=(info?info+'\n':'')+'Контакт: '+[n,p].filter(Boolean).join(', ');
   params.info=info;
   if(String(params.fileName||'').indexOf('META:')===0){
    try{const j=JSON.parse(params.fileName.slice(5));j.i=info;params.fileName='META:'+JSON.stringify(j);}catch(e){}
   }
   quiet=Date.now()+20000;
  }
 }
 return orig.call(this,name,params,arguments[2]);
};
if(typeof toast==='function'){
 const ot=toast;
 toast=function(m){
  if(Date.now()<quiet&&String(m).indexOf('Сервер сохранил пояснения не полностью')===0)return;
  return ot.apply(this,arguments);
 };
}
function show(){
 document.querySelectorAll('#content .s2-tx p').forEach(p=>{
  if(p.dataset.sc)return;
  const i=p.querySelector('i');
  if(!i||i.textContent.indexOf('Информация')!==0)return;
  p.dataset.sc='1';
  const n=i.nextSibling;
  if(!n||n.nodeType!==3)return;
  const m=n.textContent.match(CRE);
  if(!m)return;
  const of=p.closest('.s2-offer'),win=p.closest('.s2-win');
  const host=of?of.querySelector('.s2-co'):(win?win.querySelector('.s2-wh'):null);
  if(!host)return;
  const c=parse(m[1]);
  n.textContent=n.textContent.slice(0,m.index);
  if(!host.querySelector('.sc-ct')){
   const sp=document.createElement('span');
   sp.className='sc-ct';
   if(c.name)sp.appendChild(document.createTextNode(c.name+(c.phone?' · ':'')));
   if(c.phone){
    const a=document.createElement('a');
    a.href='tel:'+c.phone.replace(/[^\d+]/g,'');
    a.textContent=c.phone;
    sp.appendChild(a);
   }
   if(of)host.appendChild(sp);
   else{const nb=host.querySelector('b');if(nb)nb.after(sp);else host.appendChild(sp);}
  }
  if(!n.textContent.trim())p.remove();
 });
}
let tm=0;
const run=()=>{clearTimeout(tm);tm=setTimeout(()=>{try{inject();show();}catch(e){}},60);};
new MutationObserver(run).observe(document.body,{childList:true,subtree:true});
run();
})();
