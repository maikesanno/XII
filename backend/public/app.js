
/* ---------- STATE ---------- */
const LS='beatvault_v1';
// localStorage может быть заблокирован (sandbox-iframe превью) — работаем в памяти
const store=(()=>{try{const t='__bv';localStorage.setItem(t,'1');localStorage.removeItem(t);return localStorage;}catch(e){const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};}})();
let S=JSON.parse(store.getItem(LS)||'null')||{user:null,plan:'free',billing:'m',credits:0,licenses:0,downloads:0,favs:[],tickets:[],ref:7,licSeq:1000};
function save(){store.setItem(LS,JSON.stringify(S));syncTop();}
function toast(t){const e=document.getElementById('toast');e.textContent=t;e.classList.add('show');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('show'),2600);}
function openModal(id){document.getElementById(id).classList.add('open');}
function closeModal(id){document.getElementById(id).classList.remove('open');}
document.addEventListener('click',e=>{if(e.target.classList.contains('modal'))e.target.classList.remove('open');});
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.modal.open').forEach(m=>m.classList.remove('open'));});

/* ---------- WAVE ---------- */
(function(){const w=document.getElementById('wave');if(!w)return;let seed=42;const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};for(let i=0;i<44;i++){const bar=document.createElement('i');bar.style.height=(14+rand()*42)+'px';bar.style.animation='none';bar.style.opacity=.35+rand()*.6;w.appendChild(bar);}})();

/* ---------- DATA (demo) ---------- */
const SECTIONS=[['plugins','Плагины'],['kits','Драм-киты'],['samples','Сэмплы'],['midi','MIDI'],['presets','Пресеты'],['projects','Проекты'],['themes','Темы'],['banks','Банки'],['connects','Коннекты']];
const NAMES={
 plugins:['Saturator X','Tape Warmth','Glue Comp','Air EQ','Vocal Rider','Bass Tuner','Stereo Widener','Limiter Pro','Chorus Vintage','Reverb Space'],
 kits:['Trap Essentials','Boom Bap Kit','Drill Pack','LoFi Drums','Afro Percussion','Hardwave Kit','Jerk Drums','Soul Kit'],
 samples:['Dark Piano Loops','Vocal Chops','808 One-Shots','Guitar Plucks','Synth Pads','Rain Ambience','Vinyl Crackle','Strings'],
 midi:['Piano Chords','Trap Melodies','Drill Basses','LoFi Keys','Arp Patterns','Chord Progressions'],
 presets:['Vocal Trap','Vocal Pop','Master Loud','Master Warm','Synth Lead','Bass Growl','Drums Punch','Guitar Clean'],
 projects:['Beat Template','Mix Template','Vocal Chain Project','Mastering Project'],
 themes:['Neon Studio','Paper Brutal','Midnight','Mono','Sunset'],
 banks:['Sound Bank Vol.1','Sound Bank Vol.2','FX Bank'],
 connects:['Artist Connect','Producer Connect','Label Connect']
};
const TAGS=['trap','dark','piano','vocal','808','lofi','drill','warm','loud','synth','bass','drums'];
let ITEMS=[];
SECTIONS.forEach(([key,label],si)=>{(NAMES[key]||[]).forEach((n,i)=>{ITEMS.push({id:key+'-'+i,sec:key,secLabel:label,title:n,tags:[TAGS[(si+i)%TAGS.length],TAGS[(si*2+i+1)%TAGS.length]],size:(2+((i*7)%40))+' MB',pop:100-i*7-si,hot:i<2,deps:key==='presets'?['Saturator X','Air EQ']:[]});});});
let activeSec='plugins';

