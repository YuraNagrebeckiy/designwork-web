'use strict';
/* Загрузчик smrsec.js с одной правкой: оплата идёт через этапы (родителей), а не через подзадачи.
   Если нужная строка в smrsec.js изменится, правка пропускается, а smrsec.js работает как раньше. */
(function(){
 var A="const src=g.length>1?g:(kids.length?kids:[stg]);",B="const src=g;";
 try{
  var x=new XMLHttpRequest();
  x.open('GET','smrsec.js?v='+Math.floor(Date.now()/300000),false);
  x.send();
  if(x.status===200&&x.responseText){
   var s=x.responseText;
   if(s.indexOf(A)>=0)s=s.replace(A,B);else if(window.console)console.warn('smrpatch: правка оплаты по этапам не применена');
   var el=document.createElement('script');
   el.textContent=s;
   document.head.appendChild(el);
   return;
  }
 }catch(e){}
 var f=document.createElement('script');
 f.src='smrsec.js';
 document.head.appendChild(f);
})();
