'use strict';
/* «Не помню пароль»: запрос руководителю на экране входа и регистрации; у руководителя в «Команде» — сброс пароля или временный пароль. Требует обновлённого сервера (PwReset.gs). */
(function(){
if(typeof document==='undefined')return;
const st=document.createElement('style');
st.textContent='.pwf{margin-top:10px}.pwq{color:#e5484d;font-weight:600}.pwbox{margin:8px 0}.pwbox button{margin:2px 6px 2px 0}';
document.head.appendChild(st);
async function forgot(src){
 const el=document.getElementById(src);
 const em=((el&&el.value)||'').trim();
 if(!em){toast('Введите email в поле выше');if(el)el.focus();return;}
 await guarded(async()=>{
  const r=await call('pwForgot',{email:em});
  toast((r&&r.message)||'Запрос отправлен руководителю');
 });
}
function authUi(){
 const pf=document.getElementById('passform');
 if(pf&&!document.getElementById('pw_forgot')){
  const b=document.createElement('button');
  b.type='button';b.id='pw_forgot';b.className='pwf';b.textContent='Не помню пароль';
  pf.after(b);
  const n=document.createElement('p');
  n.className='notice';n.id='pw_note';
  n.textContent='Введите email и нажмите «Не помню пароль»: руководитель получит запрос, сбросит пароль или выдаст временный.';
  b.after(n);
 }
 const rf=document.getElementById('regform');
 if(rf&&!document.getElementById('pw_forgot2')){
  const b=document.createElement('button');
  b.type='button';b.id='pw_forgot2';b.className='pwf';b.textContent='Уже есть доступ, но не помню пароль';
  rf.after(b);
 }
}
function gen(){
 const al='abcdefghjkmnpqrstuvwxyz23456789';
 let s='';
 try{const a=new Uint32Array(8);crypto.getRandomValues(a);for(let i=0;i<8;i++)s+=al[a[i]%al.length];}
 catch(e){for(let i=0;i<8;i++)s+=al[Math.floor(Math.random()*al.length)];}
 return s;
}
function tempForm(u){
 showForm('<h2>Временный пароль</h2><p class="notice">'+esc(u.name)+' · '+esc(u.email)+'</p><label>Временный пароль<input id="pw_tmp" value="'+esc(gen())+'" minlength="6" maxlength="100" autocomplete="off" required></label><p class="notice">Передайте его сотруднику. После входа приложение попросит задать свой пароль.</p>',async()=>{
  const v=$('pw_tmp').value.trim();
  if(v.length<6)throw Error('Пароль не короче 6 символов');
  await call('pwAdminReset',{id:u.id,mode:'temp',temp:v});
  await reload();
  $('dialog').close();
  showForm('<h2>Временный пароль задан</h2><p class="notice">'+esc(u.name)+'</p><p style="font-size:22px;font-weight:700;letter-spacing:.05em;user-select:all">'+esc(v)+'</p><p class="notice">Скопируйте и передайте сотруднику. Текущие входы этого сотрудника завершены.</p>',async()=>{$('dialog').close();});
 });
}
function adminUi(){
 if(typeof view==='undefined'||view!=='users'||!state||!state.me||state.me.role!=='admin')return;
 const req=new Map((state.pwReq||[]).map(r=>[r.userId,r]));
 const c=document.getElementById('content');
 if(req.size&&c&&!c.querySelector('.pwban')){
  const g=c.querySelector('.grid');
  if(g){const p=document.createElement('p');p.className='notice pwq pwban';p.textContent='Запросов на сброс пароля: '+req.size;g.before(p);}
 }
 document.querySelectorAll('#content article.panel').forEach(a=>{
  const ed=a.querySelector('[data-action="userEdit"]');
  if(!ed||a.querySelector('.pwbox'))return;
  const id=ed.dataset.id,r=req.get(id);
  const box=document.createElement('div');
  box.className='pwbox';
  box.innerHTML=(r?'<p class="notice pwq">Не помнит пароль · запрос '+esc(String(r.at).slice(0,10).split('-').reverse().join('.'))+'</p>':'')+'<button type="button" data-pwa="reset" data-id="'+esc(id)+'">Сбросить пароль</button><button type="button" data-pwa="temp" data-id="'+esc(id)+'">Временный пароль</button>';
  ed.after(box);
 });
}
document.addEventListener('click',e=>{
 const t=e.target;
 if(!t||!t.closest)return;
 const b=t.closest('[data-pwa]');
 if(b){
  const u=state&&state.users.find(x=>x.id===b.dataset.id);
  if(!u)return;
  if(b.dataset.pwa==='reset'){
   if(!confirm('Сбросить пароль: '+u.name+'? Старый пароль перестанет работать. Человек войдёт по коду из письма и задаст новый.'))return;
   guarded(async()=>{await call('pwAdminReset',{id:u.id,mode:'reset'});await reload();toast('Пароль сброшен: '+u.name+'. Вход — по коду из письма.');});
  }else tempForm(u);
  return;
 }
 if(t.closest('#pw_forgot'))forgot('email');
 else if(t.closest('#pw_forgot2'))forgot('regemail');
});
const oR=render;
render=function(){
 const r=oR.apply(this,arguments);
 try{adminUi();}catch(e){}
 return r;
};
authUi();
if(typeof state!=='undefined'&&state)adminUi();
})();