/* ---------- CATALOG ---------- */
function renderTabs(){document.getElementById('tabs').innerHTML=SECTIONS.map(([k,l])=>`<button class="tab ${k===activeSec?'active':''}" role="tab" aria-selected="${k===activeSec}" data-act="setSec" data-a="${k}">${l}</button>`).join('');}
function setSec(k){activeSec=k;renderTabs();renderItems();}
function renderItems(){
  const q=(document.getElementById('search').value||'').toLowerCase();
  const sort=document.getElementById('sort').value;
  const favOnly=document.getElementById('favOnly').checked;
  let list=ITEMS.filter(it=>it.sec===activeSec);
  if(favOnly)list=list.filter(it=>S.favs.includes(it.id));
  if(q)list=list.filter(it=>(it.title+' '+it.tags.join(' ')).toLowerCase().includes(q));
  if(sort==='new')list.sort((a,b)=>b.id.localeCompare(a.id));
  else if(sort==='az')list.sort((a,b)=>a.title.localeCompare(b.title));
  else list.sort((a,b)=>b.pop-a.pop);
  document.getElementById('items').innerHTML=list.map(it=>`
    <article class="item">
      <div class="row" style="justify-content:space-between"><span class="tag">${it.secLabel}</span>${it.hot?'<span class="tag hot">HOT</span>':''}</div>
      <h3>${it.title}</h3>
      <div class="meta">${it.tags.map(t=>'#'+t).join(' · ')} · ${it.size}</div>
      <div class="progress" aria-hidden="true"><i id="p-${it.id}"></i></div>
      <div class="row">
        <button class="btn small primary" data-act="downloadItem" data-a="${it.id}">Скачать</button>
        <button class="btn small ghost" data-act="previewItem" data-a="${it.id}">▶</button>
        <button class="btn small ghost" data-act="openItem" data-a="${it.id}">Подробнее</button>
        <button class="btn small ghost" data-act="toggleFav" data-a="${it.id}" aria-label="Избранное">${S.favs.includes(it.id)?'★':'☆'}</button>
      </div>
    </article>`).join('')||'<p class="meta" style="grid-column:1/-1;padding:26px 0;text-align:center">Ничего не нашлось. Попробуй другой запрос.</p>';
  document.getElementById('countLine').textContent=`Показано ${list.length} из ${ITEMS.length} позиций`;
}
function toggleFav(id){S.favs=S.favs.includes(id)?S.favs.filter(x=>x!==id):[...S.favs,id];save();renderItems();toast(S.favs.includes(id)?'В избранном':'Убрано из избранного');}
function downloadItem(id){
  const bar=document.getElementById('p-'+id);let p=0;
  const iv=setInterval(()=>{p+=20;if(bar)bar.style.width=p+'%';if(p>=100){clearInterval(iv);S.downloads++;save();toast('Установлено в DAW ✓');setTimeout(renderItems,600);}},160);
}
let AC;function previewItem(id){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();}catch(e){toast('Аудио недоступно');return;}
  const t=AC.currentTime;const notes=[110,164.8,220,164.8];
  notes.forEach((f,i)=>{const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.18,t+i*.17);g.gain.exponentialRampToValueAtTime(.001,t+i*.17+.16);o.connect(g).connect(AC.destination);o.start(t+i*.17);o.stop(t+i*.17+.17);});
  toast('Превью: '+id);
}
function openItem(id){
  const it=ITEMS.find(x=>x.id===id);if(!it)return;
  document.getElementById('itemTitle').textContent=it.title;
  document.getElementById('itemBody').innerHTML=`
    <div class="row" style="margin:6px 0 12px"><span class="tag">${it.secLabel}</span><span class="meta">${it.tags.map(t=>'#'+t).join(' ')} · ${it.size}</span></div>
    <p style="color:#C9C7D6">Демо-описание: <b>${it.title}</b> — royalty-free, можно в коммерческих релизах и битах на продажу.${it.deps.length?'<br>Зависимости: '+it.deps.join(', ')+'.':''}</p>
    ${it.sec==='presets'?'<div class="row" style="margin-bottom:12px"><button class="btn small ghost" data-act="toastMsg" data-a="\До: сухой сигнал\">A · До</button><button class="btn small ghost" data-act="toastMsg" data-a="\После: c пресетом\">B · После</button></div>':''}
    <div class="row"><button class="btn primary small" data-act="downloadAndClose" data-a="${it.id}">Скачать в 1 клик</button><button class="btn small ghost" data-act="previewItem" data-a="${it.id}">▶ Слушать</button></div>`;
  openModal('itemModal');
}

