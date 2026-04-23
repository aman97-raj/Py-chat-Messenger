// ── PChat Auth v4 ────────────────────────────────────────────────────
const API = 'login.php';

// ── Already logged in? Skip to app ──────────────────────────────────
(function () {
  const tok = localStorage.getItem('pchat_token');
  const justCleared = sessionStorage.getItem('pchat_auth_cleared');
  if (tok && !justCleared) {
    fetch('login.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Auth-Token': tok },
      body: JSON.stringify({ action: 'check_session' })
    }).then(r => r.json()).then(d => {
      if (d && d.success) {
        const base = window.location.href.replace(/\/[^/]*$/, '/');
        window.location.replace(base + 'index.html');
      } else {
        localStorage.removeItem('pchat_token');
      }
    }).catch(() => {});
  }
  sessionStorage.removeItem('pchat_auth_cleared');
})();

// ── Intercept fetch to capture token ────────────────────────────────
(function () {
  const origFetch = window.fetch;
  window.fetch = async function (...args) {
    const res = await origFetch.apply(this, args);
    try {
      const clone = res.clone();
      clone.json().then(data => {
        if (data && data.success && data.token) {
          localStorage.setItem('pchat_token', data.token);
          sessionStorage.setItem('pchat_auth_ts', Date.now());
        }
        if (data && args[1]?.body) {
          try {
            const body = JSON.parse(args[1].body);
            if (body.action === 'logout') {
              localStorage.removeItem('pchat_token');
              sessionStorage.setItem('pchat_auth_cleared', '1');
            }
          } catch (e) {}
        }
      }).catch(() => {});
    } catch (e) {}
    return res;
  };
})();

// ── Tab Switching ────────────────────────────────────────────────────
function switchTab(tab) {
  document.getElementById('loginForm').style.display = tab === 'login' ? 'block' : 'none';
  document.getElementById('registerForm').style.display = tab === 'register' ? 'block' : 'none';
  document.getElementById('loginTab').classList.toggle('active', tab === 'login');
  document.getElementById('registerTab').classList.toggle('active', tab === 'register');
  // Clear statuses on switch
  document.getElementById('loginStatus').textContent = '';
  document.getElementById('registerStatus').textContent = '';
}

function togglePass(id) {
  const inp = document.getElementById(id);
  inp.type = inp.type === 'password' ? 'text' : 'password';
}

// ── Password Strength ─────────────────────────────────────────────────
document.getElementById('regPassword')?.addEventListener('input', function () {
  const v = this.value;
  const fill = document.getElementById('strengthFill');
  const label = document.getElementById('strengthLabel');
  if (!fill || !label) return;
  let score = 0;
  if (v.length >= 8)          score++;
  if (/[A-Z]/.test(v))        score++;
  if (/[0-9]/.test(v))        score++;
  if (/[^A-Za-z0-9]/.test(v)) score++;
  const map = [
    { w: '0%',   c: '#ff4f6a', t: 'Weak'      },
    { w: '25%',  c: '#ff9f43', t: 'Fair'      },
    { w: '50%',  c: '#ffd32a', t: 'Good'      },
    { w: '75%',  c: '#0af',    t: 'Strong'    },
    { w: '100%', c: '#00f5c3', t: 'Excellent' },
  ];
  const s = map[score];
  fill.style.width      = s.w;
  fill.style.background = s.c;
  label.textContent     = s.t;
  label.style.color     = s.c;
});

// ── Login ─────────────────────────────────────────────────────────────
async function doLogin() {
  const raw     = document.getElementById('loginEmail').value.trim();
  const status  = document.getElementById('loginStatus');
  const btn     = document.getElementById('loginBtn');
  const password = document.getElementById('loginPassword').value;
  // Accept email OR Indian mobile number (10 digits, optionally starting with +91)
  let email = raw;
  if (/^[6-9]\d{9}$/.test(raw)) {
    email = raw + '@phone.pchat'; // normalise for backend
  } else if (/^\+91[6-9]\d{9}$/.test(raw.replace(/\s/g,''))) {
    email = raw.replace(/\s/g,'').replace('+91','') + '@phone.pchat';
  }
  if (!email || !password) { showStatus(status, 'Please fill in all fields.', 'error'); return; }
  if (!isValidEmail(email) && !email.endsWith('@phone.pchat')) { showStatus(status, 'Enter a valid email or 10-digit mobile number.', 'error'); return; }
  setLoading(btn, true);
  try {
    const res = await post({ action: 'login', email, password });
    if (res.success) {
      showStatus(status, 'Signing in…', 'success');
      if (res.token) localStorage.setItem('pchat_token', res.token);
      setTimeout(() => {
        const base = window.location.href.replace(/\/[^/]*$/, '/');
        window.location.replace(base + 'index.html');
      }, 600);
    } else {
      showStatus(status, res.message || 'Login failed. Check your credentials.', 'error');
    }
  } catch (e) {
    showStatus(status, 'Connection error. Please try again.', 'error');
  }
  setLoading(btn, false);
}

