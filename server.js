// Köyü Koru — yerel köprü sunucusu
// TikTok LIVE olaylarını (yorum, beğeni, hediye, takip, paylaşım) okur,
// sadeleştirip WebSocket ile oyun ekranına ve kontrol paneline iletir.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { TikTokLiveConnection, WebcastEvent, ControlEvent } from 'tiktok-live-connector';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3960;
const PUBLIC_DIR = path.join(__dirname, 'public');
const CONFIG_FILE = path.join(__dirname, 'config.json');
const DATA_DIR = path.join(__dirname, process.env.DATA_DIR || 'data');
const SAVE_FILE = path.join(DATA_DIR, 'kayit.json');

// ---------- Oyun kaydı: pencere yenilense de gece kaldığı yerden sürer ----------
let saveData = null;
try { saveData = JSON.parse(fs.readFileSync(SAVE_FILE, 'utf8')); } catch {}
let saveTimer = null;
function writeSave(data) {
  saveData = data;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const tmp = SAVE_FILE + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(saveData));
      fs.renameSync(tmp, SAVE_FILE);   // yarım yazılmış kayıt kalmasın
    } catch (e) { log('[kayıt hatası] ' + e.message); }
  }, 300);
}

// ---------- Ayarlar (kullanıcı adı, opsiyonel Euler API anahtarı) ----------
function loadConfig() {
  try { return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')); } catch { return {}; }
}
function saveConfig(cfg) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(cfg, null, 2));
}
let config = { username: '', signApiKey: '', ...loadConfig() };

// ---------- Statik dosyalar ----------
const MIME = { '.mjs': 'text/javascript; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' };
const ROUTES = { '/': 'index.html', '/oyun': 'index.html', '/panel': 'panel.html' };

const STAT_FILE = path.join(DATA_DIR, 'geceler.jsonl');
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/istatistik') {
    // son 20 gecenin özeti (panel için)
    let list = [];
    try { list = fs.readFileSync(STAT_FILE, 'utf8').trim().split(/\r?\n/).filter(Boolean).slice(-20).map(l => JSON.parse(l)); } catch {}
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify(list.reverse()));
  }
  if (url.pathname.startsWith('/ozetler/')) {
    const dosya = path.basename(decodeURIComponent(url.pathname.slice(9)));
    return fs.readFile(path.join(DATA_DIR, 'ozetler', dosya), (err, data) => { if (err) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': 'image/png' }); res.end(data); });
  }
  let rel = ROUTES[url.pathname] || url.pathname.replace(/^\/+/, '');
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Bulunamadı'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
});

// ---------- WebSocket: oyun + panel ----------
const wss = new WebSocketServer({ server, path: '/ws' });
function broadcast(msg) {
  const s = JSON.stringify(msg);
  for (const c of wss.clients) if (c.readyState === 1) c.send(s);
}

let status = { state: 'kapali', username: config.username, detail: '' };
function setStatus(state, detail = '') {
  status = { state, username: config.username, detail };
  broadcast({ type: 'status', ...status });
  log(`[durum] ${state}${detail ? ' — ' + detail : ''}`);
}
function log(s) { console.log(new Date().toLocaleTimeString('tr-TR'), s); }

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'status', ...status }));
  ws.send(JSON.stringify({ type: 'config', username: config.username, hasApiKey: !!config.signApiKey }));
  if (hediyeListesi.length) ws.send(JSON.stringify({ type: 'hediyeListesi', list: hediyeListesi }));
  ws.on('message', (raw) => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.type === 'connect') {
      config.username = String(m.username || '').trim().replace(/^@/, '');
      if (typeof m.signApiKey === 'string') config.signApiKey = m.signApiKey.trim();
      saveConfig(config);
      connectTikTok();
    } else if (m.type === 'disconnect') {
      wantConnected = false; disconnectTikTok('Elle durduruldu');
    } else if (m.type === 'sim' && m.event) {
      // Panelden gelen deneme olayı: aynen oyuna yolla
      broadcast({ type: 'event', sim: true, ...m.event });
    } else if (m.type === 'control') {
      broadcast({ type: 'control', action: m.action, value: m.value });
    } else if (m.type === 'oyunHazir') {
      // Açılan oyun ekranına son kaydı gönder, panele haber ver
      ws.send(JSON.stringify({ type: 'kayit', data: saveData }));
      broadcast(m);
    } else if (m.type === 'kayitYaz' && m.data && typeof m.data === 'object') {
      writeSave(m.data);
    } else if (m.type === 'kayitSil') {
      saveData = null;
      try { fs.rmSync(SAVE_FILE, { force: true }); } catch {}
      broadcast({ type: 'control', action: 'yeniGece' });
    } else if (m.type === 'oyunDurum') {
      broadcast(m);
    } else if (m.type === 'ozetPng' && typeof m.veri === 'string' && m.veri.startsWith('data:image/png;base64,')) {
      // Gecenin özeti: paylaşmak için dikey PNG (data/ozetler)
      try {
        const klasor = path.join(DATA_DIR, 'ozetler'); fs.mkdirSync(klasor, { recursive: true });
        const ad = `${String(m.gun || '').replace(/[^0-9-]/g, '') || 'gece'}_gece${Number(m.gece) || 0}${m.dustu ? '_dustu' : ''}_${Date.now().toString(36)}.png`;
        fs.writeFileSync(path.join(klasor, ad), Buffer.from(m.veri.slice(22), 'base64'));
        log(`[özet] data/ozetler/${ad} kaydedildi`);
        broadcast({ type: 'ozetKaydedildi', ad });
      } catch (e) { log('[özet hatası] ' + e.message); }
    } else if (m.type === 'geceOzet' && m.data) {
      try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.appendFileSync(STAT_FILE, JSON.stringify(m.data) + '\n'); log(`[istatistik] gece ${m.data.gece} kaydedildi`); } catch (e) { log('[istatistik hatası] ' + e.message); }
    }
  });
});

