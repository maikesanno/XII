export const metadata = { title: 'BeatVault — Админка' };

// Простая админка: входит тот, чья почта в ADMIN_EMAILS.
// Токен вставляется вручную (тот, что вернул /api/auth/verify). Для продакшена — отдельная страница входа с OTP.
export default function AdminPage() {
  const js = `
const API = '';
async function call(path, opts = {}) {
  const token = document.getElementById('token').value.trim();
  const res = await fetch(API + path, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(opts.headers || {}) },
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}
async function loadUsers() {
  const { status, body } = await call('/api/admin/users');
  const el = document.getElementById('users');
  if (status !== 200) { el.textContent = 'Ошибка ' + status + ': ' + (body.error || ''); return; }
  el.innerHTML = '<p>Всего: <b>' + body.total + '</b> · ' + JSON.stringify(body.by_plan) + '</p>' +
    '<table><thead><tr><th>Email</th><th>План</th><th>Кредиты</th><th>Лицензии</th><th>Действия</th></tr></thead><tbody>' +
    body.users.map(u => '<tr><td>' + u.email + '</td><td>' + u.plan + '</td><td>' + u.credits + '</td><td>' + u.licenses + '</td>' +
      '<td>' + ['pro','max','ultra'].map(p => '<button onclick="setPlan(\\'' + u.id + '\\',\\'' + p + '\\')">' + p + '</button>').join(' ') + '</td></tr>').join('') +
    '</tbody></table>';
}
async function setPlan(id, plan) {
  const { status, body } = await call('/api/admin/users/' + id + '/plan', { method: 'PATCH', body: JSON.stringify({ plan }) });
  alert(status === 200 ? 'OK: ' + body.profile.email + ' → ' + body.profile.plan : 'Ошибка: ' + (body.error || status));
  loadUsers();
}
async function runOtp() {
  const email = document.getElementById('adminEmail').value.trim();
  const { status, body } = await call('/api/auth/otp', { method: 'POST', body: JSON.stringify({ email }) });
  document.getElementById('otpResult').textContent = status === 200 ? 'Код отправлен на ' + email : 'Ошибка: ' + (body.error || status);
}
async function verifyOtp() {
  const email = document.getElementById('adminEmail').value.trim();
  const token = document.getElementById('otpCode').value.trim();
  const { status, body } = await call('/api/auth/verify', { method: 'POST', body: JSON.stringify({ email, token }) });
  if (status === 200) { document.getElementById('token').value = body.access_token; document.getElementById('otpResult').textContent = 'Вход выполнен, токен подставлен.'; loadUsers(); }
  else document.getElementById('otpResult').textContent = 'Ошибка: ' + (body.error || status);
}
document.getElementById('loadBtn').addEventListener('click', loadUsers);
document.getElementById('otpBtn').addEventListener('click', runOtp);
document.getElementById('verifyBtn').addEventListener('click', verifyOtp);
`;
  return (
    <main style={{ fontFamily: 'system-ui', background: '#0A0A10', color: '#F2F1F7', minHeight: '100vh', padding: 24 }}>
      <h1 style={{ fontSize: 26 }}>BeatVault — Админка</h1>
      <p style={{ color: '#8E8CA0', maxWidth: 720 }}>Вход: 1) запросите код на email из <code>ADMIN_EMAILS</code>, 2) вставьте код, 3) токен подставится сам, 4) «Загрузить пользователей». Тариф меняется без списания денег.</p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
        <input id="adminEmail" type="email" placeholder="admin@example.com" style={inp} />
        <button id="otpBtn" style={btn}>Отправить код</button>
        <input id="otpCode" placeholder="код из письма" style={{ ...inp, width: 140 }} />
        <button id="verifyBtn" style={btn}>Войти</button>
      </div>
      <p id="otpResult" style={{ color: '#FFC24B' }}></p>
      <input id="token" placeholder="access_token (подставится автоматически)" style={{ ...inp, width: '100%', marginBottom: 12 }} />
      <button id="loadBtn" style={btn}>Загрузить пользователей</button>
      <div id="users" style={{ marginTop: 16 }}></div>
      <style>{`table{border-collapse:collapse;width:100%}th,td{border:1px solid rgba(255,255,255,.15);padding:8px 10px;text-align:left;font-size:13px}th{background:#1A1A26}button{cursor:pointer}`}</style>
      <script dangerouslySetInnerHTML={{ __html: js }} />
    </main>
  );
}

const inp = { background: '#1A1A26', border: '1px solid rgba(255,255,255,.2)', borderRadius: 10, padding: '10px 14px', color: '#F2F1F7', fontSize: 14 };
const btn = { ...inp, background: '#FF5A1F', border: 'none', color: '#fff', fontWeight: 700 };
