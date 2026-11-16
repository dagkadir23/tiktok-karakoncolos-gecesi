// Köyü Koru — kontrol + deneme paneli
(() => {
'use strict';
const A = window.KARA;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const STATE = { kapali: 'Kapalı', baglaniyor: 'Bağlanıyor', bagli: 'Bağlı', bekliyor: 'Bekliyor' };
let ws = null, lastGame = 0, lastCevap = null;
const send = (o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };

$('#rules').innerHTML = A.kurallar.map(r => `<li>${esc(r)}</li>`).join('');
$('#gifts').innerHTML = A.hediyeler.map(h => `<li><b>${esc(h.hediye)} → ${esc(h.ad)}</b>: ${esc(h.acik)} <span class="small">(eşleşen adlar: ${esc(h.adlar.join(', '))}; listede olmayan hediye ${h.min}+ jetonsa bu etkiyi yapar)</span></li>`).join('');
$('#giftRow').innerHTML = A.hediyeler.map(h => `<button data-gift="${h.min}|${esc(h.hediye)}">${esc(h.hediye)} → ${esc(h.ad)}</button>`).join('') + '<button data-gift="1|Gül|10">Gül ×10 (ok yağmuru)</button><button data-gift="500|Bilinmeyen 500">Listede olmayan 500 jeton</button>';

function log(html) { const el = $('#log'), d = document.createElement('div'); d.innerHTML = `<span class="small">${new Date().toLocaleTimeString('tr-TR')}</span> ${html}`; el.prepend(d); while (el.children.length > 200) el.lastChild.remove(); }
function desc(e) { const n = esc(e.user?.name); if (e.kind === 'chat') return `<b>${n}</b>: ${esc(e.text)}`; if (e.kind === 'like') return `<b>${n}</b> ${e.count} beğeni`; if (e.kind === 'gift') return `<b>${n}</b> ${esc(e.giftName)} ×${e.count} (${e.coins} jeton)`; return `<b>${n}</b> ${e.kind}`; }
function setStatus(s) { const el = $('#status'); el.className = 'status s-' + s.state; el.querySelector('b').textContent = STATE[s.state] || s.state; el.querySelector('span').textContent = s.detail || ''; }

let likeBuf = 0, likeTimer = null;
function connect() {
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws.onclose = () => { setStatus({ state: 'kapali', detail: 'Yerel sunucu kapalı (baslat.bat çalışıyor mu?)' }); setTimeout(connect, 2000); };
  ws.onmessage = (m) => {
    let d; try { d = JSON.parse(m.data); } catch { return; }
    if (d.type === 'status') setStatus(d);
    else if (d.type === 'config') { if (d.username && !$('#user').value) $('#user').value = '@' + d.username; if (d.hasApiKey) $('#key').placeholder = 'Kayıtlı (değiştirmek için yaz)'; }
    else if (d.type === 'event' && !d.sim) {
      if (d.kind === 'like') { likeBuf += d.count || 1; if (!likeTimer) likeTimer = setTimeout(() => { log(`<span class="tag t-live">canlı</span>${likeBuf} beğeni (5 sn)`); likeBuf = 0; likeTimer = null; }, 5000); }
      else log(`<span class="tag t-live">canlı</span>${desc(d)}`);
    }
    else if (d.type === 'oyunDurum' && d.oyun === 'karakoncolos') show(d);
    else if (d.type === 'viewers') $('#gViewers').textContent = d.count;
    else if (d.type === 'ozetKaydedildi') log(`<span class="tag">özet</span>Gecenin özeti kaydedildi: <a href="/ozetler/${encodeURIComponent(d.ad)}" target="_blank">${esc(d.ad)}</a> (data/ozetler klasörü)`);
    else if (d.type === 'lag') { const s = (ms) => (ms / 1000).toFixed(1).replace('.', ','); $('#gLag').textContent = `ort. ${s(d.avg)} sn · en çok ${s(d.max)} sn`; }
  };
}
connect();
const DURUM = { toplanma: 'Toplanma', dalga: 'Dalga', mola: 'Mola', safak: 'Şafak' };
// Yayıncı yardımcısı: önemli anda kısa uyarı sesi
let uyariAcik = true, sonSoyle = '', sonOncelik = 0, ac = null;
const paintUyari = () => { $('#btnUyari').textContent = uyariAcik ? 'Sesli uyarı açık' : 'Sesli uyarı kapalı'; $('#btnUyari').classList.toggle('on', uyariAcik); };
$('#btnUyari').onclick = () => { uyariAcik = !uyariAcik; paintUyari(); };
function bip(n) {
  if (!uyariAcik) return;
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    for (let i = 0; i < n; i++) { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * 0.18; o.frequency.value = 880; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.16); } } catch {}
}
function soyle(y) {
  if (!y) return;
  const kutu = $('#soyleKutu'), renk = y.o >= 3 ? '#b03a2e' : y.o === 2 ? '#b8862a' : y.o === 1 ? '#2f7a3a' : '#ddd3c2';
  kutu.style.borderColor = renk; kutu.style.background = y.o >= 3 ? '#fbeceb' : y.o === 2 ? '#fbf3e2' : '#fff';
  if (y.m !== sonSoyle) { $('#soyle').textContent = y.m; if (y.o >= 2 && (y.o > sonOncelik || y.m.slice(0, 12) !== sonSoyle.slice(0, 12))) bip(y.o >= 3 ? 3 : 1); sonSoyle = y.m; }
  sonOncelik = y.o;
}
function show(d) {
  lastGame = Date.now(); $('#gScreen').textContent = 'Açık';
  soyle(d.yayinci);
  $('#gAsama').textContent = `${d.gece}. gece · ${d.bolum} · ${DURUM[d.durum]}${d.durum === 'dalga' || d.durum === 'mola' ? ` ${d.dalga}/${d.dalgaN}` : ''} (${Math.floor(d.sure / 60)} dk ${d.sure % 60} sn)`;
  $('#gCanavar').textContent = `${d.canavar} sahnede · ${d.kuyruk} bekliyor` + (d.boss ? ` · ${d.boss.ad} ${d.boss.hp}/${d.boss.max}` : '');
  $('#gCit').textContent = A.yollar.map((y, i) => `${y} %${d.cit[i]}`).join(' · ');
  $('#gEv').textContent = `${d.evler}/${A.evSayisi} ev · ocak %${d.ates}` + (d.kurtarma ? ` · SON EV ${d.kurtarma}` : '') + (d.rekor ? ` · rekor: ${d.rekor}` : '');
  $('#gOyuncu').textContent = `${d.oyuncu} (${d.aktif} aktif)`;
  $('#gMuhtar').textContent = (d.muhtar || 'boş') + (d.heyet.length ? ` · heyet: ${d.heyet.join(', ')}` : '');
  $('#gBeg').textContent = `${d.begeni} beğeni · sıradaki: ${d.kademe}`;
  $('#gSoru').textContent = d.bilmece ? `Bilmece: ${d.bilmece} (cevap: ${d.bilmeceCevap})` : d.oylama ? `Oylama: ${A.yollar.map((s, i) => `${s} ${d.oylama[i]}`).join(' · ')}` : '—';
  $('#gHediye').innerHTML = d.hediyeAdlari && d.hediyeAdlari.length ? d.hediyeAdlari.map(esc).join('<br>') : 'Bu gece henüz gerçek hediye yok';
  $('#gGorev').textContent = d.gorev ? `${d.gorev.ad} · %${d.gorev.yuzde} · ${d.gorev.kalan} sn` : '—';
  $('#gAnons').textContent = d.anonsSes ? `Açık · ${d.anonsSes}` : 'Bu bilgisayarda Türkçe ses yok (Windows ayarlarından Türkçe konuşma paketi eklenebilir)';
  $('#gSure').textContent = d.sureCarpan < 1 ? `Kısaltılmış (×${d.sureCarpan})` : 'Normal';
  lastCevap = d.bilmeceCevap;
  $('#gTop').innerHTML = d.ilk5.length ? d.ilk5.map(p => `<li>${esc(p.ad)} — ${esc(p.rutbe)} · ${p.xp} puan</li>`).join('') : '<li class="small">Henüz kimse yok</li>';
}
setInterval(() => { if (Date.now() - lastGame > 3000) $('#gScreen').textContent = 'Açık değil — http://localhost:3960/ sayfasını aç'; }, 1000);

