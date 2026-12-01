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