/* ---------- PUNCH ---------- */
const MODS=[['Noise','Шумодав',40],['Tune','Автотюн',55],['Pitch','Питч + форманта',30],['EQ','Параметрик',50],['Comp','FET-компрессия',60],['Saturation','Тепло',45],['De-Esser','Сибилянты',50],['Doubler','Дубль',35],['Delay','Эхо',25],['Reverb','Ревер',40],['Stereo','Ширина',50],['Limiter','Лимитер',70]];
let punchState=MODS.map(([n,d,v])=>({n,d,v,on:true}));
const PUNCH_PRESETS={'OG Buda':[30,80,20,55,75,60,40,50,20,35,45,80],'Платина':[45,60,35,60,65,50,55,40,30,50,55,75],'С чистого листа':[50,50,50,50,50,50,50,50,50,50,50,50]};
let punchPreset='OG Buda';
function renderPunch(){
  document.getElementById('punchPresets').innerHTML=Object.keys(PUNCH_PRESETS).map(p=>`<button class="preset ${p===punchPreset?'active':''}" data-act="setPunchPreset" data-a="${p}">${p}</button>`).join('');
  document.getElementById('mods').innerHTML=punchState.map((m,i)=>`
    <div class="mod ${m.on?'':'off'}">
      <div class="mod-head"><b>${String(i+1).padStart(2,'0')} · ${m.n}</b><span class="row" style="margin:0">
        <button class="btn small ghost" style="padding:5px 10px" data-act="moveMod" data-a="${i}" data-b="-1" aria-label="Выше">↑</button>
        <button class="btn small ghost" style="padding:5px 10px" data-act="moveMod" data-a="${i}" data-b="1" aria-label="Ниже">↓</button>
        <button class="toggle" data-act="toggleMod" data-a="${i}">${m.on?'ВКЛ':'ВЫКЛ'}</button></span></div>
      <div class="meta" style="margin-top:4px">${m.d} · <span id="mv-${i}">${m.v}</span>/100</div>
      <input type="range" min="0" max="100" value="${m.v}" aria-label="${m.n}" data-oninput="setMod" data-a="${i}">
    </div>`).join('');
  document.getElementById('chainText').textContent='Цепочка: '+(punchState.filter(m=>m.on).map(m=>m.n).join(' → ')||'пусто (bypass)');
}
function setPunchPreset(p){punchPreset=p;punchState.forEach((m,i)=>{m.v=PUNCH_PRESETS[p][i];m.on=true;});renderPunch();toast('Пресет: '+p);}
function moveMod(i,d){const j=i+d;if(j<0||j>=punchState.length)return;const t=punchState[i];punchState[i]=punchState[j];punchState[j]=t;renderPunch();}
function toggleMod(i){punchState[i].on=!punchState[i].on;renderPunch();}
function setMod(i,v){punchState[i].v=+v;const el=document.getElementById('mv-'+i);if(el)el.textContent=v;document.getElementById('chainText').textContent='Цепочка: '+(punchState.filter(m=>m.on).map(m=>m.n).join(' → ')||'пусто (bypass)');}
function bypassAll(){punchState.forEach(m=>m.on=false);renderPunch();toast('Bypass: все модули выключены');}
function resetPunch(){punchState=MODS.map(([n,d,v])=>({n,d,v,on:true}));renderPunch();toast('Сброшено к значениям по умолчанию');}

/* ---------- BOB ---------- */
function botReply(q){
  q=q.toLowerCase();
  const find=(sec,kw)=>ITEMS.filter(it=>it.sec===sec&&(it.title+' '+it.tags.join(' ')).toLowerCase().includes(kw)).slice(0,3);
  if(q.includes('кит')||q.includes('драм')){const r=find('kits','trap').concat(find('kits','drill'));return 'Киты под trap/drill: '+r.map(x=>x.title).join(', ')+'. Жми «Скачать» в каталоге — встанет сам.';}
  if(q.includes('midi')||q.includes('пиан')){const r=find('midi','piano');return 'MIDI piano: '+r.map(x=>x.title).join(', ')+'. Раздел «MIDI» в каталоге.';}
  if(q.includes('вокал')||q.includes('плагин')){return 'Под вокал: Punch (раздел 02) + пресет «Vocal Trap». Из плагинов бери Saturator X и Vocal Rider.';}
  if(q.includes('тариф')||q.includes('кредит')){return 'Тарифы: Pro 100 / Max 250 / Ultra 600 кредитов в месяц. На кредиты тратятся Suno, stem split, WAV→MIDI, BPM/Key. Лицензии: 5 / 20 / безлимит.';}
  return 'Понял тебя. Могу найти звук по жанру (например, «trap 808»), подобрать MIDI или посоветовать плагин. Попробуй кнопки под полем ввода.';
}
function addMsg(text,who){const c=document.getElementById('chat');const d=document.createElement('div');d.className='msg '+who;d.textContent=text;c.appendChild(d);c.scrollTop=c.scrollHeight;}
function sendChat(){const i=document.getElementById('chatInput');const v=i.value.trim();if(!v)return;addMsg(v,'user');i.value='';
  const c=document.getElementById('chat');const t=document.createElement('div');t.className='msg bot';t.innerHTML='<span class="dots"><i></i><i></i></span>';c.appendChild(t);c.scrollTop=c.scrollHeight;
  setTimeout(()=>{t.textContent=botReply(v);c.scrollTop=c.scrollHeight;},650);
}
function quickChat(t){document.getElementById('chatInput').value=t;sendChat();}