$('#btnConnect').onclick = () => { const username = $('#user').value.trim().replace(/^@/, ''); if (!username) { $('#user').focus(); return; } const o = { type: 'connect', username }; if ($('#key').value.trim()) o.signApiKey = $('#key').value.trim(); send(o); };
$('#btnDisconnect').onclick = () => send({ type: 'disconnect' });

function onay(b, fn) { if (!b.dataset.sure) { b.dataset.sure = '1'; const old = b.textContent; b.textContent = 'Emin misin? Tekrar bas'; setTimeout(() => { delete b.dataset.sure; b.textContent = old; }, 3000); return; } delete b.dataset.sure; fn(); }
document.querySelectorAll('[data-ctl]').forEach(b => b.onclick = () => { const go = () => { send({ type: 'control', action: b.dataset.ctl }); log(`<span class="tag">kontrol</span>${esc(b.textContent)}`); }; b.classList.contains('danger') ? onay(b, go) : go(); });
$('#btnYeni').onclick = (e) => onay(e.currentTarget, () => { send({ type: 'kayitSil' }); log('<span class="tag">kontrol</span>Gece baştan başlatıldı'); });
let sfx = A.ses !== false, muz = A.muzik !== false;
const paint = () => { $('#btnSound').textContent = sfx ? 'Efektler açık' : 'Efektler kapalı'; $('#btnSound').classList.toggle('on', sfx); $('#btnMusic').textContent = muz ? 'Müzik açık' : 'Müzik kapalı'; $('#btnMusic').classList.toggle('on', muz); };
paint(); $('#musicVol').value = Math.round((A.muzikSes ?? 0.4) * 100);
$('#btnSound').onclick = () => { sfx = !sfx; paint(); send({ type: 'control', action: 'ses', value: sfx }); };
$('#btnMusic').onclick = () => { muz = !muz; paint(); send({ type: 'control', action: 'muzik', value: muz }); };
$('#musicVol').oninput = () => send({ type: 'control', action: 'muzikSes', value: $('#musicVol').value / 100 });
document.querySelectorAll('[data-gorev]').forEach(b => b.onclick = () => { const [action, value] = b.dataset.gorev.split('|'); send({ type: 'control', action, value: +value }); log(`<span class="tag">çağrı</span>${esc(b.textContent)}`); });
let anons = A.anons?.acik !== false;
const paintAnons = () => { $('#btnAnons').textContent = anons ? 'Sesli anons açık' : 'Sesli anons kapalı'; $('#btnAnons').classList.toggle('on', anons); };
paintAnons(); $('#btnAnons').onclick = () => { anons = !anons; paintAnons(); send({ type: 'control', action: 'anons', value: anons }); };
$('#hizli').value = A.hizliGece || 'normal';
$('#hizli').onchange = () => send({ type: 'control', action: 'hizliGece', value: $('#hizli').value });

