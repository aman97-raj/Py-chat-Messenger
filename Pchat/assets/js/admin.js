// ── PChat Admin JS ──
const ADMIN_API = 'admin.php';
let allUsers = [];
let adminToken = null;

async function adminLogin() {
  const user = document.getElementById('adminUser').value.trim();
  const pass = document.getElementById('adminPass').value;
  const status = document.getElementById('adminLoginStatus');
  if (!user || !pass) { status.textContent = 'Enter credentials.'; return; }
  try {
    const r = await fetch(ADMIN_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'admin_login', username: user, password: pass })
    });
    const d = await r.json();
    if (d.success) {
      adminToken = d.token;
      document.getElementById('adminLogin').style.display = 'none';
      document.getElementById('adminPanel').style.display = 'flex';
      loadDashboard();
    } else {
      status.textContent = d.message || 'Invalid credentials.';
    }
  } catch (e) {
    status.textContent = 'Connection error.';
  }
}

function adminLogout() {
  adminToken = null;
  document.getElementById('adminLogin').style.display = 'flex';
  document.getElementById('adminPanel').style.display = 'none';
}

// ── Section switch ──
function showSection(name, btn) {
  document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('active'));
  const sec = document.getElementById('sec-' + name);
  if (sec) sec.classList.add('active');
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const target = btn || (typeof event !== 'undefined' ? event.target : null);
  if (target) target.classList.add('active');
  if (name === 'dashboard') loadDashboard();
  if (name === 'users') loadUsers();
  if (name === 'chats') loadChatUsers();
  if (name === 'complaints' || name === 'reports') {
    if (typeof loadReports === 'function') loadReports();
    else loadComplaints();
  }
  if (name === 'activity' && typeof loadActivity === 'function') loadActivity();
}

// ── Dashboard ──
async function loadDashboard() {
  const r = await adminApi({ action: 'stats' });
  if (!r.success) return;
  document.getElementById('statUsers').textContent = r.total_users;
  document.getElementById('statVerified').textContent = r.verified_users;
  document.getElementById('statMessages').textContent = r.total_messages;
  document.getElementById('statComplaints').textContent = r.open_complaints;

  const tbody = document.querySelector('#recentUsersTable tbody');
  tbody.innerHTML = r.recent_users.map(u => `
    <tr>
      <td>${esc(u.name)}</td>
      <td>${esc(u.email)}</td>
      <td>${formatDate(u.created_at)}</td>
      <td><span class="badge ${u.verified ? 'yes' : 'no'}">${u.verified ? 'Yes' : 'No'}</span></td>
    </tr>
  `).join('');
}

// ── Users ──
async function loadUsers() {
  const r = await adminApi({ action: 'all_users' });
  if (!r.success) return;
  allUsers = r.users;
  window._allUsers = r.users;
  renderUsersTable(allUsers);
}

function renderUsersTable(users) {
  const tbody = document.querySelector('#allUsersTable tbody');
  tbody.innerHTML = users.map(u => `
    <tr>
      <td><img src="${avatarUrl(u.email)}" alt="${esc(u.name)}" /></td>
      <td>${esc(u.name)}</td>
      <td>${esc(u.email)}</td>
      <td>${formatDate(u.created_at)}</td>
      <td><span class="badge ${u.verified ? 'yes' : 'no'}">${u.verified ? 'Verified' : 'Unverified'}</span></td>
      <td style="display:flex;gap:6px;flex-wrap:wrap;">
        <button class="action-btn view" onclick="viewUserChats(${u.id},'${esc(u.name)}')">View Chats</button>
        <button class="action-btn ${u.is_banned ? 'resolve' : 'ban'}" onclick="banUser(${u.id},'${esc(u.name)}',${u.is_banned})">${u.is_banned ? 'Unban' : 'Ban'}</button>
      </td>
    </tr>
  `).join('');
}

function filterUsers() {
  const q = document.getElementById('adminUserSearch').value.toLowerCase();
  const statusEl = document.getElementById('adminStatusFilter');
  const status = statusEl ? statusEl.value : 'all';
  let filtered = (window._allUsers || allUsers);
  if (status === 'verified') filtered = filtered.filter(u => u.verified);
  else if (status === 'unverified') filtered = filtered.filter(u => !u.verified);
  else if (status === 'banned') filtered = filtered.filter(u => u.is_banned);
  if (q) filtered = filtered.filter(u =>
    u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
  );
  renderUsersTable(filtered);
}

async function banUser(id, name, isBanned) {
  const action = isBanned ? 'unban' : 'ban';
  if (!confirm(`${isBanned ? 'Unban' : 'Ban'} user ${name}?`)) return;
  const r = await adminApi({ action: 'ban_user', user_id: id });
  if (r.success) {
    toast(r.message || (r.banned ? 'User banned.' : 'User unbanned.'), r.banned ? 'error' : 'success');
    loadUsers();
  } else {
    toast(r.message || 'Failed.', 'error');
  }
}

