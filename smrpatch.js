'use strict';
/* Загрузчик smrsec.js с двумя правками: 1) оплата идёт через этапы (родителей), а не через подзадачи; 2) наружу выводится window.fzReload() для немедленного обновления данных шапок и выплат.
   Если нужная строка в smrsec.js изменится, соответствующая правка пропускается, а smrsec.js работает как раньше. */
(function(){
 var P=[
  ["const src=g.length>1?g:(kids.length?kids:[stg]);","const src=g;"],
  ["const sdo=(op,pl)=>D.fcall('supplyDo',","window.fzReload=function(){return fload(true);};const sdo=(op,pl)=>D.fcall('supplyDo',"]
 ];
 try{
  var x=new XMLHttpRequest();
  x.open('GET','smrsec.js?v='+Math.floor(Date.now()/300000),false);
  x.send();
  if(x.status===200&&x.responseText){
   var s=x.responseText;
   P.forEach(function(p){if(s.indexOf(p[0])>=0)s=s.replace(p[0],p[1]);else if(window.console)console.warn('smrpatch: правка не применена: '+p[0].slice(0,40));});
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