function istatistik() {
  fetch('/istatistik').then(r => r.json()).then(list => {
    if (!list.length) return;
    const sat = list.slice(0, 8).map(s => {
      const as = Object.entries(s.dalgalar || {}).map(([k, a]) => `${k} ${a.kisi}k/${a.dk}dk`).join(' · ');
      return `<tr><td>${esc(s.gun)} #${s.gece}</td><td>${s.dk} dk</td><td>${s.kisi} kişi (en çok ${s.aktifMax} aktif)</td><td>${s.yorum} yorum · ${s.begeni} beğeni · ${s.jeton} jeton</td><td>${s.evler}/${A.evSayisi} ev · ${s.olduruldu} canavar</td><td>${esc(s.muhtar || '—')}</td><td class="small">${esc(as)}</td></tr>`;
    }).join('');
    $('#stat').innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:12px"><tr style="text-align:left"><th>Gece</th><th>Süre</th><th>Katılım</th><th>Etkileşim</th><th>Sonuç</th><th>Muhtar</th><th>Dalga başına kişi/süre</th></tr>${sat}</table>`;
  }).catch(() => {});
}
istatistik(); setInterval(istatistik, 30000);

// ---------- sahte izleyiciler ----------
const ADLAR = ['ayse', 'mehmet', 'zeynep', 'can', 'elif', 'burak', 'selin', 'emre', 'deniz', 'mert', 'ece', 'kerem', 'irem', 'arda', 'defne', 'umut', 'nehir', 'efe', 'derin', 'onur', 'bora', 'lale', 'tuna', 'yaren', 'kaan'];
let n = 0; const joined = [];
const yeni = () => { n++; return { id: `deneme_${n}`, name: `${ADLAR[n % ADLAR.length]}_${n}`, avatar: '' }; };
const biri = () => joined.length ? joined[(Math.random() * joined.length) | 0] : null;
const ev = (e, quiet) => { send({ type: 'sim', event: e }); if (!quiet) log(`<span class="tag">deneme</span>${desc(e)}`); };
const join = (quiet) => { const u = yeni(); joined.push(u); ev({ kind: 'chat', user: u, text: 'katıl' }, quiet); return u; };
const spamU = { id: 'deneme_spam', name: 'spamci_test', avatar: '' };
const YORUM = ['hadi köylüler!', 'vur vur', 'ocağı harlayın', 'geliyorlar', 'dayan köy', 'çite çıkın', 'şafak yakın'];
const SIM = {
  join1: () => join(), join10: () => { for (let i = 0; i < 10; i++) join(true); log('<span class="tag">deneme</span>10 kişi katıldı'); },
  join40: () => { for (let i = 0; i < 40; i++) join(true); log('<span class="tag">deneme</span>40 kişi katıldı'); },
  genel: () => ev({ kind: 'chat', user: biri() || join(), text: YORUM[(Math.random() * YORUM.length) | 0] }),
  yagmur: () => { let k = 0; const iv = setInterval(() => { ev({ kind: 'chat', user: biri() || join(true), text: YORUM[(Math.random() * YORUM.length) | 0] }, true); if (++k >= 40) clearInterval(iv); }, 250); log('<span class="tag">deneme</span>Yorum yağmuru'); },
  like: () => ev({ kind: 'like', user: biri() || yeni(), count: 15 }),
  likeRain: () => { let k = 0; const iv = setInterval(() => { ev({ kind: 'like', user: biri() || yeni(), count: 15 }, true); if (++k >= 40) clearInterval(iv); }, 150); log('<span class="tag">deneme</span>Beğeni yağmuru'); },
  uye: () => { for (let i = 0; i < 5; i++) ev({ kind: 'member', user: yeni() }, true); log('<span class="tag">deneme</span>5 kişi yayına girdi'); },
  takip: () => ev({ kind: 'follow', user: biri() || yeni() }),
  paylas: () => ev({ kind: 'share', user: biri() || yeni() }),
  cevap: () => { if (!lastCevap) { log('<span class="tag">deneme</span>Şu an bilmece yok'); return; } ev({ kind: 'chat', user: biri() || yeni(), text: lastCevap }); },
  oy: () => { for (let i = 0; i < 12; i++) ev({ kind: 'chat', user: joined[i % Math.max(1, joined.length)] || yeni(), text: String(1 + (Math.random() * 3 | 0)) }, true); log('<span class="tag">deneme</span>12 yol oyu'); },
  spam: () => { ev({ kind: 'chat', user: spamU, text: 'katıl' }, true); for (let i = 0; i < 50; i++) ev({ kind: 'chat', user: spamU, text: 'vur ' + i }, true); for (let i = 0; i < 34; i++) ev({ kind: 'like', user: spamU, count: 15 }, true); log('<span class="tag">deneme</span>spamci_test: 50 yorum + ~500 beğeni'); },
};
document.querySelectorAll('[data-sim]').forEach(b => b.onclick = () => SIM[b.dataset.sim]());
document.querySelectorAll('[data-gift]').forEach(b => b.onclick = () => { const [d, name, c] = b.dataset.gift.split('|'); const count = +(c || 1); ev({ kind: 'gift', user: biri() || join(), giftName: name, diamonds: +d, count, coins: +d * count }); });
let demo = null;
$('#btnDemo').onclick = () => {
  if (demo) { clearInterval(demo); demo = null; $('#btnDemo').textContent = 'Otomatik demo'; $('#btnDemo').classList.remove('on'); return; }
  $('#btnDemo').textContent = 'Demoyu durdur'; $('#btnDemo').classList.add('on');
  if (joined.length < 12) for (let i = 0; i < 12; i++) join(true);
  demo = setInterval(() => {
    const r = Math.random(), u = biri();
    if (r < 0.04 && joined.length < 60) join(true);
    else if (r < 0.55) ev({ kind: 'like', user: u, count: 1 + ((Math.random() * 15) | 0) }, true);
    else if (r < 0.88) ev({ kind: 'chat', user: u, text: lastCevap && Math.random() < 0.15 ? lastCevap : YORUM[(Math.random() * YORUM.length) | 0] }, true);
    else if (r < 0.96) ev({ kind: 'gift', user: u, giftName: 'Gül', diamonds: 1, count: 1, coins: 1 }, true);
    else if (r < 0.99) ev({ kind: 'gift', user: u, giftName: 'Kalp', diamonds: 10, count: 1, coins: 10 }, true);
    else ev({ kind: 'gift', user: u, giftName: 'Donut', diamonds: 30, count: 1, coins: 30 }, true);
  }, 400);
};
})();