function toast(msg, type='success') {
  const container = document.getElementById('adminToastContainer') || document.body;
  const t = document.createElement('div');
  t.style.cssText = `position:fixed;bottom:24px;right:24px;z-index:9999;padding:12px 20px;border-radius:12px;font-size:.85rem;color:#eef2ff;background:rgba(10,15,28,.95);border:1px solid ${type==='error'?'rgba(255,79,106,.4)':'rgba(0,245,195,.3)'};backdrop-filter:blur(20px);box-shadow:0 8px 32px rgba(0,0,0,.5);animation:toastIn .3s ease;pointer-events:auto;cursor:pointer;`;
  t.textContent = msg;
  t.onclick = () => t.remove();
  document.body.appendChild(t);
  setTimeout(() => { t.style.opacity='0'; t.style.transition='opacity .3s'; setTimeout(()=>t.remove(),300); }, 3500);
}

// ── Chats ──
async function loadChatUsers() {
  const r = await adminApi({ action: 'all_users' });
  if (!r.success) return;
  const list = document.getElementById('adminChatUserList');
  list.innerHTML = r.users.map(u => `
    <div class="chat-user-item" onclick="viewUserChats(${u.id},'${esc(u.name)}',this)">
      ${esc(u.name)}<br><small style="color:var(--text-muted)">${esc(u.email)}</small>
    </div>
  `).join('');
}

async function viewUserChats(userId, name, el) {
  document.querySelectorAll('.chat-user-item').forEach(i => i.classList.remove('active'));
  if (el) el.classList.add('active');
  const r = await adminApi({ action: 'user_chats', user_id: userId });
  const log = document.getElementById('adminChatLog');
  if (!r.success || !r.messages.length) {
    log.innerHTML = `<div class="chat-log-placeholder">No messages found for ${esc(name)}</div>`;
    return;
  }
  log.innerHTML = `<div style="font-size:.78rem;color:var(--text-muted);margin-bottom:12px;">Conversations of <strong>${esc(name)}</strong></div>` +
    r.messages.map(m => `
      <div class="log-msg ${m.sender_id == userId ? 'sent' : 'recv'}">
        <div class="log-meta">${m.sender_id == userId ? '→ To: '+esc(m.receiver_name) : '← From: '+esc(m.sender_name)} · ${formatDate(m.created_at)} ${formatTime(m.created_at)}</div>
        <div>${esc(m.message)}</div>
      </div>
    `).join('');
}

// ── Complaints ──
async function loadComplaints() {
  const r = await adminApi({ action: 'complaints' });
  if (!r.success) return;
  const tbody = document.querySelector('#complaintsTable tbody');
  if (!r.complaints.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:24px;">No complaints.</td></tr>';
    return;
  }
  tbody.innerHTML = r.complaints.map(c => `
    <tr>
      <td>${esc(c.user_name)}</td>
      <td>${esc(c.subject)}</td>
      <td style="max-width:200px;">${esc(c.message)}</td>
      <td>${formatDate(c.created_at)}</td>
      <td><span class="badge ${c.status === 'open' ? 'no' : 'yes'}">${c.status}</span></td>
      <td><button class="action-btn resolve" onclick="resolveComplaint(${c.id})">Resolve</button></td>
    </tr>
  `).join('');
}

async function resolveComplaint(id) {
  const r = await adminApi({ action: 'resolve_complaint', complaint_id: id });
  if (r.success) loadComplaints();
}

// ── Broadcast ──
async function sendBroadcast() {
  const msg = document.getElementById('broadcastMsg').value.trim();
  const statusEl = document.getElementById('broadcastStatus');
  if (!msg) { statusEl.textContent = 'Message cannot be empty.'; statusEl.className = 'status-msg error'; return; }
  const r = await adminApi({ action: 'broadcast', message: msg });
  statusEl.textContent = r.message || (r.success ? 'Sent!' : 'Failed.');
  statusEl.className = 'status-msg ' + (r.success ? 'success' : 'error');
}

// ── Admin API ──
async function adminApi(data) {
  data.admin_token = adminToken;
  const r = await fetch(ADMIN_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return r.json();
}

// ── Helpers ──
function avatarUrl(email) {
  const colors = ['00f5c3','0aaff0','7b5ea7','ff9f43','ff6b9d','ffd32a'];
  const idx = email.charCodeAt(0) % colors.length;
  const letter = encodeURIComponent((email[0] || '?').toUpperCase());
  return `https://ui-avatars.com/api/?name=${letter}&background=${colors[idx]}&color=0a0f1c&size=64&bold=true`;
}

function formatTime(ts) {
  if (!ts) return '';
  const d = new Date(ts.includes('T') ? ts : ts.replace(' ', 'T') + 'Z');
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDate(ts) {
  if (!ts) return '';
  const d = new Date(ts.includes('T') ? ts : ts.replace(' ', 'T') + 'Z');
  return d.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
}

function esc(str) {
  if (!str) return '';
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ── Enter key on login ──
document.getElementById('adminPass')?.addEventListener('keydown', e => {
  if (e.key === 'Enter') adminLogin();
});