/* ---------- TOOLS ---------- */
const TOOLS=[['suno','Генерация музыки','Suno · 10 кредитов','Сочиняю демо-трек…','Готово: demo_track.wav (симуляция)'],['stem','Разделение дорожек','Stem split · 15 кредитов','Делю на вокал / барабаны / бас…','Готово: 3 дорожки (симуляция)'],['wavmidi','WAV → MIDI','Конвертация · 5 кредитов','Распознаю ноты…','Готово: demo.mid (симуляция)'],['bpm','BPM & Key','Детектор · 2 кредита','Анализирую напев…','Готово: 140 BPM · F# minor']];
function renderTools(){document.getElementById('toolsGrid').innerHTML=TOOLS.map(([id,t,cost,run,done])=>`<div class="card tool"><b>${t}</b><div class="cost">${cost}</div><div class="progress" style="margin:12px 0"><i id="tp-${id}"></i></div><p class="meta" id="tt-${id}">Ожидает запуска</p><button class="btn small ghost" style="width:100%;justify-content:center" data-act="runTool" data-a="${id}">Запустить</button></div>`).join('');}
function runTool(id){const meta={suno:[10,'Сочиняю демо-трек…','Готово: demo_track.wav (симуляция)'],stem:[15,'Делю на вокал / барабаны / бас…','Готово: 3 дорожки (симуляция)'],wavmidi:[5,'Распознаю ноты…','Готово: demo.mid (симуляция)'],bpm:[2,'Анализирую напев…','Готово: 140 BPM · F# minor']}[id];
  const [cost,run,done]=meta;
  if(S.credits<cost){toast('Недостаточно AI-кредитов — выбери тариф');return;}
  S.credits-=cost;save();renderPlans();
  document.getElementById('tt-'+id).textContent=run;const bar=document.getElementById('tp-'+id);let p=0;
  const iv=setInterval(()=>{p+=25;bar.style.width=p+'%';if(p>=100){clearInterval(iv);document.getElementById('tt-'+id).textContent=done;toast(done);}},280);
}

/* ---------- PRICING ---------- */
const PLANS=[
 {id:'pro',name:'Pro',m:399,lic:5,cred:100,feats:['Приложение BeatVault 2.0','Punch в подписке','Безлимитные загрузки','Боб AI + 100 кредитов/мес','5 лицензий для продажи битов','Все DAW · кросс-платформа']},
 {id:'max',name:'Max',m:599,lic:20,cred:250,pop:true,feats:['Всё из Pro','250 AI-кредитов/мес','20 лицензий','Безлимитный Splice-аналог','Чаты сообщества','Фоны профиля и топ участников']},
 {id:'ultra',name:'Ultra',m:899,lic:Infinity,cred:600,feats:['Всё из Max','600 AI-кредитов/мес','Безлимитные лицензии','Ранний доступ к бета-функциям','Приоритетная поддержка']}
];
function setBilling(b){S.billing=b;save();renderPlans();}
function checkSvg(){return '<svg width="17" height="17" viewBox="0 0 17 17" fill="none"><path d="M3 9l4 4 7-8.5" stroke="#2CE6A8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';}
function renderPlans(){
  document.getElementById('billM').className=S.billing==='m'?'active':'';
  document.getElementById('billY').className=S.billing==='y'?'active':'';
  document.getElementById('plans').innerHTML=PLANS.map(p=>{
    const price=S.billing==='m'?p.m:Math.round(p.m*.7);
    return `<div class="plan ${p.pop?'popular':''}">${p.pop?'<span class="badge">Популярно</span>':''}
      <h3>${p.name}</h3><div class="price">${price} <small>₽ / мес</small></div>
      <div class="plan-sub">${S.billing==='y'?'При оплате за год (−30%)':'При оплате помесячно'}</div>
      <ul>${p.feats.map(f=>`<li>${checkSvg()}<span>${f}</span></li>`).join('')}</ul>
      <button class="btn ${S.plan===p.id?'ghost':'primary'}" data-act="choosePlan" data-a="${p.id}">${S.plan===p.id?'Текущий план':'Выбрать '+p.name}</button></div>`;
  }).join('');
  const lic=document.getElementById('licLeft');if(lic)lic.textContent=S.licenses===Infinity?'∞':S.licenses;
  const cred=document.getElementById('credLeft');if(cred)cred.textContent=S.credits;
}
function choosePlan(id){const p=PLANS.find(x=>x.id===id);S.plan=id;S.licenses=p.lic;S.credits=p.cred;save();renderPlans();toast('Тариф '+p.name+' активирован (без оплаты)');}
function redeemGift(){const c=document.getElementById('giftCode');const v=c.value.trim().toUpperCase();
  if(v==='VAULT2026'){S.credits+=50;save();renderPlans();toast('+50 AI-кредитов по коду');c.value='';}
  else toast('Код не найден · демо: VAULT2026');
}