// ── Register ──────────────────────────────────────────────────────────
async function doRegister() {
  const name     = document.getElementById('regName').value.trim();
  const email    = document.getElementById('regEmail').value.trim();
  const phone    = (document.getElementById('regPhone')?.value||'').trim();
  const password = document.getElementById('regPassword').value;
  const confirm  = document.getElementById('regConfirm').value;
  const agree    = document.getElementById('agreeTerms').checked;
  const status   = document.getElementById('registerStatus');
  const btn      = document.getElementById('registerBtn');
  if (!name || !email || !password || !confirm) { showStatus(status, 'Please fill in all fields.', 'error'); return; }
  if (!isValidEmail(email))                      { showStatus(status, 'Enter a valid email address.', 'error'); return; }
  if (phone && !/^[6-9]\d{9}$/.test(phone))      { showStatus(status, 'Enter a valid 10-digit Indian mobile number.', 'error'); return; }
  if (password.length < 8)                       { showStatus(status, 'Password must be at least 8 characters.', 'error'); return; }
  if (password !== confirm)                      { showStatus(status, 'Passwords do not match.', 'error'); return; }
  if (!agree)                                    { showStatus(status, 'Please accept the Terms & Conditions.', 'error'); return; }
  setLoading(btn, true);
  try {
    const payload = { action: 'register', name, email, password };
    if (phone) payload.phone = '+91' + phone;
    const res = await post(payload);
    if (res.success) {
      document.getElementById('verifyEmailDisplay').textContent = email;
      document.getElementById('verifyModal').style.display = 'flex';
    } else {
      showStatus(status, res.message || 'Registration failed. Try again.', 'error');
    }
  } catch (e) {
    showStatus(status, 'Connection error. Please try again.', 'error');
  }
  setLoading(btn, false);
}

async function resendVerification() {
  const email = document.getElementById('verifyEmailDisplay').textContent;
  if (!email) return;
  const btn = document.getElementById('resendVerifyBtn');
  btn.disabled = true;
  btn.textContent = 'Sending…';
  const res = await post({ action: 'resend_verify', email });
  toast(res.message || 'Verification email sent!', res.success ? 'success' : 'error');
  setTimeout(() => { btn.disabled = false; btn.textContent = 'Resend Email'; }, 30000);
}

function openTermsModal() {
  const el = document.getElementById('authTermsContent');
  if (el) el.innerHTML = termsHTML();
  document.getElementById('termsModal').style.display = 'flex';
}

// ── Helpers ───────────────────────────────────────────────────────────
async function post(data) {
  const r = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return r.json();
}

function showStatus(el, msg, type) {
  el.textContent = msg;
  el.className   = 'auth-status ' + type;
}

function setLoading(btn, loading) {
  const txtEl    = btn.querySelector('.btn-text');
  const loadEl   = btn.querySelector('.btn-loader');
  if (txtEl)  txtEl.style.display  = loading ? 'none' : 'inline';
  if (loadEl) loadEl.style.display = loading ? 'inline-block' : 'none';
  btn.disabled = loading;
}

function isValidEmail(e) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
}

function toast(msg, type = 'success') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const t = document.createElement('div');
  t.className   = 'toast ' + type;
  t.textContent = msg;
  container.appendChild(t);
  setTimeout(() => t.remove(), 4000);
}

// ── Particle Canvas ───────────────────────────────────────────────────
(function () {
  const canvas = document.getElementById('particleCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
  resize();
  const particles = Array.from({ length: 55 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 1.4 + 0.3,
    dx: (Math.random() - 0.5) * 0.35,
    dy: (Math.random() - 0.5) * 0.35,
    a: Math.random() * 0.45 + 0.08,
  }));
  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0,245,195,${p.a})`;
      ctx.fill();
      p.x += p.dx; p.y += p.dy;
      if (p.x < 0 || p.x > canvas.width)  p.dx *= -1;
      if (p.y < 0 || p.y > canvas.height) p.dy *= -1;
    });
    requestAnimationFrame(draw);
  }
  draw();
  window.addEventListener('resize', resize);
})();

// ── Enter keys ────────────────────────────────────────────────────────
document.getElementById('loginEmail')?.addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('loginPassword')?.focus();
});
document.getElementById('loginPassword')?.addEventListener('keydown', e => {
  if (e.key === 'Enter') doLogin();
});
document.getElementById('regConfirm')?.addEventListener('keydown', e => {
  if (e.key === 'Enter') doRegister();
});

// ── Terms content ─────────────────────────────────────────────────────
function termsHTML() {
  return `
    <h2>1. Acceptance of Terms</h2>
    <p>By using PChat you agree to these Terms. If you disagree, discontinue use immediately.</p>
    <h2>2. Eligibility</h2>
    <p>You must be at least 13 years old to use PChat.</p>
    <h2>3. Account Security</h2>
    <p>Keep your credentials confidential. You are responsible for all activity under your account.</p>
    <h2>4. End-to-End Encryption</h2>
    <p>All messages are end-to-end encrypted. PChat cannot read your message content.</p>
    <h2>5. Acceptable Use</h2>
    <ul>
      <li>No harassment, threats, or bullying.</li>
      <li>No spam, malware, or phishing content.</li>
      <li>No illegal content or activities.</li>
      <li>No impersonation of others.</li>
    </ul>
    <h2>6. Media &amp; Files</h2>
    <p>You are responsible for all content you share. Maximum file size is 16MB.</p>
    <h2>7. Reporting</h2>
    <p>Use the in-app Report tool for violations. Accounts breaking these terms may be suspended.</p>
    <h2>8. Privacy</h2>
    <p>We store only your email, display name, and encrypted messages. See our <a href="privacy.html" target="_blank" style="color:var(--accent)">Privacy Policy</a>.</p>
    <h2>9. Changes</h2>
    <p>We may update these terms at any time. Continued use means acceptance.</p>
    <p style="margin-top:16px;font-size:.75rem;color:var(--text-muted);border-top:1px solid var(--border);padding-top:12px;">
      Last updated: January 2025 · PChat Encrypted Messaging
    </p>`;
}
