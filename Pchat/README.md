# PChat v7 🇮🇳 — India's Encrypted Messenger

> WhatsApp ka desi alternative — private, fast, made for India.

---

## 🐛 Bugs Fixed in v7

| # | Bug | Fix |
|---|-----|-----|
| 1 | **Emoji showing as `?????`** | `esc()` was breaking multi-byte emoji codepoints. Added `renderText()` that iterates with `for...of` (Unicode-safe) |
| 2 | **UPI message shows `?` prefix** | Detection now checks text content, not emoji prefix |
| 3 | **Online status stuck after closing site** | Added 30s heartbeat ping + visibilitychange listener |
| 4 | **Messages duplicating 3–4 times** | Added existingIds Set before each poll to skip already-rendered messages |
| 5 | **Push notifications not working when site closed** | Rewrote sw.js with full background push handler, vibration, action buttons |

---

## ✨ New Features in v7

### 🔔 Custom Notification Tones
4 built-in sounds (Default, Subtle, Chime, Pop) + upload your own MP3/OGG/WAV.
Settings → My Profile → Notification Sound

### 📍 Location Sharing
Tap 📎 → Location → shares Google Maps link in chat.

### 📊 Poll / Vote
Tap 📎 → Poll → up to 4 options, sends a formatted poll card.

### 👤 Contact Card
Tap 📎 → Contact → share name + phone + note.

### ⏰ Scheduled Messages
Tap 📎 → Schedule → pick time, message sends automatically.

### 🎨 Chat Wallpaper
9 built-in themes + custom photo upload.
Info Panel → Wallpaper

### ⏳ Disappearing Messages
Per-chat timer: 5 min / 1 hour / 24 hours / 1 week / Off.
Info Panel → Disappearing

### 🌐 Message Translate
Long-press any message → Translate → auto-translates to English.

### 🔒 Privacy Settings
Toggle read receipts, online status, typing indicator.
Settings → My Profile → Privacy Settings

---

## 🚀 Setup

1. Upload all files to web root
2. Visit `/install.php` → creates DB tables
3. **Delete `install.php` immediately after!**
4. Edit `db.php` with your DB credentials + SITE_URL
5. Visit `/login.html`

## Admin Panel
- URL: `/pritam.html`
- Default: `pritam` / `pritam`

*PChat v7 — Ab WhatsApp chhod do! 🇮🇳*