/* ---------- REFERRAL ---------- */
function copyRef(){const t=document.getElementById('refLink').textContent;if(navigator.clipboard)navigator.clipboard.writeText(t).catch(()=>{});toast('Ссылка скопирована');}
function withdraw(){const v=+document.getElementById('payout').value;if(!(v>=500)){toast('Минимум для вывода — 500 ₽');return;}document.getElementById('payout').value='';toast('Заявка на вывод '+v+' ₽ создана (демо)');}

/* ---------- AUTH / PROFILE ---------- */
function socialLogin(p){S.user={name:p,email:p.toLowerCase()+'@demo.beatvault'};save();renderProfile();closeModal('authModal');toast('Вход через '+p+' (демо)');}
function sendOtp(){toast('Код отправлен на почту · демо: 1234');}
function verifyOtp(){const o=document.getElementById('otp').value.trim();if(o!=='1234'){toast('Неверный код · демо: 1234');return;}
  const em=document.getElementById('email').value.trim()||'demo@beatvault.app';S.user={name:em.split('@')[0],email:em};save();renderProfile();closeModal('authModal');toast('С возвращением, '+S.user.name);
}
function renderProfile(){const u=S.user;
  document.getElementById('authBtn').textContent=u?u.name:'Войти';
  document.getElementById('planPill').innerHTML='<span class="dot"></span>'+(u?(' '+S.plan.toUpperCase()):'Гость');
  document.getElementById('profileInfo').innerHTML=u?`Привет, <b style="color:var(--text)">${u.name}</b> · ${u.email}<br>Тариф: <b style="color:var(--text)">${S.plan}</b> · Лицензий: <b style="color:var(--text)">${S.licenses===Infinity?'∞':S.licenses}</b> · Кредитов: <b style="color:var(--text)">${S.credits}</b><br><span class="meta">Активные сессии: «этот браузер» + «BeatVault Desktop»</span>`:'Вы гость. Войдите, чтобы увидеть подписку и сессии.';
  document.getElementById('refLink').textContent='https://beatvault.app/r/'+(u?u.name:'guest');
  document.getElementById('refCount').textContent=S.ref;
}
function revokeOthers(){toast('Все чужие сессии отозваны (демо)');}
function deleteAccount(){if(confirm('Удалить аккаунт и все демо-данные?')){S.user=null;S.plan='free';S.credits=0;S.licenses=0;save();renderProfile();renderPlans();toast('Аккаунт удалён');}}
function genLicense(){const t=document.getElementById('licTrack').value.trim()||'Untitled';
  if(S.licenses<=0){toast('Лицензии закончились — выбери тариф');return;}
  if(S.licenses!==Infinity)S.licenses--;S.licSeq++;save();renderPlans();
  document.getElementById('licOut').textContent=`BEATVAULT LICENSE #${S.licSeq}\nТрек: ${t}\nЛицензиат: ${S.user?S.user.email:'guest'}\nТип: royalty-free · коммерческое использование разрешено\nДата: ${new Date().toLocaleDateString('ru-RU')}\n\n(демо-текст; в боевом варианте — PDF с подписью)`;
  toast('Лицензия сгенерирована');
}