// ---------- Odanın hediye listesi (ad, jeton, resim): oyun hediyeleri gerçek adı ve resmiyle gösterir ----------
const HEDIYE_FILE = path.join(DATA_DIR, 'hediyeler.json');
let hediyeListesi = [];
try { hediyeListesi = JSON.parse(fs.readFileSync(HEDIYE_FILE, 'utf8')); } catch {}
function hediyeleriBul(o, out = [], derin = 0) {
  if (!o || typeof o !== 'object' || derin > 6) return out;
  if (Array.isArray(o)) { for (const x of o) hediyeleriBul(x, out, derin + 1); return out; }
  const coin = o.diamond_count ?? o.diamondCount;
  if (o.name && coin !== undefined) {
    const img = o.image?.url_list?.[0] || o.image?.urlList?.[0] || o.icon?.url_list?.[0] || '';
    out.push({ id: String(o.id ?? ''), name: String(o.name), coin: Number(coin) || 0, img });
    return out;
  }
  for (const v of Object.values(o)) if (v && typeof v === 'object') hediyeleriBul(v, out, derin + 1);
  return out;
}
async function hediyeListesiCek(c) {
  try {
    const ham = await c.fetchAvailableGifts();
    const list = hediyeleriBul(ham).filter((g, i, a) => a.findIndex(x => x.name === g.name) === i);
    if (!list.length) { log('[hediye listesi] boş geldi'); return; }
    hediyeListesi = list;
    fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(HEDIYE_FILE, JSON.stringify(list));
    broadcast({ type: 'hediyeListesi', list });
    log(`[hediye listesi] ${list.length} hediye alındı`);
  } catch (e) { log('[hediye listesi alınamadı] ' + (e?.message || e)); }
}

// ---------- TikTok bağlantısı ----------
let conn = null;
let wantConnected = false;
let retryTimer = null;
const streaks = new Map(); // seri hediyelerde son sayılan adet

// Gecikme ölçümü: izleyicinin gönderdiği an → sunucuya ulaştığı an
const lag = { avg: 0, last: 0, n: 0, max: 0 };
function noteLag(d) {
  const sent = Number(d?.common?.clientSendTime || d?.common?.createTime);
  if (!sent) return;
  const ms = Date.now() - sent;
  if (ms < 0 || ms > 120000) return; // saat farkı/eski mesaj
  lag.last = ms; lag.n++; lag.max = Math.max(lag.max, ms);
  lag.avg = lag.n === 1 ? ms : lag.avg * 0.8 + ms * 0.2;
}
setInterval(() => { if (lag.n) { broadcast({ type: 'lag', avg: Math.round(lag.avg), last: lag.last, max: lag.max }); lag.max = 0; } }, 5000);

function userOf(u) {
  if (!u) return null;
  // Kütüphane v2.5+ (proto v3): displayId / id / avatarThumb.urlList
  // Eski şema: uniqueId / userId / profilePicture.urls — ikisi de desteklenir
  const handle = u.displayId || u.uniqueId || '';
  const id = handle || u.idStr || u.id || u.userId;
  if (!id) return null;
  const avatar = u.avatarThumb?.urlList?.[0] || u.profilePicture?.urls?.[0] || u.profilePicture?.urlList?.[0] || '';
  return { id: String(id), name: u.nickname || handle || 'izleyici', avatar };
}

async function disconnectTikTok(reason) {
  clearTimeout(retryTimer);
  const c = conn; conn = null;
  if (c) { try { c.removeAllListeners(); await c.disconnect(); } catch {} }
  streaks.clear();
  setStatus('kapali', reason || '');
}

