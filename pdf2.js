'use strict';
/* Сохранение раздела «Строительно-монтажные работы» в PDF: крупное окно, сверху настройки, снизу в ширину окна предпросмотр листа.
   Названия разделов берутся из шапки раздела на экране, Гант сверху с линией и плашкой «Сегодня — дата сохранения» (включается кнопкой),
   таблица с финансами (план, оплачено, разница, остаток). Формат листа A4 или A3, ориентация книжная или альбомная, всё на одном листе.
   Шкала Ганта без наложений: дни, если помещаются (через 1, 2, 5 или 10), иначе месяцы, при больших объёмах кварталы или годы.
   Кнопка «Сохранить в PDF» раздела Стройка переименовывается (data-fzs=pdf2), чтобы старый обработчик её не перехватывал. */
(function(){
const D=window.DIO;
if(!D||typeof state==='undefined'||typeof showForm==='undefined')return;
const E=esc,CT='@дог:';
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){}return null;};
const st=document.createElement('style');
st.textContent='#pdfw{position:fixed;inset:0;z-index:2147483200;background:rgba(10,12,18,.55);display:flex;align-items:center;justify-content:center}#pdfw .in{width:98vw;height:96dvh;background:var(--panel);color:var(--ink);border-radius:14px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,.35)}#pdfw .h{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid var(--line)}#pdfw .h b{font-size:17px}#pdfw .h .sp{flex:1}#pdfw .b{display:flex;flex-direction:column;flex:1;min-height:0}#pdfw aside{flex:none;max-height:38%;overflow:auto;padding:10px 14px;border-bottom:1px solid var(--line);display:flex;flex-direction:row;flex-wrap:wrap;gap:10px 16px;align-items:flex-end}#pdfw aside .grp{display:flex;gap:6px;align-items:flex-end}#pdfw aside label{display:flex;flex-direction:column;gap:3px;font-size:13px;margin:0}#pdfw aside label.ck{flex-direction:row;align-items:center;gap:6px}#pdfw aside button{min-height:36px}#pdfw aside .tg.on{background:var(--accent);color:#fff;border-color:var(--accent)}#pdfw aside .row2{display:flex;gap:6px}#pdfw aside .row2 button{padding:4px 12px}#pdfw aside .secs{flex:1 1 100%;display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center}#pdfw aside .secs h4{margin:0;font-size:13px}#pdfw aside .notice{margin:0;font-size:12px}#pdfw .pv{flex:1;min-height:0;overflow:auto;background:#cfd3da;padding:14px}#pdfw .sheet{background:#fff;margin:0 auto;box-shadow:0 2px 14px rgba(0,0,0,.3);overflow:hidden;box-sizing:border-box}#pdfw #pdf_fit{width:1060px;transform-origin:0 0}';
document.head.appendChild(st);
const PGCSS='.pg{background:#fff;color:#111;font:12px/1.4 Arial,Helvetica,sans-serif;width:1060px;padding:0;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}.pg h1{font-size:19px;margin:0 0 3px}.pg .sub{color:#555;margin-bottom:10px}.pg svg{width:100%;height:auto;display:block;margin:0 0 12px}.pg table{width:100%;border-collapse:collapse}.pg th,.pg td{border:1px solid #888;padding:4px 6px;text-align:left;vertical-align:top}.pg th{background:#eee}.pg td.r,.pg th.r{text-align:right;white-space:nowrap}.pg tr.g td{background:#dfe6ee;font-weight:bold}.pg tr.g small{display:block;font-weight:normal;color:#444}.pg tr.sb td{background:#eef1f5;font-weight:bold}.pg tfoot td{font-weight:bold;background:#f6f6f6}.pg .dv{color:#b3302a}.pg .dv.ok{color:#1f6b3d}';
const MON=['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
const SHORT={adv:'Аванс',mid:'Промежуточный платёж',fin:'Расчёт',full:'Оплата',x:'Доп. соглашение'};
const PAPER={A4:[210,297],A3:[297,420]};
const MM=3.7795,MG=8,PW=1060;
const num=v=>{const n=Number(String(v===null||v===undefined?'':v).split(' ').join('').split(',').join('.'));return isFinite(n)?n:0;};
const money=v=>{if(v===''||v===null||v===undefined)return '—';const n=Number(v);return isFinite(n)?n.toLocaleString('ru-RU',{maximumFractionDigits:2}):'—';};
const sgn=n=>(n>0?'+':(n<0?'−':''))+Math.abs(n).toLocaleString('ru-RU',{maximumFractionDigits:2});
const ruD=d=>d?String(d).slice(8,10)+'.'+String(d).slice(5,7)+'.'+String(d).slice(0,4):'';
const msg=e=>String((e&&e.message)||e||'неизвестная ошибка');
const alive=x=>x&&x.deleted!=='true'&&x.deleted!==true;
const jp=s=>{try{return JSON.parse(s||'{}')||{};}catch(e){return {};}};
const r2=n=>Math.round(n*100)/100;
const p2=n=>String(n).padStart(2,'0');
const cmp=(a,b)=>String(a.start).localeCompare(String(b.start))||String(a.title).localeCompare(String(b.title),'ru');
const sgetP=pid=>D.fcall('supplyGet',{projectId:pid},60000);
let L={types:[],stages:[],orders:[]};
function groupsNow(){
 const sm=state.sections||{},all=(state.tasks||[]).filter(t=>t.projectId===projectId),by=new Map(all.map(t=>[t.id,t]));
 const roots=all.filter(t=>!t.parentId&&sm[t.id]==='build').sort(cmp);
 const par=new Map(roots.map(t=>[t.id,t.id]));
 const find=x=>{while(par.get(x)!==x)x=par.get(x);return x;};
 const top=id=>{let t=by.get(id),n=0;while(t&&t.parentId&&n<12){t=by.get(t.parentId);n++;}return t?t.id:null;};
 all.forEach(t=>{const a=top(t.id);if(!a||!par.has(a))return;arr(t.deps).forEach(d=>{const b=top(d);if(!b||!par.has(b))return;const ra=find(a),rb=find(b);if(ra!==rb)par.set(ra,rb);});});
 const gm=new Map();
 roots.forEach(t=>{const r=find(t.id);if(!gm.has(r))gm.set(r,[]);gm.get(r).push(t);});
 return [...gm.values()].map(g=>({roots:g,ids:g.map(x=>x.id)})).sort((a,b)=>cmp(a.roots[0],b.roots[0]));
}
function contractFor(g){
 const tmap=new Map(L.types.filter(alive).map(t=>[t.id,t])),smap=new Map(L.stages.filter(alive).map(s=>[s.id,s]));
 for(const o of L.orders){
  if(!alive(o)||o.title!=='@H')continue;
  const s=smap.get(o.stageId),t=s&&tmap.get(s.typeId);
  if(!t||String(t.title).indexOf(CT)!==0)continue;
  const j=jp(o.note);
  if(g.ids.indexOf(j.g)>=0)return {H:o,t:t,name:String(t.title).slice(CT.length),sum:o.amount||'',j:j,company:t.partner||'',signed:o.payDate||''};
 }
 return null;
}
function payRows(g,c){
 const q=new Map();
 if(c)L.orders.filter(o=>alive(o)&&o.title==='@Q'&&o.stageId===c.H.stageId).forEach(o=>{const j=jp(o.note);if(j.t)q.set(j.t,{o:o,j:j,amount:o.amount,paid:!!j.pd,x:!!j.x,pv:(j.pv===undefined||j.pv===null)?'':String(j.pv)});});
 const ts=(state.tasks||[]).filter(t=>t.projectId===projectId);
 let src;
 if(g.roots.length>1)src=g.roots;
 else{const kids=ts.filter(t=>t.parentId===g.roots[0].id).sort(cmp);src=kids.length?kids:[g.roots[0]];}
 const base=c?num(c.sum):0;
 const all=src.map(t=>({t:t,q:q.get(t.id)||null}));
 all.forEach(r=>{r.x=!!(r.q&&r.q.x);});
 const reg=all.filter(r=>!r.x);
 reg.forEach((r,i)=>{r.role=reg.length===1?'full':(i===0?'adv':(i===reg.length-1?'fin':'mid'));});
 all.filter(r=>r.x).forEach(r=>{r.role='x';});
 const planOf=r=>(r.q&&r.q.amount!==''&&r.q.amount!==undefined)?num(r.q.amount):null;
 const eff=reg.filter(r=>r.role==='adv'||r.role==='mid').reduce((s,r)=>{const p=planOf(r)||0;return s+((r.q&&r.q.paid)?(r.q.pv!==''?num(r.q.pv):p):p);},0);
 all.forEach(r=>{
  r.paid=!!(r.q&&r.q.paid);
  r.paidAt=(r.q&&r.q.j.pa)||'';
  if(!c)r.plan=null;
  else if(r.role==='fin')r.plan=base?r2(base-eff):null;
  else if(r.role==='full')r.plan=base?base:null;
  else r.plan=planOf(r);
  r.fact=r.paid?((r.q.pv!==''&&r.q.pv!==undefined)?num(r.q.pv):(r.plan||0)):null;
  r.dev=(r.paid&&r.plan!==null)?r2(r.fact-r.plan):0;
 });
 const extra=all.filter(r=>r.x).reduce((s,r)=>s+(r.plan||0),0);
 const total=r2(base+extra),paid=r2(all.filter(r=>r.paid).reduce((s,r)=>s+(r.fact||0),0));
 return {rows:all,base:base,extra:extra,total:total,paid:paid,left:r2(total-paid),dev:r2(all.reduce((s,r)=>s+r.dev,0))};
}
function collect(){
 const bands=[...document.querySelectorAll('#content .fzg[data-sid]')];
 return groupsNow().map((g,i)=>{
  const c=contractFor(g),P=payRows(g,c);
  const band=bands.find(b=>g.ids.indexOf(b.dataset.sid)>=0),bt=band&&band.querySelector('.fzg-h b');
  const title=((bt&&bt.textContent)||'').trim()||(c&&c.name)||g.roots[0].title;
  return {i:i,g:g,c:c,P:P,title:title};
 });
}
const PP={fin:LS('dwPdfFin')!=='0',gantt:LS('dwPdfGantt')!=='0',sub:LS('dwPdfSub')==='1',paper:LS('dwPdfPaper')==='A3'?'A3':'A4',orient:LS('dwPdfOr')==='port'?'port':'land',per:'all',from:'',to:'',off:new Set(),secs:[]};
const stText=t=>t.status==='Готово'?'Выполнен':(t.status||'В работе');
function period(){
 const y=today().slice(0,4);
 if(PP.per==='year')return [y+'-01-01',y+'-12-31'];
 if(PP.per==='custom')return [PP.from||'0000-01-01',PP.to||'9999-12-31'];
 return ['0000-01-01','9999-12-31'];
}
function visible(){
 const pr=period();
 return PP.secs.filter(s=>!PP.off.has(s.i)).map(s=>({s:s,rows:s.P.rows.filter(r=>String(r.t.end)>=pr[0]&&String(r.t.start)<=pr[1])})).filter(x=>x.rows.length);
}
const nm=d=>Date.parse(d+'T00:00:00Z')/864e5;
const addM=d=>{const y=Number(d.slice(0,4)),m=Number(d.slice(5,7));return m===12?(y+1)+'-01-01':y+'-'+p2(m+1)+'-01';};
function ganttSvg(V){
 const td=today();
 let min='9999-12-31',max='0000-01-01';
 V.forEach(x=>x.rows.forEach(r=>{if(String(r.t.start)<min)min=String(r.t.start);if(String(r.t.end)>max)max=String(r.t.end);}));
 if(min>max)return '';
 const pr=period();
 if(PP.per!=='all'){if(pr[0]>'0000-01-01'&&min<pr[0])min=pr[0];if(pr[1]<'9999-12-31'&&max>pr[1])max=pr[1];}
 let outside=false;
 if(td<min){if(nm(min)-nm(td)<190)min=td;else outside=true;}
 if(td>max){if(nm(td)-nm(max)<190)max=td;else outside=true;}
 min=min.slice(0,7)+'-01';
 max=new Date(nm(addM(max.slice(0,7)+'-01'))*864e5-864e5).toISOString().slice(0,10);
 const n=nm(max)-nm(min)+1,LW=250,TW=800,W=LW+TW+10,RH=19,TOP=17;
 const px=TW/n,X=d=>LW+(nm(d<min?min:(d>max?max:d))-nm(min))*px;
 let step=0;
 for(const s of [1,2,5,10]){if(px*s>=13){step=s;break;}}
 const mw=px*30.4,mode=mw>=24?'m':(mw*3>=34?'q':'y');
 const HH=step?40:24,Y0=TOP+HH;
 const rowsL=[];
 const subs=(t,d)=>{(state.tasks||[]).filter(z=>z.parentId===t.id&&z.projectId===projectId).sort(cmp).forEach(z=>{rowsL.push({r:{t:z,sub:d,paid:false}});if(d<3)subs(z,d+1);});};
 V.forEach(x=>{rowsL.push({sec:x.s});x.rows.forEach(r=>{rowsL.push({r:r});if(PP.sub)subs(r.t,1);});});
 const H=Y0+rowsL.length*RH+6;
 let o='<svg viewBox="0 0 '+W+' '+H+'" xmlns="http://www.w3.org/2000/svg" font-family="Arial,Helvetica,sans-serif"><defs><marker id="ga" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="#7a5cc0"/></marker></defs>';
 o+='<rect x="0" y="'+TOP+'" width="'+W+'" height="'+(H-TOP)+'" fill="#fff" stroke="#999"/><rect x="0" y="'+TOP+'" width="'+W+'" height="'+HH+'" fill="#eee" stroke="#999"/>';
 if(step){
  for(let d=min;d<=max;d=new Date(nm(d)*864e5+864e5).toISOString().slice(0,10)){
   const wd=new Date(nm(d)*864e5).getUTCDay();
   if(wd===0||wd===6)o+='<rect x="'+X(d)+'" y="'+(TOP+HH)+'" width="'+px+'" height="'+(H-Y0)+'" fill="#f3f3f3"/>';
  }
 }
 const bounds=[];
 if(mode==='m'){for(let a=min;a<=max;a=addM(a))bounds.push(a);}
 else if(mode==='q'){for(let a=min;a<=max;a=addM(a)){const m=Number(a.slice(5,7));if(a===min||(m-1)%3===0)bounds.push(a);}}
 else{for(let a=min;a<=max;a=addM(a)){if(a===min||a.slice(5,7)==='01')bounds.push(a);}}
 const after=a=>mode==='m'?addM(a):(mode==='q'?(()=>{let b=addM(a);while(b<=max&&(Number(b.slice(5,7))-1)%3!==0)b=addM(b);return b;})():(()=>{let b=addM(a);while(b<=max&&b.slice(5,7)!=='01')b=addM(b);return b;})());
 bounds.forEach(a=>{
  const b=after(a),x1=X(a),x2=b>max?X(max)+px:X(b),w=x2-x1,m=Number(a.slice(5,7));
  o+='<line x1="'+x1+'" y1="'+TOP+'" x2="'+x1+'" y2="'+H+'" stroke="#bbb"/>';
  let lab='';
  if(mode==='m')lab=MON[m-1]+((m===1||a===min)&&w>=44?' '+a.slice(2,4):'');
  else if(mode==='q')lab=(Math.floor((m-1)/3)+1)+' кв'+(w>=60?' '+a.slice(2,4):'');
  else lab=a.slice(0,4);
  if(w>=lab.length*5.2+6)o+='<text x="'+(x1+w/2)+'" y="'+(TOP+(step?15:16))+'" font-size="'+(w>=lab.length*6.4+8?11:9)+'" text-anchor="middle" fill="#222" font-weight="bold">'+lab+'</text>';
 });
 if(step){
  o+='<line x1="0" y1="'+(TOP+22)+'" x2="'+W+'" y2="'+(TOP+22)+'" stroke="#ccc"/>';
  for(let d=min;d<=max;d=new Date(nm(d)*864e5+864e5).toISOString().slice(0,10)){
   const dd=Number(d.slice(8,10));
   if((dd-1)%step!==0)continue;
   o+='<text x="'+(X(d)+px/2)+'" y="'+(TOP+34)+'" font-size="'+(px>=16?9:8)+'" text-anchor="middle" fill="#444">'+dd+'</text>';
  }
 }
 const ys=new Map();
 rowsL.forEach((it,i)=>{
  const y=Y0+i*RH;
  if(it.sec){
   o+='<rect x="0" y="'+y+'" width="'+W+'" height="'+RH+'" fill="#dfe6ee"/><text x="6" y="'+(y+13)+'" font-size="11" font-weight="bold" fill="#111">'+E(String(it.sec.title).slice(0,46))+'</text>';
   return;
  }
  const r=it.r,t=r.t;
  ys.set(t.id,y+RH/2);
  o+='<line x1="0" y1="'+(y+RH)+'" x2="'+W+'" y2="'+(y+RH)+'" stroke="#e5e5e5"/><text x="'+(12+(r.sub||0)*10)+'" y="'+(y+13)+'" font-size="'+(r.sub?9:10)+'" fill="'+(r.sub?'#444':'#222')+'">'+E(String(t.title).slice(0,50)+(String(t.title).length>50?'…':''))+'</text>';
  const x1=X(String(t.start)),x2=Math.max(X(String(t.end))+px,x1+3);
  const col=t.status==='Готово'?'#2a9d8f':(t.status==='Пауза'?'#c9a227':'#5b6fd6');
  o+='<rect x="'+x1+'" y="'+(y+4)+'" width="'+Math.min(x2-x1,LW+TW-x1)+'" height="'+(RH-8)+'" rx="3" fill="'+col+'"/>';
  if(r.paid)o+='<text x="'+(Math.min(x2,LW+TW)+3)+'" y="'+(y+13)+'" font-size="9" fill="#1f6b3d">✓</text>';
 });
 rowsL.forEach((it,i)=>{
  if(!it.r)return;
  arr(it.r.t.deps).forEach(did=>{
   const ya=ys.get(did),yb=ys.get(it.r.t.id),a=state.tasks.find(z=>z.id===did);
   if(ya===undefined||!a)return;
   const xa=X(String(a.end))+px,xb=X(String(it.r.t.start)),xm=xa+3;
   o+='<path d="M'+xa+' '+ya+' H'+xm+' V'+yb+' H'+Math.max(xb,xm)+'" fill="none" stroke="#7a5cc0" stroke-width="1" marker-end="url(#ga)"/>';
  });
 });
 o+='<line x1="'+LW+'" y1="'+TOP+'" x2="'+LW+'" y2="'+H+'" stroke="#999"/>';
 if(td>=min&&td<=max){
  const x=X(td)+px/2,bw=210,bx=Math.min(Math.max(x-bw/2,LW),W-bw-2);
  o+='<line x1="'+x+'" y1="'+(TOP-3)+'" x2="'+x+'" y2="'+H+'" stroke="#d92b2b" stroke-width="1.6"/><rect x="'+bx+'" y="1" width="'+bw+'" height="13" rx="3" fill="#d92b2b"/><text x="'+(bx+bw/2)+'" y="11" font-size="9" fill="#fff" text-anchor="middle" font-weight="bold">Сегодня — дата сохранения '+ruD(td)+'</text>';
 }
 o+='</svg>';
 if(outside)o+='<div class="sub">Сегодня — дата сохранения '+ruD(td)+' вне выбранного периода.</div>';
 return o;
}
function tableHtml(V){
 const fin=PP.fin,cols=fin?10:5;
 let h='<table><thead><tr><th>№</th><th>Этап</th><th>Начало</th><th>Окончание</th><th>Статус этапа</th>'+(fin?'<th>Тип выплаты</th><th class="r">План, ₽</th><th class="r">Оплачено, ₽</th><th>Дата оплаты</th><th class="r">Разница, ₽</th>':'')+'</tr></thead><tbody>';
 let tPlan=0,tPaid=0,tLeft=0,tDev=0,any=false;
 V.forEach(x=>{
  const s=x.s,c=s.c,P=s.P,parts=[];
  if(c){if(c.company)parts.push('Подрядчик: '+E(c.company));if(c.j.n)parts.push('Представитель: '+E(c.j.n));if(c.j.p)parts.push(E(c.j.p));if(c.signed)parts.push('заключён '+ruD(c.signed));}
  h+='<tr class="g"><td colspan="'+cols+'">'+E(s.title)+(parts.length?'<small>'+parts.join(' · ')+'</small>':'')+(fin&&c&&c.sum!==''?'<small>Договор '+money(P.base)+' ₽'+(P.extra?' · доп. соглашения '+money(P.extra)+' ₽ · итого по плану '+money(P.total)+' ₽':'')+'</small>':'')+'</td></tr>';
  x.rows.forEach((r,i)=>{
   h+='<tr><td>'+(i+1)+'</td><td>'+E(r.t.title)+'</td><td>'+ruD(r.t.start)+'</td><td>'+ruD(r.t.end)+'</td><td>'+E(stText(r.t))+'</td>';
   if(fin)h+='<td>'+(c?E(SHORT[r.role]||''):'')+'</td><td class="r">'+(r.plan===null?'':money(r.plan))+'</td><td class="r">'+(r.paid?money(r.fact):'')+'</td><td>'+(r.paid?ruD(r.paidAt):'')+'</td><td class="r">'+(r.dev?'<span class="dv'+(r.dev<0?' ok':'')+'">'+sgn(r.dev)+'</span>':'')+'</td>';
   h+='</tr>';
  });
  if(fin&&c&&c.sum!==''){
   any=true;tPlan+=P.total;tPaid+=P.paid;tLeft+=Math.max(P.left,0);tDev+=P.dev;
   h+='<tr class="sb"><td colspan="6">Итого по разделу: '+(P.left<0?'переплата ':'осталось выплатить ')+money(Math.abs(P.left))+' ₽</td><td class="r">'+money(P.total)+'</td><td class="r">'+money(P.paid)+'</td><td></td><td class="r">'+(P.dev?sgn(P.dev):'')+'</td></tr>';
  }
 });
 h+='</tbody>';
 if(fin&&any)h+='<tfoot><tr><td colspan="6">Всего по выбранным разделам: осталось выплатить '+money(tLeft)+' ₽</td><td class="r">'+money(tPlan)+'</td><td class="r">'+money(tPaid)+'</td><td></td><td class="r">'+(tDev?sgn(tDev):'')+'</td></tr></tfoot>';
 return h+'</table>';
}
function pageHtml(){
 const V=visible(),pr=state.projects&&state.projects.find(p=>p.id===projectId);
 const name=(pr&&pr.name)||'Объект';
 if(!V.length)return '<div class="pg" id="pdf_pg"><h1>'+E(name)+'</h1><div class="sub">В выбранных настройках нет этапов.</div></div>';
 return '<div class="pg" id="pdf_pg"><h1>'+E(name)+'</h1><div class="sub">Строительно-монтажные работы • '+ruD(today())+'</div>'+(PP.gantt?ganttSvg(V):'')+'<div id="pdf_tb" contenteditable="true">'+tableHtml(V)+'</div></div>';
}
const dims=()=>{const p=PAPER[PP.paper];return PP.orient==='land'?{w:p[1],h:p[0]}:{w:p[0],h:p[1]};};
const scaleFor=ch=>{const d=dims();return Math.min(((d.w-2*MG)*MM)/PW,((d.h-2*MG)*MM)/Math.max(ch,1),2.5);};
function fit(){
 const sh=document.getElementById('pdf_sheet'),fi=document.getElementById('pdf_fit'),pane=document.getElementById('pdf_pv');
 if(!sh||!fi||!pane)return;
 const d=dims();
 sh.style.width=(d.w*MM)+'px';sh.style.height=(d.h*MM)+'px';sh.style.padding=(MG*MM)+'px';
 fi.style.transform='none';
 const s=scaleFor(fi.offsetHeight);
 fi.style.transform='scale('+s+')';
 sh.style.zoom=Math.min(1,(pane.clientWidth-30)/(d.w*MM));
 const e=document.getElementById('pdf_sc');
 if(e)e.textContent='Масштаб на листе: '+Math.round(s*100)+'%'+(s<0.45?'. Очень мелко: выберите A3, другую ориентацию или меньше разделов.':'');
}
function side(){
 const a=document.getElementById('pdf_side');
 if(!a)return;
 const seg=(k,v,t)=>'<button type="button" class="tg '+(PP[k]===v?'on':'')+'" data-ppv="'+k+':'+v+'">'+t+'</button>';
 a.innerHTML='<div class="grp"><div class="row2">'+seg('paper','A4','A4')+seg('paper','A3','A3')+'</div></div><div class="grp"><div class="row2">'+seg('orient','land','Горизонтально')+seg('orient','port','Вертикально')+'</div></div><div class="grp"><button type="button" class="tg '+(PP.gantt?'on':'')+'" data-pp="gantt">Гант сверху: '+(PP.gantt?'включён':'отключён')+'</button><button type="button" class="tg '+(PP.sub?'on':'')+'" data-pp="sub">Задачи и подзадачи на Ганте: '+(PP.sub?'показаны':'скрыты')+'</button><button type="button" class="tg '+(PP.fin?'on':'')+'" data-pp="fin">Финансы: '+(PP.fin?'включены':'отключены')+'</button></div><div class="grp"><label>Период<select id="pp_per"><option value="all"'+(PP.per==='all'?' selected':'')+'>Весь период</option><option value="year"'+(PP.per==='year'?' selected':'')+'>Текущий год</option><option value="custom"'+(PP.per==='custom'?' selected':'')+'>Свои даты</option></select></label>'+(PP.per==='custom'?'<label>С<input id="pp_from" type="date" value="'+E(PP.from)+'"></label><label>По<input id="pp_to" type="date" value="'+E(PP.to)+'"></label>':'')+'</div><div class="grp"><p class="notice" id="pdf_sc"></p></div><div class="secs"><h4>Разделы:</h4>'+PP.secs.map(s=>'<label class="ck"><input type="checkbox" data-ppsec="'+s.i+'" '+(PP.off.has(s.i)?'':'checked')+'><span>'+E(s.title)+'</span></label>').join('')+'</div>';
}
function build(){
 const pv=document.getElementById('pdf_pv');
 if(pv)pv.innerHTML='<div class="sheet" id="pdf_sheet"><div id="pdf_fit">'+pageHtml()+'</div></div>';
 side();
 fit();
}
async function openPdf(){
 if(document.getElementById('pdfw'))return;
 const pid=projectId;
 try{const d=await sgetP(pid);L={types:d.types||[],stages:d.stages||[],orders:d.orders||[]};}catch(e){toast('Не удалось загрузить данные оплаты: '+msg(e));}
 PP.secs=collect();PP.off=new Set();PP.per='all';
 if(!PP.secs.length){toast('Нет разделов для PDF');return;}
 const w=document.createElement('div');
 w.id='pdfw';
 w.innerHTML='<div class="in"><div class="h"><b>Сохранить в PDF</b><span class="sp"></span><button type="button" data-pp="close">Отмена</button><button type="button" class="primary" data-pp="save">Сохранить PDF</button></div><div class="b"><aside id="pdf_side"></aside><div class="pv" id="pdf_pv"></div></div></div><style>'+PGCSS+'</style>';
 document.body.appendChild(w);
 build();
 w.addEventListener('input',()=>{clearTimeout(w.__t);w.__t=setTimeout(fit,250);});
}
function savePdf(){
 const pg=document.getElementById('pdf_pg'),fi=document.getElementById('pdf_fit');
 if(!pg||!fi){toast('Нечего сохранять');return;}
 fit();
 const d=dims(),s=scaleFor((function(){const t=fi.style.transform;fi.style.transform='none';const h=fi.offsetHeight;fi.style.transform=t;return h;})());
 const c=pg.cloneNode(true);
 c.querySelectorAll('[contenteditable]').forEach(e=>e.removeAttribute('contenteditable'));
 const pr=state.projects&&state.projects.find(p=>p.id===projectId),title=((pr&&pr.name)||'Объект')+' — СМР — '+ruD(today());
 const f=document.createElement('iframe');
 f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';
 document.body.appendChild(f);
 const win=f.contentWindow,doc=win.document;
 const css=PGCSS+'@page{size:'+PP.paper+' '+(PP.orient==='land'?'landscape':'portrait')+';margin:0}html,body{margin:0;padding:0}.sheetp{width:'+d.w+'mm;height:'+(d.h-1)+'mm;padding:'+MG+'mm;box-sizing:border-box;overflow:hidden}.fitp{width:'+PW+'px;transform:scale('+s+');transform-origin:0 0}';
 doc.open();
 doc.write('<!doctype html><html><head><meta charset="utf-8"><title>'+E(title)+'</title><style>'+css+'</style></head><body><div class="sheetp"><div class="fitp">'+c.outerHTML+'</div></div></body></html>');
 doc.close();
 setTimeout(()=>{try{win.focus();win.print();}catch(e){toast('Не удалось открыть печать: '+msg(e));}setTimeout(()=>f.remove(),120000);},500);
}
function relabel(){
 document.querySelectorAll('[data-fzs="pdf"]').forEach(b=>b.setAttribute('data-fzs','pdf2'));
}
try{new MutationObserver(relabel).observe(document.body,{childList:true,subtree:true});}catch(e){}
relabel();
window.addEventListener('click',e=>{
 const t=e.target;
 if(!t||!t.closest)return;
 const b=t.closest('[data-fzs="pdf2"],[data-fzs="pdf"]');
 if(b){e.stopImmediatePropagation();e.preventDefault();openPdf();return;}
 const pb=t.closest('#pdfw [data-pp]');
 if(pb){
  const a=pb.dataset.pp;
  if(a==='close'){const w=document.getElementById('pdfw');if(w)w.remove();}
  else if(a==='save')savePdf();
  else if(a==='gantt'){PP.gantt=!PP.gantt;LS('dwPdfGantt',PP.gantt?'1':'0');build();}
  else if(a==='sub'){PP.sub=!PP.sub;LS('dwPdfSub',PP.sub?'1':'0');build();}
  else if(a==='fin'){PP.fin=!PP.fin;LS('dwPdfFin',PP.fin?'1':'0');build();}
  return;
 }
 const pv=t.closest('#pdfw [data-ppv]');
 if(pv){
  const kv=pv.dataset.ppv.split(':');
  PP[kv[0]]=kv[1];
  LS(kv[0]==='paper'?'dwPdfPaper':'dwPdfOr',kv[1]);
  side();fit();
 }
},true);
document.addEventListener('change',e=>{
 const t=e.target;
 if(!t||!t.closest||!t.closest('#pdfw'))return;
 if(t.id==='pp_per'){PP.per=t.value;build();}
 else if(t.id==='pp_from'){PP.from=t.value;build();}
 else if(t.id==='pp_to'){PP.to=t.value;build();}
 else if(t.dataset&&t.dataset.ppsec!==undefined){const i=Number(t.dataset.ppsec);if(t.checked)PP.off.delete(i);else PP.off.add(i);build();}
});
window.addEventListener('resize',()=>{if(document.getElementById('pdfw'))fit();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const w=document.getElementById('pdfw');if(w)w.remove();}});
})();