/* ---------- SUPPORT ---------- */
function renderTickets(){document.getElementById('tickets').innerHTML=S.tickets.map((t,i)=>`<div class="ticket"><div class="row" style="justify-content:space-between"><b>${t.subject}</b><span class="status">${t.status}</span></div><p class="meta" style="margin:6px 0 10px">${t.text}</p><div class="row"><button class="btn small ghost" data-act="escalate" data-a="${i}">Эскалировать</button><button class="btn small ghost" data-act="rateTicket" data-a="${i}">Оценить ★</button></div></div>`).join('')||'<p class="meta">Тикетов пока нет</p>';}
function addTicket(){const s=document.getElementById('ticketSubject').value.trim(),t=document.getElementById('ticketText').value.trim();if(!s||!t){toast('Заполни тему и сообщение');return;}S.tickets.unshift({subject:s,text:t,status:'открыт'});save();renderTickets();document.getElementById('ticketSubject').value='';document.getElementById('ticketText').value='';toast('Тикет создан · отвечаем за ~10 минут (демо)');}
function escalate(i){S.tickets[i].status='эскалирован';save();renderTickets();toast('Передано в приоритетную очередь');}
function rateTicket(){toast('Спасибо! Оценка отправлена (демо)');}

/* ---------- TOP ---------- */
function syncTop(){document.getElementById('statItems').textContent=ITEMS.length;document.getElementById('statDownloads').textContent=S.downloads;document.getElementById('statCredits').textContent=S.credits;}

/* ---------- INIT ---------- */
renderTabs();renderItems();renderPunch();renderTools();renderPlans();renderTickets();renderProfile();syncTop();
if(!S.user)addMsg('Привет! Я Боб. Спроси про trap-кит, MIDI piano или плагин для вокала.','bot');
else addMsg('С возвращением, '+S.user.name+'. Чем помочь?','bot');

/* ===== app.js (main) ===== */

/* ===== backend-sync.js ===== */
/* safe storage (sandbox-iframe preview can block localStorage) */
const BV_STORE=(()=>{try{const t='__bv';localStorage.setItem(t,'1');localStorage.removeItem(t);return localStorage;}catch(e){const m=new Map();return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};}})();
/* BeatVault ⇄ бэкенд (Next.js + Supabase) — опциональный слой поверх демо.
   Включить:  localStorage.bv_api = 'http://localhost:3000'  → обновить страницу.
   Выключить/демо: BV_STORE.bv_mode = 'local' (или удалить bv_api).
   Бэкенд упал? Функции сами откатятся к демо-режиму. */

const _qs = new URLSearchParams(location.search);
// Откуда брать API: ?api= → из хранилища → авто-определение
function defaultApi() {
  if (location.protocol === 'blob:') return null; // файл-просмотрщик Arena: сервера рядом нет → демо-режим
  return 'https://backend-beta-ten-61.vercel.app'; // боевой API (Vercel); локальный бэкенд задайте через localStorage.bv_api или ?api=
}
const _qsApi = _qs.get('api');
const _storedApi = BV_STORE.getItem('bv_api');
const BV_API = _qsApi !== null ? _qsApi : (_storedApi !== null ? _storedApi : defaultApi());
if (_qsApi !== null) { try { BV_STORE.setItem('bv_api', _qsApi); } catch (e) {} }
const BV_FORCE_LOCAL = BV_STORE.getItem('bv_mode') === 'local';
const BV_ON = !BV_FORCE_LOCAL && BV_API !== null;

async function bvFetch(path, opts = {}) {
  const token = BV_STORE.getItem('bv_token') || '';
  const res = await fetch(BV_API + path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
  });
  const body = await res.json().catch(() => null);
  return { status: res.status, body };
}

const BV_SECTIONS = { plugins: 'Плагины', kits: 'Драм-киты', samples: 'Сэмплы', midi: 'MIDI', presets: 'Пресеты', projects: 'Проекты', themes: 'Темы', banks: 'Банки', connects: 'Коннекты' };