function scheduleRetry(reason) {
  if (!wantConnected) return;
  clearTimeout(retryTimer);
  setStatus('bekliyor', `${reason} — 20 sn sonra tekrar denenecek`);
  retryTimer = setTimeout(connectTikTok, 20000);
}

async function connectTikTok() {
  if (!config.username) { setStatus('kapali', 'Kullanıcı adı girilmedi'); return; }
  await disconnectTikTok();
  wantConnected = true;
  setStatus('baglaniyor', '@' + config.username);

  const opts = { processInitialData: false, enableExtendedGiftInfo: false };
  if (config.signApiKey) opts.signApiKey = config.signApiKey;
  const c = new TikTokLiveConnection(config.username, opts);
  conn = c;

  c.on(WebcastEvent.CHAT, (d) => {
    noteLag(d);
    const user = userOf(d.user); if (!user) return;
    broadcast({ type: 'event', kind: 'chat', user, text: String(d.content ?? d.comment ?? '') });
  });

  c.on(WebcastEvent.LIKE, (d) => {
    noteLag(d);
    const user = userOf(d.user); if (!user) return;
    broadcast({ type: 'event', kind: 'like', user, count: Number(d.count ?? d.likeCount) || 1, total: Number(d.total ?? d.totalLikeCount) || 0 });
  });

  c.on(WebcastEvent.GIFT, (d) => {
    noteLag(d);
    const user = userOf(d.user); if (!user) return;
    const det = d.gift || d.giftDetails || {};
    const diamonds = Number(det.diamondCount) || 1;
    const giftType = det.type ?? det.giftType;
    let count;
    if (giftType === 1) {
      // Seri hediye: her olayda artan repeatCount gelir, sadece farkı say
      const key = `${user.id}:${d.giftId}:${d.groupId}`;
      const prev = streaks.get(key) || 0;
      count = Math.max(0, (d.repeatCount || 1) - prev);
      if (d.repeatEnd) streaks.delete(key); else streaks.set(key, d.repeatCount || 1);
      if (streaks.size > 2000) streaks.clear();
    } else {
      count = d.repeatCount || 1;
    }
    if (count <= 0) return;
    broadcast({
      type: 'event', kind: 'gift', user,
      giftId: String(d.giftId ?? det.id ?? ''), giftName: det.name || det.giftName || 'Hediye',
      giftImage: det.image?.urlList?.[0] || det.giftImage?.giftPictureUrl || '',
      diamonds, count, coins: diamonds * count,
    });
  });

  // Yayına giren izleyici (karşılama için)
  c.on(WebcastEvent.MEMBER, (d) => {
    const user = userOf(d.user); if (user) broadcast({ type: 'event', kind: 'member', user });
  });
  c.on(WebcastEvent.FOLLOW, (d) => {
    const user = userOf(d.user); if (user) broadcast({ type: 'event', kind: 'follow', user });
  });
  c.on(WebcastEvent.SHARE, (d) => {
    const user = userOf(d.user); if (user) broadcast({ type: 'event', kind: 'share', user });
  });
  c.on(WebcastEvent.ROOM_USER, (d) => {
    broadcast({ type: 'viewers', count: Number(d.total ?? d.viewerCount) || 0 });
  });
  c.on(WebcastEvent.STREAM_END, () => {
    wantConnected = false; disconnectTikTok('Yayın sona erdi');
  });
  c.on(ControlEvent.DISCONNECTED, (e) => {
    if (conn !== c) return;
    scheduleRetry('Bağlantı koptu' + (e?.reason ? ` (${e.reason})` : ''));
  });
  c.on(ControlEvent.ERROR, (e) => log('[hata] ' + (e?.message || e)));

  try {
    const st = await c.connect();
    if (conn !== c) return;
    setStatus('bagli', `@${config.username} · oda ${st.roomId}`);
    hediyeListesiCek(c);
  } catch (err) {
    if (conn !== c) return;
    const name = err?.constructor?.name || '';
    const raw = err?.message || String(err);
    let msg = raw;
    if (name === 'UserOfflineError') msg = 'Kullanıcı şu an canlı yayında değil';
    else if (/Room ID|live status/i.test(raw)) msg = `@${config.username} için açık yayın odası bulunamadı. Henüz "CANLI Yayın Yap"a basılmadıysa normal; yayın başlayınca kendiliğinden bağlanır. Yayındaysan kullanıcı adını kontrol et.`;
    else if (/rate ?limit|429/i.test(raw)) msg = 'İmza sunucusu istek sınırına takıldı; biraz bekleyip tekrar denenecek (sık olursa Euler API anahtarı gir)';
    log('[bağlantı hatası] ' + raw);
    scheduleRetry(msg);
  }
}

server.listen(PORT, () => {
  log(`Köyü Koru sunucusu hazır`);
  log(`  Oyun   : http://localhost:${PORT}/`);
  log(`  Kontrol     : http://localhost:${PORT}/panel`);
});
