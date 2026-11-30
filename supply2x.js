'use strict';
/* Патч «Комплектации»: докупки как строки основной таблицы, подитоги этапов, PDF по этапам, оплата сметы частями, партнёрское вознаграждение получено, контакт представителя компании, без перерисовки при неизменённых данных.
   Берёт supply2.js, заменяет нужные функции и запускает. Если структура файла изменилась, запускается исходный supply2.js без изменений. */
(function(){
var src='';
try{var x=new XMLHttpRequest();x.open('GET','supply2.js?v='+Math.floor(Date.now()/300000),false);x.send();if(x.status===200)src=x.responseText;}catch(e){}
if(!src)return;
var DRAW=String.raw`function draw(){
 const b=S.box;
 if(!b||!document.body.contains(b))return;
 const a=document.activeElement;
 if(a&&b.contains(a)&&a.classList&&(a.classList.contains('s2_in')||a.classList.contains('s2_note')||a.id==='s2_new'))return;
 const h=html();
 if(b.__h===h&&b.querySelector('.s2'))return;
 const y=window.scrollY,nv=b.querySelector('#s2_new'),tv=nv?nv.value:'';
 b.innerHTML=h;b.__h=h;
 if(tv){const n2=b.querySelector('#s2_new');if(n2)n2.value=tv;}
 autosize();
 if(Math.abs(window.scrollY-y)>2)window.scrollTo(window.scrollX,y);
}
`;
var OH=String.raw`function ctParse(s){
 const t=String(s||''),pm=t.match(/(\+?\d[\d\s()\-]{5,})\s*$/);
 const p=pm?pm[1].trim():'';
 const n=t.slice(0,pm?pm.index:t.length).replace(/[,;\s]+$/,'').trim();
 return {n:n,p:p};
}
function ctOf(o){
 const r=S.orders.find(x=>String(x.title)===CT_T+o.id);
 if(r){const j=fj(r);return {id:r.id,n:String(j.n||''),p:String(j.p||'')};}
 const lm=om(o).info.match(CTRE);
 return lm?ctParse(lm[1]):null;
}
function infoClean(s){return String(s||'').replace(CTRE,'').trim();}
function ctText(o){const c=ctOf(o);return c?[c.n,c.p].filter(Boolean).join(', '):'';}
function ctHtml(o){
 const c=ctOf(o);
 if(!c||(!c.n&&!c.p))return '';
 return '<span class="sc-ct">'+(c.n?esc(c.n)+(c.p?' · ':''):'')+(c.p?'<a href="tel:'+esc(c.p.replace(/[^\d+]/g,''))+'">'+esc(c.p)+'</a>':'')+'</span>';
}
function offerHtml(o,i,ch){
 const m=om(o),win=!!ch&&ch.id===o.id,ed=S.canEdit,mi=infoClean(m.info);
 let tx='';
 if(mi)tx+='<p><i>Информация:</i> '+esc(mi)+'</p>';
 if(m.note)tx+='<p><i>Пояснение:</i> '+esc(m.note)+'</p>';
 if(o.fileUrl)tx+='<a href="'+esc(o.fileUrl)+'" target="_blank" rel="noopener noreferrer">Смета ↗</a>';
 if(!tx)tx='<i>Без пояснений</i>';
 const act=ed?'<div class="s2-oa">'+(win?'<button type="button" data-s2="unchoose" data-iid="'+esc(i.id)+'">Отменить выбор</button>':'<button type="button" class="primary" data-s2="choose" data-iid="'+esc(i.id)+'" data-oid="'+esc(o.id)+'">Выбрать</button>')+'<button type="button" data-s2="offerEdit" data-oid="'+esc(o.id)+'" title="Изменить">✎</button><button type="button" class="danger" data-s2="offerDel" data-oid="'+esc(o.id)+'" title="Удалить">×</button></div>':'<div></div>';
 return '<div class="s2-offer"><div class="s2-co">'+esc(o.company)+ctHtml(o)+'</div><div class="s2-pr">'+money(o.amount)+'</div><div class="s2-tx">'+tx+'</div>'+act+'</div>';
}
`;
var OF=String.raw`async function saveContact(item,oid,n,p){
 if(!/^[A-Za-z0-9_-]{8,100}$/.test(oid))return;
 const ex=S.orders.find(x=>String(x.title)===CT_T+oid);
 if(!n&&!p){if(ex)await supplyDo('orderDelete',{id:ex.id});return;}
 const note=JSON.stringify({n:n,p:p});
 const base={amount:'',discount:'',partner:'',payDate:'',deliveryDate:'',fileUrl:''};
 if(ex){await supplyDo('orderEdit',Object.assign({id:ex.id,title:ex.title,note:note},base));return;}
 const s=await ensureStage(item);
 await supplyDo('orderAdd',Object.assign({stageId:s.id,title:CT_T+oid,note:note},base));
}
function offerForm(item,offer){
 const m=offer?om(offer):{info:'',note:''};
 const ct=offer?ctOf(offer):null,info0=infoClean(m.info);
 showForm('<h2>'+(offer?'Предложение компании':'Новое предложение')+'</h2><p class="notice">'+esc(item.title)+'</p><label>Компания<input id="so_co" maxlength="150" value="'+esc(offer?offer.company:'')+'" required></label><div class="formgrid"><label>Представитель (имя)<input id="so_cn" maxlength="80" autocomplete="off" value="'+esc(ct?ct.n:'')+'"></label><label>Телефон представителя<input id="so_cp" type="tel" inputmode="tel" maxlength="40" placeholder="+7 900 000-00-00" autocomplete="off" value="'+esc(ct?ct.p:'')+'"></label></div><label>Цена, ₽<input id="so_am" inputmode="decimal" value="'+esc(offer?offer.amount:'')+'"></label><label>Информация (что входит, сроки, гарантия, условия)<textarea id="so_in" rows="3" maxlength="600">'+esc(info0)+'</textarea></label><label>Пояснение (комментарий к этому предложению)<textarea id="so_nt" rows="3" maxlength="600">'+esc(m.note)+'</textarea></label><label>Ссылка на смету (необязательно)<input id="so_url" type="url" maxlength="500" placeholder="https://…" value="'+esc(offer?offer.fileUrl:'')+'"></label>',async()=>{
  const co=$('so_co').value.trim();
  if(!co)throw Error('Укажите компанию');
  const info=$('so_in').value.trim(),note=$('so_nt').value.trim(),cn=$('so_cn').value.trim(),cp=$('so_cp').value.trim();
  const p={company:co,amount:norm($('so_am').value),fileUrl:$('so_url').value.trim(),fileName:encMeta(info,note),info:info,note:note};
  let oid='';
  if(offer){p.id=offer.id;await supplyDo('offerEdit',p);oid=String(offer.id);}
  else{p.itemId=item.id;const r=await supplyDo('offerAdd',p);oid=String(r&&r.id?r.id:(r||''));}
  try{await saveContact(item,oid,cn,cp);}catch(e){toast('Предложение сохранено, но контакт не записался: '+(e.message||String(e)));}
  $('dialog').close();
  await load();draw();
  const saved=offer?S.offers.find(x=>x.id===offer.id):S.offers.filter(x=>x.itemId===item.id).pop();
  if(saved&&(info||note)){const g=om(saved);if(g.info!==info||g.note!==note)toast('Сервер сохранил пояснения не полностью. Нужно обновить серверную часть (Code.gs).');}
 });
}
`;
var A=String.raw`function mkIn(cls,attr,k,v,ph,date,dis){return '<input class="'+cls+'" '+attr+' data-k="'+k+'"'+(date?' type="date"':' inputmode="decimal"')+' value="'+esc(v)+'" placeholder="'+esc(ph)+'"'+dis+'>';}
function mainRow(i,ch){
 const a=num(ch.amount),f=i.final===''||i.final===null||i.final===undefined?a:num(i.final),iid='data-iid="'+esc(i.id)+'"',dis=S.canEdit?'':' disabled';
 return '<div class="s2-a m"><div><b>Основная смета</b></div>'
 +'<div data-l="Оплата">'+mkIn('s2_in',iid,'payDate',i.payDate||'','',1,dis)+'</div><div data-l="Доставка">'+mkIn('s2_in',iid,'deliveryDate',i.deliveryDate||'','',1,dis)+'</div>'
 +'<div class="r" data-l="Смета">'+money(a)+'</div><div class="r" data-l="Скидка">'+money(a-f)+'</div>'
 +'<div class="r" data-l="Партнёрские">'+mkIn('s2_in',iid,'partner',i.partner,'0',0,dis)+'</div><div class="r" data-l="Итого">'+mkIn('s2_in',iid,'final',i.final,a,0,dis)+'</div><div class="s2-oa"></div></div>';
}
function addRow(o){
 const ed=S.canEdit,id=esc(o.id),rid='data-rid="'+id+'"',dis=ed?'':' disabled',a=num(o.amount),emp=(o.amount===''||o.amount===null||o.amount===undefined)&&(o.discount===''||o.discount===null||o.discount===undefined);
 return '<div class="s2-a"><div>'+esc(o.title)+(o.note?'<small>'+esc(o.note)+'</small>':'')+(o.fileUrl?'<small><a href="'+esc(o.fileUrl)+'" target="_blank" rel="noopener noreferrer">Файл ↗</a></small>':'')+'</div>'
 +'<div data-l="Оплата">'+mkIn('s2_ao',rid,'payDate',o.payDate||'','',1,dis)+'</div><div data-l="Доставка">'+mkIn('s2_ao',rid,'deliveryDate',o.deliveryDate||'','',1,dis)+'</div>'
 +'<div class="r" data-l="Смета">'+mkIn('s2_ao',rid,'amount',o.amount,'0',0,dis)+'</div><div class="r" data-l="Скидка">'+money(o.discount)+'</div>'
 +'<div class="r" data-l="Партнёрские">'+mkIn('s2_ao',rid,'partner',o.partner,'0',0,dis)+'</div><div class="r" data-l="Итого">'+mkIn('s2_ao',rid,'total',emp?'':String(Math.round((a-num(o.discount))*100)/100),'0',0,dis)+'</div>'
 +(ed?'<div class="s2-oa"><button type="button" data-s2="orderEdit" data-rid="'+id+'" title="Изменить">✎</button><button type="button" class="danger" data-s2="orderDel" data-rid="'+id+'" title="Удалить">×</button></div>':'<div></div>')+'</div>';
}
function finalOf(i,ch){const a=num(ch.amount);return i.final===''||i.final===null||i.final===undefined?a:num(i.final);}
function fj(o){try{return JSON.parse(o.note||'{}')||{};}catch(e){return {};}}
function payList(i){return finOf(i).filter(o=>String(o.title)===FIN_T+'p').map(o=>{const j=fj(o);return {id:o.id,a:num(j.a),d:String(j.d||'')};}).sort((x,y)=>x.d.localeCompare(y.d));}
function recOf(i){const o=finOf(i).find(o=>String(o.title)===FIN_T+'r');if(!o)return null;const j=fj(o);return {id:o.id,a:j.a===undefined||j.a===null?'':String(j.a),d:String(j.d||'')};}
function finBlock(i,ch){
 const ed=S.canEdit,iid=esc(i.id),f=finalOf(i,ch),pays=payList(i),paid=pays.reduce((s,x)=>s+x.a,0),left=Math.round((f-paid)*100)/100,rec=recOf(i),dis=ed?'':' disabled';
 let h='<div class="s2-fin"><div class="s2-fl"><b>Оплата сметы</b><span>итого '+money(f)+'</span><span>оплачено <b>'+money(paid)+'</b></span><span class="'+(left>0?'due':'okk')+'">остаток <b>'+money(Math.max(left,0))+'</b></span>'+(left<0?'<span>переплата <b>'+money(-left)+'</b></span>':'')+(ed&&left>0?'<button type="button" data-fn="payAdd" data-iid="'+iid+'">+ Оплата</button>':'')+'</div>';
 pays.forEach(p=>{h+='<div class="s2-pl"><span>'+esc(ruD(p.d)||'—')+'</span><span>'+money(p.a)+'</span>'+(ed?'<button type="button" class="danger" data-fn="payDel" data-rid="'+esc(p.id)+'" title="Удалить оплату">×</button>':'')+'</div>';});
 h+='<div class="s2-pr2"><label class="check"><input type="checkbox" class="fn_rc" data-iid="'+iid+'"'+(rec?' checked':'')+dis+'><span>Партнёрское вознаграждение получено</span></label>';
 if(rec)h+='<label>Сумма, ₽<input class="fn_ra" data-iid="'+iid+'" inputmode="decimal" value="'+esc(rec.a)+'" placeholder="'+esc(i.partner||'0')+'"'+dis+'></label><label>Дата получения<input type="date" class="fn_rd" data-iid="'+iid+'" value="'+esc(rec.d)+'"'+dis+'></label>';
 return h+'</div></div>';
}
function finLine(i,ch){
 const pays=payList(i),rec=recOf(i);
 if(!pays.length&&!rec)return '';
 const f=finalOf(i,ch),paid=pays.reduce((s,x)=>s+x.a,0);
 let t='';
 if(pays.length)t+='<b>Оплата сметы:</b> '+pays.map(x=>esc(ruD(x.d))+' — '+money(x.a)).join('; ')+'. Остаток '+money(Math.max(0,Math.round((f-paid)*100)/100))+'. ';
 if(rec)t+='<b>Партнёрские получены:</b> '+money(rec.a)+(rec.d?' ('+esc(ruD(rec.d))+')':'');
 return '<tr class="n"><td></td><td colspan="8">'+t+'</td></tr>';
}
function payForm(item){
 const ch=chosenOf(item);
 if(!ch)return;
 const f=finalOf(item,ch),paid=payList(item).reduce((s,x)=>s+x.a,0),left=Math.round((f-paid)*100)/100;
 showForm('<h2>Оплата сметы</h2><p class="notice">'+esc(item.title)+' · '+esc(ch.company)+'</p><p class="notice">Итого '+money(f)+' · оплачено '+money(paid)+' · остаток <b>'+money(left)+'</b></p><label class="check"><input type="radio" name="fn_m" value="full" checked><span>Оплата полностью (остаток '+money(left)+')</span></label><label class="check"><input type="radio" name="fn_m" value="part"><span>Оплата частью</span></label><label id="fn_sw" class="hidden">Сумма оплаты, ₽<input id="fn_sum" inputmode="decimal"></label><p class="notice" id="fn_rest"></p><label>Дата оплаты<input id="fn_date" type="date" value="'+today()+'" required></label>',async()=>{
  const part=document.querySelector('input[name="fn_m"]:checked').value==='part';
  const d=$('fn_date').value;
  if(!d)throw Error('Укажите дату оплаты');
  let amt=left;
  if(part){
   amt=num(norm($('fn_sum').value));
   if(!(amt>0))throw Error('Укажите сумму оплаты');
   if(amt>left+0.004)throw Error('Сумма больше остатка ('+money(left)+')');
  }else if(!(left>0))throw Error('Остатка нет');
  const s=await ensureStage(item);
  await supplyDo('orderAdd',{stageId:s.id,title:FIN_T+'p',note:JSON.stringify({a:String(Math.round(amt*100)/100),d:d}),amount:'',discount:'',partner:'',payDate:'',deliveryDate:'',fileUrl:''});
  $('dialog').close();
  await load();draw();
 });
 const upd=()=>{
  const part=document.querySelector('input[name="fn_m"]:checked').value==='part';
  $('fn_sw').classList.toggle('hidden',!part);
  const r=part?Math.round((left-num(norm($('fn_sum').value)))*100)/100:0;
  $('fn_rest').textContent=part?'Останется оплатить: '+money(Math.max(r,0))+(r<0?' (сумма больше остатка)':''):'После оплаты остаток: '+money(0);
 };
 document.querySelectorAll('input[name="fn_m"]').forEach(r=>r.addEventListener('change',upd));
 $('fn_sum').addEventListener('input',upd);
 upd();
}
function itemHtml(i){
 const offs=S.offers.filter(o=>o.itemId===i.id),ch=chosenOf(i),iid=esc(i.id),ed=S.canEdit;
 const stt=ch?'ok':(offs.length?'wait':'none'),cm=matchCat(i.title);
 let h='<section class="s2-item"><div class="s2-h"><span class="s2-dot '+stt+'" title="'+(ch?'Компания выбрана':offs.length?'Идёт тендер':'Предложений нет')+'"></span><div class="s2-t"><b>'+esc(i.title)+'</b></div>';
 if(ed)h+='<div class="s2-ha"><button type="button" data-s2="itemRename" data-iid="'+iid+'" title="Переименовать">✎</button><button type="button" class="danger" data-s2="itemDel" data-iid="'+iid+'" title="Удалить позицию">×</button></div>';
 h+='</div>';
 const nt=noteOf(i);
 if(ed||nt)h+='<label class="s2-note"><span>Пояснение / заметка</span><textarea class="s2_note" data-iid="'+iid+'" rows="1" maxlength="2000" placeholder="Заметки для себя по этой позиции" '+(ed?'':'readonly')+'>'+esc(nt)+'</textarea></label>';
 if(cm)h+='<details class="s2-hint"><summary>Пояснения к закупке</summary><dl>'+LBL.map((l,k)=>'<dt>'+esc(l)+'</dt><dd>'+esc(cm.r[k+1]||'')+'</dd>').join('')+'</dl></details>';
 const showAll=!ch||S.open[i.id];
 if(ch){
  const ad=addonsOf(i),b=block(i,ch),m=om(ch),mi=infoClean(m.info);
  h+='<div class="s2-win"><div class="s2-wh"><span class="s2-badge">Прошла отбор</span><b>'+esc(ch.company)+'</b>'+ctHtml(ch)+'<span class="sp"></span>'+(ed?'<button type="button" data-s2="unchoose" data-iid="'+iid+'">Отменить выбор</button><button type="button" data-s2="offerEdit" data-oid="'+esc(ch.id)+'" title="Изменить">✎</button>':'')+'</div>';
  if(mi||m.note||ch.fileUrl)h+='<div class="s2-tx" style="margin-top:6px">'+(mi?'<p><i>Информация:</i> '+esc(mi)+'</p>':'')+(m.note?'<p><i>Пояснение:</i> '+esc(m.note)+'</p>':'')+(ch.fileUrl?'<a href="'+esc(ch.fileUrl)+'" target="_blank" rel="noopener noreferrer">Смета ↗</a>':'')+'</div>';
  h+='<div class="s2-a h"><div></div><div>Оплата</div><div>Доставка</div><div class="r">Смета</div><div class="r">Скидка</div><div class="r">Партнёрские</div><div class="r">Итого</div><div></div></div>'+mainRow(i,ch)+finBlock(i,ch)+ad.map(addRow).join('');
  if(ed)h+='<div class="s2-addh"><button type="button" data-s2="addonAdd" data-iid="'+iid+'">+ Докупка</button></div>';
  h+='<div class="s2-blk"><span>Итого по позиции</span><span>смета <b>'+money(b.a)+'</b></span><span>скидка <b>'+money(b.d)+'</b></span><span>партнёрские <b>'+money(b.p)+'</b></span><span>итого <b class="big">'+money(b.n)+'</b></span></div></div>';
  const others=offs.filter(o=>o.id!==ch.id);
  if(others.length)h+='<div class="s2-ft"><button type="button" data-s2="toggle" data-iid="'+iid+'">'+(S.open[i.id]?'Скрыть остальных':'Остальные участники тендера ('+others.length+')')+'</button></div>';
  if(S.open[i.id])h+='<div class="s2-tend">'+others.map(o=>offerHtml(o,i,ch)).join('')+'</div>';
 }else{
  h+='<div class="s2-cap">Тендер'+(offs.length?' — '+offs.length+' '+(offs.length===1?'предложение':'предложений'):'')+'</div><div class="s2-tend">'+offs.map(o=>offerHtml(o,i,ch)).join('')+(offs.length?'':'<p class="notice" style="margin:0">Предложений пока нет. Добавьте компании, цены и пояснения, затем выберите одну.</p>')+'</div>';
 }
 if(ed&&(showAll||!ch))h+='<div class="s2-ft"><button type="button" data-s2="offerAdd" data-iid="'+iid+'">+ Компания в тендер</button></div>';
 return h+'</section>';
}
`;
var B=String.raw`function sub(list){const t={a:0,d:0,n:0,p:0,none:0};list.forEach(i=>{const ch=chosenOf(i);if(!ch){t.none++;return;}const b=block(i,ch);t.a+=b.a;t.d+=b.d;t.n+=b.n;t.p+=b.p;});return t;}
function html(){
 const ed=S.canEdit;
 let h='<div class="s2"><div class="s2-bar">'+(ed?'<input id="s2_new" placeholder="Позиция или несколько через запятую: плитка, кухня, двери" maxlength="400"><button type="button" class="primary" data-s2="itemAdd">+ Позиция</button>':'')+'<button type="button" data-s2="pdf">Сохранить в PDF</button></div>';
 if(!S.items.length)h+='<p class="notice">Позиций пока нет. '+(ed?'Нажмите «+ Позиция»: выберите из списка по этапам или впишите свои.':'')+'</p>';
 const order=(S.cat||[]).map(g=>g[0]).concat(['Свои позиции']),by={};
 S.items.forEach(i=>{const g=groupOf(i);(by[g]=by[g]||[]).push(i);});
 order.concat(Object.keys(by).filter(k=>order.indexOf(k)<0)).forEach(g=>{
  const list=by[g];if(!list||!list.length)return;
  const done=list.filter(i=>chosenOf(i)).length,s=sub(list);
  h+='<div class="s2-g"><h3>'+esc(g)+'</h3><small>выбрано '+done+' из '+list.length+'</small></div><div class="s2-list">'+list.map(itemHtml).join('')+'</div>'
  +'<div class="s2-blk s2-sub"><span>Подитог этапа «'+esc(g)+'»'+(s.none?' · без выбора: '+s.none:'')+'</span><span>смета <b>'+money(s.a)+'</b></span><span>скидка <b>'+money(s.d)+'</b></span><span>партнёрские <b>'+money(s.p)+'</b></span><span>итого <b class="big">'+money(s.n)+'</b></span></div>';
 });
 if(S.items.length){
  const t=totals();
  h+='<div class="s2-tot"><div style="grid-column:1/-1">Итого по всем этапам</div><div>Смета с докупками<b>'+money(t.a)+'</b></div><div>Скидка<b>'+money(t.d)+'</b></div><div>Итого после скидки<b>'+money(t.n)+'</b></div><div>Партнёрские<b>'+money(t.p)+'</b></div><div>Позиций без выбора<b>'+t.none+'</b></div></div>';
 }
 return h+archive()+'</div>';
}
`;
var C=String.raw`function printPdf(){
 const d=new Date(),ds=p2(d.getDate())+'.'+p2(d.getMonth()+1)+'.'+d.getFullYear(),t=totals();
 const order=(S.cat||[]).map(g=>g[0]).concat(['Свои позиции']),by={};
 S.items.forEach(i=>{const g=groupOf(i);(by[g]=by[g]||[]).push(i);});
 const sr=(label,s,cls)=>'<tr class="'+cls+'"><td colspan="5">'+label+'</td><td class="r">'+money(s.a)+'</td><td class="r">'+money(s.d)+'</td><td class="r">'+money(s.n)+'</td><td class="r">'+money(s.p)+'</td></tr>';
 let n=0,rows='';
 order.concat(Object.keys(by).filter(k=>order.indexOf(k)<0)).forEach(g=>{
  const list=by[g];if(!list||!list.length)return;
  rows+='<tr class="g"><td colspan="9">'+esc(g)+'</td></tr>';
  list.forEach(i=>{
   n++;
   const ch=chosenOf(i),nt=noteOf(i);
   const ntr=nt?'<tr class="n"><td></td><td colspan="8"><b>Пояснение:</b> '+esc(nt).replace(/\n/g,'<br>')+'</td></tr>':'';
   if(!ch){rows+='<tr><td>'+n+'</td><td>'+esc(i.title)+'</td><td colspan="7">компания не выбрана</td></tr>'+ntr;return;}
   const a=num(ch.amount),f=i.final===''||i.final===null||i.final===undefined?a:num(i.final);
   rows+='<tr><td>'+n+'</td><td>'+esc(i.title)+'</td><td>'+esc(ch.company)+'</td><td class="r">'+esc(ruD(i.payDate))+'</td><td class="r">'+esc(ruD(i.deliveryDate))+'</td><td class="r">'+money(a)+'</td><td class="r">'+money(a-f)+'</td><td class="r">'+money(f)+'</td><td class="r">'+money(i.partner)+'</td></tr>';
   rows+=finLine(i,ch);
   addonsOf(i).forEach(o=>{rows+='<tr class="s"><td></td><td>Докупка: '+esc(o.title)+(o.note?' ('+esc(o.note)+')':'')+'</td><td></td><td class="r">'+esc(ruD(o.payDate))+'</td><td class="r">'+esc(ruD(o.deliveryDate))+'</td><td class="r">'+money(o.amount)+'</td><td class="r">'+money(o.discount)+'</td><td class="r">'+money(num(o.amount)-num(o.discount))+'</td><td class="r">'+money(o.partner)+'</td></tr>';});
   const m=om(ch),mi=infoClean(m.info),ct=ctText(ch);
   if(mi||m.note||ct)rows+='<tr class="n"><td></td><td colspan="8">'+(mi?'<b>Информация:</b> '+esc(mi)+' ':'')+(ct?'<b>Контакт:</b> '+esc(ct)+' ':'')+(m.note?'<b>Пояснение к предложению:</b> '+esc(m.note):'')+'</td></tr>';
   rows+=ntr;
  });
  rows+=sr('Подитог этапа «'+esc(g)+'»',sub(list),'sb');
 });
 const w=window.open('','_blank');
 if(!w){toast('Разрешите всплывающие окна для этого сайта');return;}
 w.document.write('<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Комплектация — '+esc(S.name)+'</title><style>body{font:12px/1.4 Arial,Helvetica,sans-serif;color:#111;margin:14mm 10mm}h1{font-size:18px;margin:0 0 4px}.sub{color:#555;margin-bottom:14px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #888;padding:5px 7px;text-align:left;vertical-align:top}th{background:#eee}td.r,th.r{text-align:right;white-space:nowrap}tr.g td{background:#dfe6ee;font-weight:bold}tr.sb td{background:#eef1f5;font-weight:bold}tfoot td{font-weight:bold;background:#f6f6f6}tr.s td{background:#f1f2f6}tr.n td{background:#fafafa;font-size:11px;color:#333}@page{size:A4 landscape;margin:10mm}</style></head><body><h1>'+esc(S.name)+'</h1><div class="sub">Комплектация • '+ds+'</div><table><thead><tr><th>№</th><th>Позиция</th><th>Компания</th><th class="r">Оплата</th><th class="r">Доставка</th><th class="r">Смета</th><th class="r">Скидка</th><th class="r">Итого</th><th class="r">Партнёрские</th></tr></thead><tbody>'+rows+'</tbody><tfoot>'+sr('Итого по всем этапам',t,'')+'</tfoot></table></body></html>');
 w.document.close();
 setTimeout(()=>{try{w.focus();w.print();}catch(e){}},400);
}
(function(){
 const s=document.createElement('style');
 s.textContent='.s2-co{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px}.sc-ct{font-weight:400;font-size:13px;color:var(--muted);white-space:nowrap}.sc-ct a{color:inherit}.s2-fin{margin-top:6px;border-top:1px solid var(--line);padding-top:8px;font-size:13px}.s2-fl{display:flex;flex-wrap:wrap;gap:4px 16px;align-items:center;color:var(--muted)}.s2-fl b{color:var(--ink)}.s2-fl .due b{color:#b5584f}.s2-fl button{min-height:32px;padding:3px 10px}.s2-pl{display:flex;gap:14px;align-items:center;margin:4px 0 0;padding-left:8px}.s2-pl button{min-width:30px;min-height:30px;padding:2px 8px}.s2-pr2{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:flex-end;margin-top:8px}.s2-pr2 label{margin:0}.s2-pr2 input.fn_ra{width:130px}.s2-pr2 input.fn_rd{width:150px}';
 document.head.appendChild(s);
})();
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-fn]');
 if(!b)return;
 if(b.dataset.fn==='payAdd'){const i=S.items.find(x=>x.id===b.dataset.iid);if(i)payForm(i);return;}
 if(b.dataset.fn==='payDel'){
  if(!confirm('Удалить запись об оплате?'))return;
  run(async()=>{await supplyDo('orderDelete',{id:b.dataset.rid});});
 }
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(!el||!el.classList)return;
 const cls=['fn_rc','fn_ra','fn_rd'].find(c=>el.classList.contains(c));
 if(!cls)return;
 const i=S.items.find(x=>x.id===el.dataset.iid);
 if(!i)return;
 const rec=recOf(i);
 if(cls==='fn_rc'){
  if(el.checked){
   if(rec)return;
   run(async()=>{const s=await ensureStage(i);await supplyDo('orderAdd',{stageId:s.id,title:FIN_T+'r',note:JSON.stringify({a:num(i.partner)?String(num(i.partner)):'',d:today()}),amount:'',discount:'',partner:'',payDate:'',deliveryDate:'',fileUrl:''});});
  }else if(rec){
   run(async()=>{await supplyDo('orderDelete',{id:rec.id});});
  }
  return;
 }
 if(!rec)return;
 const box=el.closest('.s2-pr2'),a=box.querySelector('.fn_ra').value,d=box.querySelector('.fn_rd').value;
 run(async()=>{await supplyDo('orderEdit',{id:rec.id,title:FIN_T+'r',payDate:'',deliveryDate:'',amount:'',discount:'',partner:'',fileUrl:'',note:JSON.stringify({a:norm(a),d:d})});});
});
`;
var CH=String.raw`if(el.classList.contains('s2_ao')){
  const o=S.orders.find(x=>x.id===el.dataset.rid);
  if(!o)return;
  const k=el.dataset.k,v=el.value;
  const p={id:o.id,title:o.title,payDate:o.payDate||'',deliveryDate:o.deliveryDate||'',amount:norm(o.amount),discount:norm(o.discount),partner:norm(o.partner),fileUrl:o.fileUrl||'',note:o.note||''};
  if(k==='payDate'||k==='deliveryDate')p[k]=v;
  else if(k==='amount')p.amount=norm(v);
  else if(k==='partner')p.partner=norm(v);
  else if(k==='total'){const t=norm(v);if(t===''){p.discount='';}else{const a=num(p.amount),dd=a-num(t);if(!a||dd<0){p.amount=t;p.discount='';}else p.discount=String(Math.round(dd*100)/100);}}
  el.blur();
  guarded(async()=>{await supplyDo('orderEdit',p);await load();draw();});
  return;
 }
 if(el.classList.contains('s2_in')){`;
var FIN0=String.raw`const FIN_T='@ф:',CT_T='@к:',CTRE=/(?:^|\s)Контакт:\s*([^\n]*?)\s*$/;const isFin=o=>{const t=String(o.title||'');return t.indexOf(FIN_T)===0||t.indexOf(CT_T)===0;};const finOf=i=>ordersRaw(i).filter(isFin);const addonsOf=i=>ordersRaw(i).filter(o=>!isNote(o)&&!isFin(o));`;
function cut(s,a,b,rep){var i=s.indexOf(a),j=s.indexOf(b,i+1);if(i<0||j<0)return null;return s.slice(0,i)+rep+s.slice(j);}
function swap(s,a,rep){var i=s.indexOf(a);if(i<0||s.indexOf(a,i+1)>=0)return null;return s.slice(0,i)+rep+s.slice(i+a.length);}
var out=src;
var steps=[
 function(s){return swap(s,"const addonsOf=i=>ordersRaw(i).filter(o=>!isNote(o));",FIN0);},
 function(s){return cut(s,'function offerHtml(o,i,ch){','function addRow(o){',OH);},
 function(s){return cut(s,'function offerForm(item,offer){','function addonForm(',OF);},
 function(s){return cut(s,'function addRow(o){','function archive(',A);},
 function(s){return cut(s,'function html(){','function autosize(',B);},
 function(s){return cut(s,'function draw(){','window.renderSupply=function(box,pid){',DRAW);},
 function(s){return cut(s,'function printPdf(){',"document.addEventListener('click',",C);},
 function(s){return swap(s,"if(el.classList.contains('s2_in')){",CH);},
 function(s){return swap(s,"a.classList.contains('s2_in')||","a.classList.contains('s2_in')||a.classList.contains('s2_ao')||");}
];
for(var k=0;k<steps.length;k++){var r=steps[k](out);if(r===null){out=src;if(window.console)console.warn('supply2 patch: шаг '+(k+1)+' не применён, работает исходная версия');break;}out=r;}
(0,Function)(out)();
})();