if (BV_ON) {
  // ---------- Вход по OTP (настоящий email) ----------
  const _sendOtp = window.sendOtp;
  window.sendOtp = async function () {
    const email = (document.getElementById('email').value || '').trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) { toast('Введи нормальный email — код уйдёт туда'); return; }
    try {
      const { status, body } = await bvFetch('/api/auth/otp', { method: 'POST', body: JSON.stringify({ email }) });
      if (status === 200) { toast('Код отправлен на ' + email); return; }
      if (body && body.error) { toast('Сервер: ' + body.error); return; } // сервер ответил осознанно — показываем причину
      toast('Сервер недоступен — демо-режим (код 1234)'); // сервера по адресу нет (например, открыта статика без API)
      _sendOtp();
    } catch (e) { console.warn('[bv] API offline', e); _sendOtp(); }
  };

  const _verifyOtp = window.verifyOtp;
  window.verifyOtp = async function () {
    const email = (document.getElementById('email').value || '').trim();
    const token = (document.getElementById('otp').value || '').trim();
    if (email && token) {
      try {
        const { status, body } = await bvFetch('/api/auth/verify', { method: 'POST', body: JSON.stringify({ email, token }) });
        if (status === 200 && body && body.access_token) {
          BV_STORE.setItem('bv_token', body.access_token);
          S.user = { name: (body.user.email || 'user').split('@')[0], email: body.user.email };
          await bvHydrate();
          save(); renderProfile(); closeModal('authModal'); toast('С возвращением, ' + S.user.name);
          return;
        }
        if (body && body.error) { toast('Код не подошёл: ' + body.error); return; }
        if (!body) { toast('Сервер недоступен — демо-режим (код 1234)'); }
      } catch (e) { console.warn('[bv] API offline', e); }
    }
    _verifyOtp();
  };

  // ---------- Смена тарифа ----------
  const _choosePlan = window.choosePlan;
  window.choosePlan = async function (id) {
    if (BV_STORE.getItem('bv_token')) {
      try {
        const { status, body } = await bvFetch('/api/account/plan', { method: 'POST', body: JSON.stringify({ plan: id }) });
        if (status === 200 && body) { S.plan = body.plan; S.credits = body.credits; S.licenses = body.licenses; save(); renderPlans(); renderProfile(); toast('Тариф «' + body.plan + '» активирован на сервере'); return; }
      } catch (e) { console.warn('[bv] API offline', e); }
    }
    _choosePlan(id);
  };

  // ---------- Подарочный код ----------
  const _redeem = window.redeemGift;
  window.redeemGift = async function () {
    const c = document.getElementById('giftCode');
    const code = (c.value || '').trim();
    if (BV_STORE.getItem('bv_token') && code) {
      try {
        const { status, body } = await bvFetch('/api/gifts/redeem', { method: 'POST', body: JSON.stringify({ code }) });
        if (status === 200 && body && body.ok) { S.credits = body.credits; save(); renderPlans(); renderProfile(); toast('+' + body.granted_credits + ' кредитов по коду'); c.value = ''; return; }
        toast((body && body.error) || 'Код не активирован'); return;
      } catch (e) { console.warn('[bv] API offline', e); }
    }
    _redeem();
  };

  // ---------- Лицензии ----------
  const _genLicense = window.genLicense;
  window.genLicense = async function () {
    const track = (document.getElementById('licTrack').value || '').trim();
    if (BV_STORE.getItem('bv_token') && track) {
      try {
        const { status, body } = await bvFetch('/api/licenses', { method: 'POST', body: JSON.stringify({ track }) });
        if (status === 200 && body && body.ok) {
          S.licenses = body.licenses_left; S.licSeq = 0; save(); renderPlans(); renderProfile();
          document.getElementById('licOut').textContent =
            'BEATVAULT LICENSE ' + body.license.license_no + '\nТрек: ' + body.license.track +
            '\nЛицензиат: ' + body.license.licensee + '\nДата: ' + new Date(body.license.issued_at).toLocaleDateString('ru-RU') +
            '\nТип: ' + body.license.terms;
          toast('Лицензия выдана сервером'); return;
        }
        toast((body && body.error) || 'Не удалось выдать лицензию'); return;
      } catch (e) { console.warn('[bv] API offline', e); }
    }
    _genLicense();
  };

  // ---------- Тикеты ----------
  const _addTicket = window.addTicket;
  window.addTicket = async function () {
    const s = (document.getElementById('ticketSubject').value || '').trim();
    const t = (document.getElementById('ticketText').value || '').trim();
    if (BV_STORE.getItem('bv_token') && s && t) {
      try {
        const { status, body } = await bvFetch('/api/tickets', { method: 'POST', body: JSON.stringify({ subject: s, body: t }) });
        if (status === 200) {
          const tk = body.ticket;
          S.tickets.unshift({ subject: tk.subject, text: tk.body, status: tk.status === 'open' ? 'открыт' : tk.status });
          save(); renderTickets();
          document.getElementById('ticketSubject').value = ''; document.getElementById('ticketText').value = '';
          toast('Тикет #' + tk.id + ' создан на сервере'); return;
        }
      } catch (e) { console.warn('[bv] API offline', e); }
    }
    _addTicket();
  };

  // ---------- Вывод рефераки ----------
  const _withdraw = window.withdraw;
  window.withdraw = async function () {
    const v = +document.getElementById('payout').value;
    if (BV_STORE.getItem('bv_token') && v >= 500) {
      try {
        const { status, body } = await bvFetch('/api/referral', { method: 'POST', body: JSON.stringify({ amount: v }) });
        if (status === 200) { document.getElementById('payout').value = ''; toast('Заявка на вывод ' + v + ' ₽ отправлена'); return; }
        toast((body && body.error) || 'Не удалось создать заявку'); return;
      } catch (e) { console.warn('[bv] API offline', e); }
    }
    _withdraw();
  };

  // ---------- Гидрация профиля и каталога при загрузке ----------
  async function bvHydrate() {
    try {
      const { status, body } = await bvFetch('/api/account');
      if (status === 200 && body && body.profile) {
        S.plan = body.profile.plan; S.credits = body.profile.credits; S.licenses = body.profile.licenses;
        S.user = { name: body.profile.name || (body.profile.email || '').split('@')[0], email: body.profile.email };
      }
    } catch (e) { /* офлайн — оставляем локалку */ }
    try {
      const { status, body } = await bvFetch('/api/catalog?limit=200');
      if (status === 200 && body && Array.isArray(body.items) && body.items.length) {
        const mapped = body.items.map(it => ({
          id: it.id, sec: it.section, secLabel: BV_SECTIONS[it.section] || it.section,
          title: it.title, tags: it.tags || [], size: it.size || '—',
          pop: it.downloads || 0, hot: !!it.hot, deps: []
        }));
        ITEMS.splice(0, ITEMS.length, ...mapped);
        renderItems(); syncTop();
      }
    } catch (e) { /* остаёмся на демо-каталоге */ }
  }
  window.bvHydrate = bvHydrate;
  if (BV_STORE.getItem('bv_token')) bvHydrate().then(() => { save(); renderPlans(); renderProfile(); });
  console.log('[bv] API-режим: ' + BV_API);
} else {
  console.log('[bv] Локальный демо-режим. Включить бэкенд: localStorage.bv_api = "http://localhost:3000" и обновить страницу.');
}


/* ===== EVENT DELEGATION (без инлайн-обработчиков: CSP script-src 'self') ===== */
const ACTIONS = {
  openModal: (a) => openModal(a),
  closeModal: (a) => closeModal(a),
  setSec: (a) => setSec(a),
  setBilling: (a) => setBilling(a),
  choosePlan: (a) => choosePlan(a),
  setPunchPreset: (a) => setPunchPreset(a),
  moveMod: (a, b) => moveMod(+a, +b),
  toggleMod: (a) => toggleMod(+a),
  bypassAll: () => bypassAll(),
  resetPunch: () => resetPunch(),
  previewItem: (a) => previewItem(a),
  downloadItem: (a) => downloadItem(a),
  downloadAndClose: (a) => { downloadItem(a); closeModal('itemModal'); },
  toggleFav: (a) => toggleFav(a),
  openItem: (a) => openItem(a),
  runTool: (a) => runTool(a),
  sendChat: () => sendChat(),
  quickChat: (a) => quickChat(a),
  redeemGift: () => redeemGift(),
  copyRef: () => copyRef(),
  withdraw: () => withdraw(),
  revokeOthers: () => revokeOthers(),
  deleteAccount: () => deleteAccount(),
  socialLogin: (a) => socialLogin(a),
  sendOtp: () => sendOtp(),
  verifyOtp: () => verifyOtp(),
  genLicense: () => genLicense(),
  addTicket: () => addTicket(),
  escalate: (a) => escalate(+a),
  rateTicket: (a) => rateTicket(+a),
  toastMsg: (a) => toast(a),
  toastDemo: () => toast('Демо-ссылка'),
  renderItems: () => renderItems(),
  setMod: (a, v) => setMod(+a, v),
};
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  if (t.tagName === 'A') e.preventDefault();
  const fn = ACTIONS[t.dataset.act];
  if (fn) fn(t.dataset.a, t.dataset.b, t);
});
document.addEventListener('input', (e) => {
  const t = e.target.closest('[data-oninput]');
  if (!t) return;
  const fn = ACTIONS[t.dataset.oninput];
  if (fn) fn(t.dataset.a, t.value, t);
});
document.addEventListener('change', (e) => {
  const t = e.target.closest('[data-onchange]');
  if (!t) return;
  const fn = ACTIONS[t.dataset.onchange];
  if (fn) fn(t.dataset.a, t.value, t);
});
const chatInputEl = document.getElementById('chatInput');
if (chatInputEl) chatInputEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendChat(); });
