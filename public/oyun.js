// Köyü Koru — oyun mantığı ve ekran katmanı (HUD)
import { Sahne, YOL_X, CIT_Z, DOGMA_Z } from './sahne.js';
import { Ses } from './ses.js';

const A = window.KARA;
const W = 1080, H = 1920;
const hud = document.getElementById('hud');
const ctx = hud.getContext('2d');
const S3 = new Sahne(document.getElementById('gl'));
const ses = new Ses(A);
const PARAM = new URLSearchParams(location.search);
const GUVENLI = PARAM.has('guvenli');      // ?guvenli=1 → TikTok arayüz bölgelerini göster (yerleşim kontrolü)
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", "Helvetica Neue", Arial, sans-serif';
const C = {
  panel: 'rgba(10,14,23,.80)', panelKoyu: 'rgba(7,10,17,.90)', kenar: 'rgba(232,206,160,.24)',
  krem: '#f2e8d5', soluk: '#a9a191', ates: '#ffae4a', atesKoyu: '#d8692a', kirmizi: '#e0604a', yesil: '#8cc47e',
  altin: '#e8c066', mavi: '#9cc4ec', buz: '#bfe6ff', kan: '#b8402e',
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const now = () => Date.now();
const today = () => new Date().toISOString().slice(0, 10);
const trLower = (s) => String(s || '').toLocaleLowerCase('tr-TR');
const kisalt = (s, n = 14) => { s = String(s || '').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const sure = (s) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const ASCII = { 'ı': 'i', 'ş': 's', 'ğ': 'g', 'ü': 'u', 'ö': 'o', 'ç': 'c', 'â': 'a', 'î': 'i', 'û': 'u' };
const sade = (t) => trLower(t).replace(/[ışğüöçâîû]/g, c => ASCII[c]).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const KATIL = A.katilKelimeleri.map(sade);
const sayiTR = (n) => Math.round(n).toLocaleString('tr-TR');
const DALGA_N = A.dalgalar.length;

// ================= DURUM (kaydedilir) =================
function yeniGece(eski) {
  const G = {
    ver: 1, gun: today(), gece: eski ? eski.gece + 1 : 1,
    durum: 'toplanma', durumT: 0, geriSayim: A.toplanmaSure,
    dalga: -1, dalgaT: 0, kuyruk: [], canavarlar: [], birimler: [], sonId: 1,
    cit: [A.citCan, A.citCan, A.citCan], citMax: [A.citCan, A.citCan, A.citCan], kirik: [false, false, false], kazik: false,
    evler: A.evSayisi, ates: A.ates.baslangic, begeniToplam: 0, begeniKademe: 0, fener: false, uyandi: false,
    oyuncular: eski ? eski.oyuncular : {}, koltuk: { muhtar: null, heyet: [] }, kalici: eski ? (eski.kalici || {}) : {},
    bilmece: null, sorulan: eski ? (eski.sorulan || []) : [], oylama: null, gorev: null,
    rekor: eski ? (eski.rekor || null) : null, kurtarma: null, kurtarmaSay: 0, takipFener: [], haberciT: 0, sandik: null,
    kahraman: null, kahramanT: rand(...A.kahramanAralik), boss: null, tipiT: 0, sureCarpan: 1, molaSira: 0, sonuc: null,
    stat: { bas: Date.now(), yorum: 0, begeni: 0, jeton: 0, olduruldu: 0, aktifMax: 0, kisi: {}, dalga: {} },
  };
  for (const p of Object.values(G.oyuncular)) { p.sxp = 0; p.def = null; p.takipOdul = false; }
  return G;
}
let G = yeniGece(null);
let yuklendi = false;
// Geçici (kaydedilmez)
const V = { bildirim: [], balon: new Map(), lim: new Map(), online: false, aktif: 1, t: 0, atisAcc: 0, atisSira: 0, npcT: 0, rutbeKuyruk: new Map(), ipucuT: 0, vurusFlas: 0 };

function haftaAnahtar(d = new Date()) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const g = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - g); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return `${t.getUTCFullYear()}-H${Math.ceil(((t - y0) / 86400000 + 1) / 7)}`;
}

// ================= YARDIMCILAR =================
function bildir(metin, renk = C.krem, sureS = 3.6, ikon = null) {
  const ayni = V.bildirim.find(b => b.metin === metin); if (ayni) { ayni.t = Math.min(ayni.t, 0.3); return; }
  V.bildirim.unshift({ metin, renk, t: 0, life: sureS, ikon });
  if (V.bildirim.length > 6) V.bildirim.length = 6;
}
function odakla(p, sebep, oncelik = 1, anonsMetni) {
  if (!p) return;
  if (anonsMetni) ses.anons(anonsMetni);
  V.odakKuyruk = (V.odakKuyruk || []).filter(o => o.p.id !== p.id);
  V.odakKuyruk.push({ p, sebep, oncelik, t: now() });
  V.odakKuyruk.sort((a, b) => b.oncelik - a.oncelik); V.odakKuyruk.length = Math.min(V.odakKuyruk.length, 4);
}
function istat(p, alan, n = 1) {
  const st = G.stat; if (!st) return;
  if (alan) st[alan] = (st[alan] || 0) + n;
  const k = G.durum === 'dalga' ? 'd' + (G.dalga + 1) : G.durum;
  const a = st.dalga[k] = st.dalga[k] || { sure: 0, kisi: {}, yorum: 0, begeni: 0, jeton: 0 };
  if (alan && alan in a) a[alan] += n;
  if (p) { a.kisi[p.id] = 1; st.kisi[p.id] = 1; }
}
function defter(p) { return p.def = p.def || { oldurme: 0, jeton: 0, yorum: 0, boss: [], bilmece: 0 }; }
function kalici(p) { return G.kalici[p.id] = G.kalici[p.id] || { ad: p.ad, avatar: p.avatar, sonGun: '', seri: 0, hafta: {}, unvan: [] }; }
function unvanVer(p, k) { const kk = kalici(p); kk.unvan = kk.unvan || []; if (kk.unvan.includes(k)) return false; kk.unvan.push(k); bildir(`${kisalt(p.ad, 16)} artık "${A.unvanAd[k]}"`, C.altin, 4); return true; }
function unvanAdi(p) { const u = (G.kalici[p.id] || {}).unvan || []; const k = A.unvanSira.find(x => u.includes(x)); return k ? A.unvanAd[k] : ''; }
function katilmis(p) { return p && p.katildi === G.gece; }
function aktifOyuncular() { const s = now() - A.aktifPencere * 1000; return Object.values(G.oyuncular).filter(p => katilmis(p) && p.son > s); }

// ================= UNVAN VE KOLTUK =================
function rutbeIdx(xp) { let i = 0; A.rutbeler.forEach((r, k) => { if (xp >= r.xp) i = k; }); return i; }
function rutbeAdi(p) {
  if (G.koltuk.muhtar === p.id) return 'Muhtar';
  if (G.koltuk.heyet.includes(p.id)) return 'İhtiyar Heyeti';
  return A.rutbeler[rutbeIdx(p.xp)].ad;
}
function xpVer(p, miktar) {
  if (!p || !miktar) return;
  const once = rutbeIdx(p.xp);
  p.xp += miktar; p.sxp = (p.sxp || 0) + miktar;
  const kk = kalici(p); const hk = haftaAnahtar(); kk.hafta[hk] = (kk.hafta[hk] || 0) + miktar; kk.ad = p.ad; kk.avatar = p.avatar || kk.avatar;
  const sonra = rutbeIdx(p.xp);
  if (sonra > once) V.rutbeKuyruk.set(p.id, Math.max(sonra, V.rutbeKuyruk.get(p.id) || 0));
}
const TOREN = {
  muhtar: { baslik: 'KÖYÜN YENİ MUHTARI', unvan: 'Muhtar', zemin: '#2a1810', kenar: '#e8c066', isim: '#f8e2a0', sure: 6.5, alt: 'Mühür artık onda. Köy ona emanet.', anons: (p) => `Köyün yeni muhtarı ${p.ad}!` },
  heyet: { baslik: 'İHTİYAR HEYETİNE GİRDİ', unvan: 'İhtiyar Heyeti', zemin: '#142230', kenar: '#b9c9d8', isim: '#e6eef6', sure: 4.8, alt: 'Köyün büyükleri arasında yerini aldı.', anons: (p) => `${p.ad} ihtiyar heyetine girdi!` },
};
function koltuklariHesapla() {
  const list = Object.values(G.oyuncular).filter(katilmis).sort((a, b) => (b.sxp || 0) - (a.sxp || 0));
  const eski = G.koltuk;
  const k = { muhtar: null, heyet: [] };
  if (list[0] && list[0].sxp >= A.muhtarMinXp) k.muhtar = list[0].id;
  k.heyet = list.filter(p => p.id !== k.muhtar && p.sxp >= A.heyetMinXp).slice(0, 2).map(p => p.id);
  G.koltuk = k;
  if (k.muhtar && k.muhtar !== eski.muhtar) { const p = G.oyuncular[k.muhtar]; toren('muhtar', p); if (eski.muhtar && G.oyuncular[eski.muhtar]) bildir(`${kisalt(G.oyuncular[eski.muhtar].ad, 16)} mührü kaptırdı`, C.soluk); }
  for (const id of k.heyet) if (!eski.heyet.includes(id) && id !== eski.muhtar) toren('heyet', G.oyuncular[id]);
  for (const [id, idx] of V.rutbeKuyruk) {
    if (id === k.muhtar || k.heyet.includes(id)) continue;
    const p = G.oyuncular[id]; if (!p) continue;
    const r = A.rutbeler[idx].ad;
    bildir(`${kisalt(p.ad, 16)} artık ${r}`, C.mavi, 3);
    if (idx >= 2) { ses.rutbe(); odakla(p, r, 3 + idx, `${p.ad} ${r} oldu!`); }
  }
  V.rutbeKuyruk.clear();
}
function toren(tur, p) {
  if (!p) return;
  V.toren = (V.toren || []).filter(x => x.p.id !== p.id);
  V.toren.push({ tur, p, t: 0 });
  ses.fanfar(); odakla(p, TOREN[tur].unvan, tur === 'muhtar' ? 9 : 7, TOREN[tur].anons(p));
}
// Bir izleyicinin Muhtar olması için gereken jeton (yeni gelen biri için)
function muhtarJeton() {
  const m = G.koltuk.muhtar ? G.oyuncular[G.koltuk.muhtar] : null;
  const hedef = Math.max(A.muhtarMinXp, m ? m.sxp + 1 : 0);
  return Math.max(1, Math.ceil(hedef / A.xp.hediyeJeton));
}

// ================= OYUNCU =================
function katil(u, kaynak) {
  let p = G.oyuncular[u.id];
  if (katilmis(p)) { p.ad = u.name; p.avatar = u.avatar || p.avatar; return p; }
  if (!p) { p = G.oyuncular[u.id] = { id: u.id, ad: u.name, avatar: u.avatar || '', xp: 0, sxp: 0, son: now(), katildi: G.gece }; }
  else { p.katildi = G.gece; p.ad = u.name; p.avatar = u.avatar || p.avatar; }
  p.son = now(); p.renk = renkOf(p.id);
  xpVer(p, A.xp.katil);
  if (V.davet) V.davet.delete(u.id);
  const un = unvanAdi(p);
  if (kaynak !== 'giris') bildir(`${un ? un + ' ' : ''}${kisalt(u.name, 16)} çite çıktı`, un ? C.altin : C.yesil, 2.6);
  ses.katil();
  const kk = kalici(p), bugun = today(), dun = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (kk.sonGun !== bugun) {
    kk.seri = kk.sonGun === dun ? (kk.seri || 0) + 1 : 1; kk.sonGun = bugun;
    if (kk.seri >= 2) {
      const bonus = Math.min(A.seri.max, A.seri.xp * kk.seri); xpVer(p, bonus);
      bildir(`${kisalt(p.ad, 14)} ${kk.seri}. gece üst üste nöbette · +${bonus}`, C.altin);
      odakla(p, `${kk.seri}. gece üst üste`, 2, `${p.ad}, ${kk.seri}. gece üst üste nöbette!`);
    }
  }
  istat(p);
  return p;
}
// Sesli anons için okunabilir ad: alt çizgi/rakam/emoji atılır, çok uzun ya da harfsizse boş döner
function sesAd(ad) {
  const s = String(ad || '').replace(/[_\.\-]+/g, ' ').replace(/[^A-Za-zÇĞİÖŞÜçğıöşü ]/g, '').replace(/\s+/g, ' ').trim().split(' ')[0] || '';
  return s.length >= 2 && s.length <= 14 ? s : '';
}
function renkOf(id) { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return ['#b85c3c', '#3c7cb8', '#5c9a4a', '#a8763a', '#8a4fa0', '#3a9a94', '#b84a6a', '#6a7ab8'][h % 8]; }
function balon(id, metin) { metin = String(metin || '').replace(/\s+/g, ' ').trim(); if (!metin) return; V.balon.set(id, { metin: kisalt(metin, 24), t: 0 }); }

// ================= CANAVARLAR =================
function atesCarpan() { let k = G.ates >= A.ates.harli ? A.ates.harliCarpan : 1; if (G.fener) k *= 1.1; k *= 1 + A.takipFenerGuc * ((G.takipFener || []).length); return k; }
function canavarYap(tur, yol) {
  const boss = A.bosslar[tur], tip = boss || A.canavarlar[tur];
  const can = boss ? Math.round(Math.max(tip.min, tip.saniye * dpsTahmin())) : Math.round(tip.can * (G.hpCarpan || 1));
  const x = YOL_X[yol] + rand(-1.6, 1.6) * (boss ? 0.3 : 1);
  const c = { id: G.sonId++, tur, x, bx: x, z: DOGMA_Z - (boss ? 4 : rand(0, 3)), y: tur === 'yarasa' ? 3.5 : 0, t: rand(0, 6), hT: rand(3, 8), hp: can, max: can, yol, hiz: tip.hiz * rand(0.9, 1.1), boss: !!boss, cit: false, giris: 0, seed: (Math.random() * 1e6) | 0 };
  if (boss) { c.olcek = 1; c.x = c.bx = YOL_X[yol]; }
  G.canavarlar.push(c);
  return c;
}
// Köyün saniyede vereceği tahmini hasar (aktif oyuncu sayısına göre): canavar canları buna göre ayarlanır,
// böylece 1 kişide de 50 kişide de gerilim olur. Hediyeler bunun üstüne gelir (ödül).
function dpsTahmin() {
  const aktif = Math.max(1, V.aktif);
  return aktif * (A.bekciAtes.hasar / A.bekciAtes.aralik + A.yorumOran * A.yorumHasar) + 2 * A.npcAtes.hasar / A.npcAtes.aralik;
}
function onCanavar() {   // çite en yakın (en tehlikeli) canavar
  let en = null; for (const c of G.canavarlar) if (c.hp > 0 && (!en || c.z > en.z)) en = c; return en;
}
function bossCanavar() { return G.boss ? G.canavarlar.find(c => c.id === G.boss.id) : null; }
function hedefSec(bossOnce) {
  const b = bossCanavar();
  if (bossOnce && b && b.gorunur !== false) return b;
  return onCanavar();
}
function hasarVer(c, miktar, p, kaynak) {
  if (!c || c.hp <= 0) return 0;
  let h = miktar * atesCarpan();
  if (c.tur === 'alkarisi' && c.gorunur === false) h *= A.alGorunmezHasar;
  if (c.tur === 'tepegoz' && c.gozAcik) h *= A.tepegozGoz.carpan;
  if (c.donmus) h *= 1.5;
  c.hp -= h; c.vuruldu = now();
  if (c.boss && p) { const d = defter(p); d.bossHasar = (d.bossHasar || 0) + h; }
  if (c.hp <= 0) olum(c, p, kaynak);
  return h;
}
function olum(c, p, kaynak) {
  c.hp = 0;
  G.canavarlar = G.canavarlar.filter(x => x !== c);
  G.stat.olduruldu++;
  // seri: 5 sn içinde 5+ canavar
  V.olumler = (V.olumler || []).filter(t => now() - t < 5000); V.olumler.push(now());
  if (V.olumler.length >= 5 && (!V.seri || V.olumler.length > V.seri.n || V.seri.t > 2.2)) { V.seri = { n: V.olumler.length, t: 0 }; if (V.olumler.length % 5 === 0) ses.basari(); }
  const tip = A.bosslar[c.tur] || A.canavarlar[c.tur];
  if (p) {
    xpVer(p, tip.xp * A.xp.oldurme); defter(p).oldurme++;
    const kk = kalici(p); kk.av = (kk.av || 0) + 1;
    if (defter(p).oldurme === 1 && p.girisT && now() - p.girisT < 180000) {   // yeni gelenin ilk canavarı: kişisel an
      seritEkle({ tur: 'ilkav', p, n: kk.av });
      const ad = sesAd(p.ad);
      if (now() - (V.ilkAvSesT || 0) > 5000) { V.ilkAvSesT = now(); ses.anons(`${ad || 'Yeni bekçimiz'} ilk canavarını devirdi!`); }
      odakla(p, 'İlk canavar', 7);
    }
  }
  if (c.boss) {
    ses.olum(true); ses.anons(`${tip.ad} yıkıldı!${p ? ' Son vuruş ' + p.ad + '!' : ''}`, true);
    V.bossYikildi = { ad: tip.ad, p, t: 0 };
    if (p) { xpVer(p, A.xp.bossSon); defter(p).boss.push(tip.ad); if (c.tur === 'karakoncolos') unvanVer(p, 'karakoncolos'); if (c.tur === 'tepegoz') unvanVer(p, 'tepegoz'); odakla(p, 'Son vuruş', 9); }
    G.boss = null;
  } else if (Math.random() < 0.5) ses.olum(false);
}
function citHasar(i, miktar) {
  if (G.kirik[i]) return;
  G.cit[i] = Math.max(0, G.cit[i] - miktar);
  if (G.cit[i] <= 0) {
    G.kirik[i] = true; ses.kaya();
    bildir(`${A.yollar[i]} yıkıldı! Canavarlar köye giriyor`, C.kirmizi, 4.5);
    ses.anons(`${A.yollar[i]} yıkıldı! Nazar kalkanı çiti onarır!`);
  }
}
function citOnar(i, oran) {
  const once = G.cit[i];
  G.cit[i] = Math.min(G.citMax[i], G.cit[i] + G.citMax[i] * oran);
  if (G.kirik[i] && G.cit[i] > G.citMax[i] * 0.15) { G.kirik[i] = false; bildir(`${A.yollar[i]} yeniden ayakta`, C.yesil); }
  return G.cit[i] - once;
}
function enZayifCit() { let en = 0; for (let i = 1; i < 3; i++) if (G.cit[i] / G.citMax[i] < G.cit[en] / G.citMax[en]) en = i; return en; }
function evSondur(sebep) {
  if (G.evler <= 0 || G.durum !== 'dalga') return;
  G.evler--; ses.basarisiz();
  bildir(`${sebep} · bir evin ışığı söndü (${G.evler}/${A.evSayisi})`, C.kirmizi, 4);
  if (G.evler <= 0) { koyDustu(); return; }
  const K = A.kayip;
  if (G.evler === 1 && !G.kurtarma && (G.kurtarmaSay || 0) < K.kurtarmaHak) kurtarmaBaslat();
  else if (G.evler === K.tehlikeEv) { bildir(`Tehlike! Köyde ${K.tehlikeEv} ev kaldı`, C.kirmizi, 4.5); ses.anons(`Dikkat! Köyde sadece ${K.tehlikeEv} ev kaldı!`); }
}
// ---- Son ev: topluluk kurtarma görevi (beğeni + yorum + hediye birlikte sayılır) ----
function kurtarmaBaslat() {
  const K = A.kayip; G.kurtarmaSay = (G.kurtarmaSay || 0) + 1;
  const hedef = Math.round((K.kurtarmaTaban + K.kurtarmaKisi * Math.max(0, V.aktif - 1)) / 10) * 10;
  G.kurtarma = { hedef, puan: 0, kalan: K.kurtarmaSure };
  ses.kukreme(); V.ciglikFlas = 0.8;
  V.buyukAn = { baslik: 'SON EV!', alt: `Köyü kurtarmak için ${hedef} beğeni · yorumlar da sayılır`, t: 0, renk: C.kirmizi };
  ses.anons(`Son ev! Köyü kurtarmak için ${hedef} beğeni! Yorumlar da sayılır!`, true);
}
function kurtarmaKatki(n) { if (G.kurtarma && n > 0) G.kurtarma.puan += n; }
function kurtarmaGuncelle(dt) {
  const k = G.kurtarma; if (!k) return;
  if (G.durum !== 'dalga') { G.kurtarma = null; return; }
  k.kalan -= dt;
  if (k.puan >= k.hedef) {
    G.kurtarma = null;
    G.evler = Math.min(A.evSayisi, G.evler + A.kayip.kurtarmaEv);
    for (let i = 0; i < 3; i++) citOnar(i, 0.5);
    for (const c of G.canavarlar) if (!c.boss) { c.z = Math.max(DOGMA_Z, c.z - 9); c.cit = false; c.giris = 0; }
    S3.yildizPatla(); ses.yildiz(); G.ates = Math.max(G.ates, 80);
    V.buyukAn = { baslik: 'KÖY KURTULDU', alt: `${A.kayip.kurtarmaEv} evin ışığı yeniden yandı`, t: 0, renk: C.yesil };
    ses.anons('Köy kurtuldu! Üç evin ışığı yeniden yandı!', true);
    for (const p of aktifOyuncular()) xpVer(p, A.xp.gorevBonus);
  } else if (k.kalan <= 0) { G.kurtarma = null; bildir('Kurtarma yetişmedi · son ev tehlikede!', C.kirmizi, 4.5); }
}
function koyDustu() { safakBaslat(true); }
function rekorYazi(r) { return !r ? '' : r.dustu ? `${r.dalga}. dalgaya kadar dayandı` : `şafağı ${r.evler} evle gördü`; }

function canavarGuncelle(dt) {
  const sonuk = G.ates < A.ates.sonuk ? A.ates.sonukHiz : 1;
  const t = now();
  for (const c of [...G.canavarlar]) {
    // boss özel durumları
    if (c.tur === 'alkarisi') c.gorunur = G.ates >= A.alAtesEsik;
    if (c.donmusT > 0) { c.donmusT -= dt; c.donmus = c.donmusT > 0; }
    if (c.donmus) continue;
    if (c.boss && G.boss && G.boss.sicra > 0) continue;
    c.t = (c.t || 0) + dt;
    const tip0 = A.bosslar[c.tur] || A.canavarlar[c.tur];
    // yarasa: çitin üstünden uçar, ocağa dalar
    if (c.tur === 'yarasa') {
      c.y = 3.4 + Math.sin(c.t * 3 + c.seed) * 0.7;
      c.yan = Math.sin(c.t * 2.2 + c.seed) * 2.2 * clamp(-c.z / 10, 0, 1);
      c.z += c.hiz * dt;
      if (c.z > -6) c.bx += (0 - c.bx) * Math.min(1, dt * 1.2);
      c.x = c.bx + c.yan;
      if (c.z >= 5.4) {
        G.canavarlar = G.canavarlar.filter(x => x !== c);
        G.ates = Math.max(0, G.ates - tip0.atesHasar); ses.vurus(1.4);
        if (now() - (V.yarasaUyari || 0) > 8000) { V.yarasaUyari = now(); bildir('Yarasalar ocağa dalıyor! Beğeniyle ateşi harlayın', C.kirmizi, 3.6); }
      }
      continue;
    }
    const hedefZ = CIT_Z - (c.boss ? 3.2 : 2.0);
    let hizK = sonuk;
    const H = A.hamle;
    if (c.tur === 'hortlak') {
      c.yan = Math.sin(c.t * 1.1 + c.seed) * 1.1;
      c.hT -= dt; if (c.hT <= 0 && c.z < hedefZ - 4) { c.atil = H.hortlak.atilSure; c.hT = rand(...H.hortlak.atilAralik); }
      if (c.atil > 0) { c.atil -= dt; hizK *= H.hortlak.atilHiz; if (c.atil <= 0) c.atil = 0; }
    } else if (c.tur === 'kedi') {
      c.yan = Math.sin(c.t * 2.6 + c.seed) * 1.7;
      c.y = c.z < hedefZ ? Math.abs(Math.sin(c.t * 6 + c.seed)) * 0.75 : 0;
    } else if (c.tur === 'gulyabani') {
      c.yan = Math.sin(c.t * 0.6 + c.seed) * 0.5;
      c.hT -= dt;
      if (c.firlat > 0) { c.firlat -= dt; hizK = 0; if (c.firlat <= 0) c.firlat = 0; }
      else if (c.hT <= 0 && c.z > -28 && c.z < hedefZ - 3 && !G.kirik[c.yol]) { c.firlat = 1.4; c.hT = rand(...H.gulyabani.aralik); setTimeout(() => S3.firlat(c.id, c.yol), 450); }
    }
    if (c.z < hedefZ) {
      c.cit = false;
      c.z = Math.min(hedefZ, c.z + c.hiz * hizK * dt);
      // yol ortasına doğru toplan, üstüne zikzak
      const yx = YOL_X[c.yol]; c.bx += (clamp(c.bx, yx - 1.3, yx + 1.3) - c.bx) * dt;
      c.x = c.bx + (c.yan || 0);
    } else {
      c.yan = (c.yan || 0) * 0.9; c.x = c.bx + c.yan; c.y = 0;
      c.cit = true;
      const tip = A.bosslar[c.tur] || A.canavarlar[c.tur];
      if (!G.kirik[c.yol]) {
        citHasar(c.yol, tip.hasar * dt);
        if (G.kazik) hasarVer(c, A.demirci.kazikHasar * dt / atesCarpan(), null, 'kazik');
      } else {
        // çit yıkık: küçük canavar köye girer (bir ev söner), boss aralıkla ev söndürür
        c.giris = (c.giris || 0) + dt;
        if (!c.boss && c.giris > 2) { G.canavarlar = G.canavarlar.filter(x => x !== c); evSondur(`${tip.ad} köye girdi`); }
        else if (c.boss && c.giris > A.evAlmaAralik * 1.6) { c.giris = 0; evSondur(`${tip.ad} köyde`); }
      }
    }
  }
}

// ================= DALGALAR =================
function sureCarpaniHesapla() {
  const mod = V.hizliMod || A.hizliGece;
  if (mod === 'hizli') return 0.4;
  if (mod === 'otomatik') { for (const s of A.sureCarpanlari) if (V.aktif <= s.max) return s.k; }
  return 1;
}
function dalgaBaslat(i) {
  G.durum = 'dalga'; G.durumT = 0; G.dalga = i; G.dalgaT = 0;
  const D = A.dalgalar[i]; const K = G.sureCarpan = sureCarpaniHesapla();
  const aktif = Math.max(1, V.aktif);
  const list = [];
  for (const [tur, taban, kisi] of D.canavar) { const n = Math.round(taban + kisi * Math.max(0, aktif - 1)); for (let k = 0; k < n; k++) list.push(tur); }
  list.length = Math.min(list.length, A.dalgaCanavarMax);
  // karıştır, yayılmış zamanlarla kuyruğa koy
  for (let k = list.length - 1; k > 0; k--) { const j = (Math.random() * (k + 1)) | 0; [list[k], list[j]] = [list[j], list[k]]; }
  const yayil = D.sure * K * 0.72;
  const tabanCan = list.reduce((a, tur) => a + A.canavarlar[tur].can, 0) || 1;
  G.hpCarpan = clamp((D.baski || 1) * dpsTahmin() * yayil / tabanCan, 0.5, 14);
  const yollar = D.ikiYol ? (Math.random() < 0.5 ? [0, 2] : [0, 1]) : [0, 1, 2];
  G.kuyruk = list.map((tur, k) => ({ tur, t: 4 + (k / Math.max(1, list.length)) * yayil + rand(0, 3), yol: yollar[(Math.random() * yollar.length) | 0] }));
  if (D.boss) G.kuyruk.push({ tur: D.boss, t: 14, yol: 1, boss: true });
  G.kuyruk.sort((a, b) => a.t - b.t);
  G.tipiT = D.tipi ? D.sure * K : 0;
  if (D.bolum) bolumGoster(D.bolum);
  else bildir(`${i + 1}. dalga geliyor`, C.krem, 3);
  if (D.son) { bildir('Son dalga! Şafağa az kaldı', C.altin, 4); ses.anons('Son dalga! Şafağa az kaldı, dayanın!'); }
  if (D.ikiYol) bildir(`Canavarlar ${yollar.map(y => A.yollar[y]).join(' ve ')} üstünden geliyor`, C.kirmizi, 4.5);
}
function bossGeldi(c) {
  const tip = A.bosslar[c.tur];
  G.boss = { id: c.id, tur: c.tur, gozT: A.tepegozGoz.aralik, kayaT: A.tepegozKaya.aralik, bilmeceT: 12, isinT: 10, ciglikT: 16, tepinT: 20, sicraT: 15, yarasaT: 25 };
  V.bossKart = { tur: c.tur, t: 0 };
  S3.bossGiris(c.id, 4.2); ses.kukreme();
  const ipucu = { alkarisi: 'Ateşi harlayın! Beğeniler Al Karısı\'nı görünür kılar.', tepegoz: 'Tek gözü açılınca vurun, hasar üç katı!', karakoncolos: 'Bilmecesini bilen onu dondurur!' }[c.tur];
  ses.anons(`${tip.ad} geliyor! ${ipucu}`, true);
}
function dalgaGuncelle(dt) {
  G.dalgaT += dt;
  const D = A.dalgalar[G.dalga];
  // saha boş kalmasın: sahnede 3'ten az canavar varsa sıradaki erken gelir
  if (G.kuyruk.length && !G.kuyruk[0].boss && G.canavarlar.filter(c => !c.boss).length < 3 && G.kuyruk[0].t > G.dalgaT + 1.5) G.kuyruk[0].t = G.dalgaT + 0.5;
  // kuyruktaki canavarları zamanı gelince doğur (sahnede üst sınır var)
  while (G.kuyruk.length && G.kuyruk[0].t <= G.dalgaT && (G.kuyruk[0].boss || G.canavarlar.length < A.canavarMax)) {
    const q = G.kuyruk.shift(); const c = canavarYap(q.tur, q.yol);
    if (q.boss) bossGeldi(c);
  }
  if (G.tipiT > 0) G.tipiT -= dt;
  bossGuncelle(dt);
  const K = G.sureCarpan || 1;
  // dalga bitti mi?
  if (!G.kuyruk.length && !G.canavarlar.length) { dalgaBitti(true); return; }
  if (G.dalgaT > D.sure * K + 90) {   // çok uzadı: kalanlar ormana çekilir
    G.canavarlar = []; G.kuyruk = []; G.boss = null;
    bildir('Canavarlar ormana çekildi', C.soluk); dalgaBitti(false);
  }
}
function dalgaBitti(temiz) {
  if (G.dalga >= DALGA_N - 1) { safakBaslat(); return; }
  G.durum = 'mola'; G.durumT = 0; G.molaSure = A.molaSure * Math.max(0.6, G.sureCarpan || 1);
  for (let i = 0; i < 3; i++) citOnar(i, A.citMolaOnarim);
  if (temiz) { ses.basari(); bildir(`${G.dalga + 1}. dalga savuşturuldu · çit onarılıyor`, C.yesil, 4); }
  // mola etkinliği: sırayla oylama ve bilmece
  G.molaSira++;
  if (G.dalga >= 1 && G.molaSira % 2 === 0) setTimeout(() => { if (G.durum === 'mola' && !G.oylama && !G.bilmece) oylamaBaslat(); }, 5000);
  else setTimeout(() => { if (G.durum === 'mola' && !G.oylama && !G.bilmece) bilmeceBaslat(false); }, 5000);
}
function bossGuncelle(dt) {
  const c = bossCanavar(); if (!c) { if (G.boss) G.boss = null; return; }
  const B = G.boss;
  if (c.tur === 'tepegoz') {
    B.gozT -= dt;
    if (!c.gozAcik && B.gozT <= 0) { c.gozAcik = true; B.gozT = A.tepegozGoz.acik; bildir('Tepegöz\'ün gözü açıldı! Şimdi vurun ×3', C.ates, 3.5); ses.anons('Gözü açıldı! Şimdi vurun!'); }
    else if (c.gozAcik && B.gozT <= 0) { c.gozAcik = false; B.gozT = A.tepegozGoz.aralik; }
    B.kayaT -= dt;
    if (B.kayaT <= 0) { B.kayaT = A.tepegozKaya.aralik; const i = (Math.random() * 3) | 0; S3.kayaAt(i); B.kayaHedef = i; }
  }
  if (c.donmus) return;
  const H = A.hamle;
  if (c.tur === 'alkarisi') {
    B.isinT -= dt;
    if (B.isinT <= 0) {
      B.isinT = H.alkarisi.isinlan;
      const yeni = (c.yol + 1 + (Math.random() < 0.5 ? 1 : 0)) % 3; c.yol = yeni; c.bx = c.x = YOL_X[yeni]; c.cit = false; c.giris = 0;
      if (c.z > CIT_Z - 6) c.z = CIT_Z - 6;
      bildir(`Al Karısı ışınlandı: ${A.yollar[yeni]}`, C.kirmizi, 3); ses.donma();
    }
    B.ciglikT -= dt;
    if (B.ciglikT <= 0) {
      B.ciglikT = H.alkarisi.ciglik; V.sersem = H.alkarisi.sersem; V.ciglikFlas = 1; ses.kukreme();
      bildir(`Al Karısı çığlık attı! Bekçiler ${H.alkarisi.sersem} sn sersem`, C.kirmizi, 3.4);
    }
  }
  if (c.tur === 'tepegoz') {
    B.tepinT -= dt;
    if (B.tepinT <= 0) { B.tepinT = H.tepegoz.tepin; for (let i = 0; i < 3; i++) citHasar(i, H.tepegoz.tepinHasar); S3.tepin(); ses.kaya(); bildir('Tepegöz yeri sarstı! Bütün çit hasar aldı', C.kirmizi, 3.4); }
  }
  if (c.tur === 'karakoncolos') {
    if (!G.bilmece) { B.bilmeceT -= dt; if (B.bilmeceT <= 0) { B.bilmeceT = A.karaBilmece.aralik; bilmeceBaslat(true); } }
    const hz = CIT_Z - 3.2;
    if (B.sicra > 0) {   // sıçrama: havada yay çizer
      B.sicra -= dt; const k = 1 - B.sicra / 0.9;
      c.y = Math.sin(k * Math.PI) * 4; c.z = Math.min(hz, c.z + H.karakoncolos.sicraMesafe / 0.9 * dt);
      if (B.sicra <= 0) { B.sicra = 0; c.y = 0; S3.tepin(); ses.kaya(); }
    } else {
      B.sicraT -= dt;
      if (B.sicraT <= 0 && c.z < hz - H.karakoncolos.sicraMesafe) { B.sicraT = H.karakoncolos.sicra; B.sicra = 0.9; bildir('Karakoncolos sıçradı!', C.kirmizi, 2.6); ses.kukreme(); }
    }
    B.yarasaT -= dt;
    if (B.yarasaT <= 0) {
      B.yarasaT = H.karakoncolos.yarasa;
      for (let i = 0; i < H.karakoncolos.yarasaAdet; i++) { const y = canavarYap('yarasa', c.yol); y.z = c.z - rand(0, 2); y.bx = c.x + rand(-2, 2); }
      bildir('Karakoncolos yarasaları saldı! Ocağı koruyun', C.kirmizi, 3.4);
    }
  }
}
S3.onFirlat = (i) => { if (G.durum !== 'dalga') return; citHasar(i, A.hamle.gulyabani.hasar); ses.vurus(2); };
S3.onKaya = (i) => { if (G.durum !== 'dalga') return; citHasar(i, A.tepegozKaya.hasar); ses.kaya(); bildir(`Tepegöz kaya fırlattı: ${A.yollar[i]}`, C.kirmizi, 3); };

function safakBaslat(dustu = false) {
  G.durum = 'safak'; G.durumT = 0; G.kuyruk = []; G.boss = null; G.birimler = []; G.bilmece = null; G.oylama = null; G.gorev = null; G.kurtarma = null; G.kahraman = null;
  if (dustu) G.ates = 0; else G.canavarlar = [];   // köy düştüyse canavarlar köyü sarmış halde kalır
  const yildiz = dustu ? 0 : G.evler >= 10 ? 3 : G.evler >= 6 ? 2 : 1;
  // köyün rekoru: şafağı gören her gece, düşen geceden üstündür
  const puan = dustu ? G.dalga + 1 : 100 + G.evler, eskiPuan = G.rekor ? G.rekor.puan : -1;
  const yeniRekor = puan > eskiPuan;
  if (yeniRekor) G.rekor = { puan, dustu, dalga: G.dalga + 1, evler: G.evler, gun: today() };
  G.sonuc = { evler: G.evler, yildiz, dustu, dalga: G.dalga + 1, yeniRekor };
  // ödüller
  const katilanlar = Object.values(G.oyuncular).filter(katilmis);
  for (const p of katilanlar) { if (!dustu) { xpVer(p, A.xp.safak); if ((p.sxp || 0) >= 60) unvanVer(p, 'bekci'); } }
  koltuklariHesapla();
  if (G.koltuk.muhtar) unvanVer(G.oyuncular[G.koltuk.muhtar], 'muhtar');
  const list = katilanlar.sort((a, b) => (b.sxp || 0) - (a.sxp || 0));
  V.defter = { list: list.slice(0, 6).map(p => ({ p, satir: defterSatir(p) })), t: 0 };
  if (dustu) {
    ses.basarisiz(); ses.kukreme(); V.ciglikFlas = 1; S3.davul();
    ses.anons(`Köy düştü! Canavarlar ${G.dalga + 1}. dalgada köyü sardı. Rövanş gecesi birazdan başlıyor!`, true);
  } else {
    ses.basari();
    ses.anons(`Şafak söktü! Köyün ${A.evSayisi} evinden ${G.evler} tanesi kurtuldu.${yeniRekor ? ' Yeni rekor!' : ''}${G.koltuk.muhtar ? ' Gecenin muhtarı ' + G.oyuncular[G.koltuk.muhtar].ad + '.' : ''}`, true);
  }
  geceOzetiGonder();
}
function defterSatir(p) {
  const d = defter(p), par = [];
  if (d.boss.length) par.push(`${d.boss.join(', ')} yıktı`);
  if (d.oldurme) par.push(`${d.oldurme} canavar devirdi`);
  if (d.bilmece) par.push(`${d.bilmece} bilmece bildi`);
  if (d.jeton) par.push(`köye ${d.jeton} jetonluk yardım getirdi`);
  if (!par.length) par.push(G.sonuc && G.sonuc.dustu ? 'son ana kadar çitte kaldı' : 'sabaha kadar nöbet tuttu');
  return par.join(', ');
}
function geceOzetiGonder() {
  const st = G.stat; if (!st || !ws || ws.readyState !== 1) return;
  const dalgalar = Object.fromEntries(Object.entries(st.dalga).map(([k, a]) => [k, { dk: +(a.sure / 60).toFixed(1), kisi: Object.keys(a.kisi).length, yorum: a.yorum, begeni: a.begeni, jeton: a.jeton }]));
  ws.send(JSON.stringify({ type: 'geceOzet', data: {
    gece: G.gece, gun: G.gun, basla: new Date(st.bas).toISOString(), dk: +((Date.now() - st.bas) / 60000).toFixed(1),
    kisi: Object.keys(st.kisi).length, aktifMax: st.aktifMax, yorum: st.yorum, begeni: st.begeni, jeton: st.jeton, olduruldu: st.olduruldu,
    evler: G.evler, hediyeAd: st.hediyeAd || {}, muhtar: G.koltuk.muhtar ? G.oyuncular[G.koltuk.muhtar]?.ad : null, sureCarpan: G.sureCarpan, dalgalar } }));
}

// ================= SAVUNMA =================
function atisYap(p, hedef, miktar, tur) {
  const bas = p ? (S3.slotPos(p.id) || S3.rastgeleSlotPos()) : S3.npcPos();
  if (p) S3.atisAnimasyon(p.id);
  const muh = p && p.id === G.koltuk.muhtar && tur !== 'ok';
  const ri = p ? rutbeIdx(p.xp) : 0;
  const mt = muh ? 'muhtar' : tur === 'ok' ? 'ok' : p ? A.rutbeSilah[ri] : 'bekci';
  if (p && tur !== 'ok') miktar *= A.rutbeHasar[ri] || 1;
  const sure = S3.atis(bas, hedef.id, mt, tur === 'yorum' ? 1.4 : 1);
  const ust = S3.canavarUst(hedef.id);
  const h = hasarVer(hedef, miktar, p, tur);
  const sayiTur = tur === 'yorum' ? 'yorum' : tur === 'ok' || muh ? 'ok' : 'bekci';
  if (ust && h > 0 && (sayiTur !== 'bekci' || Math.random() < 0.35)) sayiEkle(ust, h, sayiTur === 'bekci' ? null : p, sayiTur, sure);
}
// Uçan hasar sayısı: "-13 ayse_3" (yorum ve hediye vuruşlarında isimli)
function sayiEkle(w, h, p, tur, gecikme = 0) {
  V.sayilar = V.sayilar || [];
  V.sayilar.push({ x: w.x + rand(-0.5, 0.5), y: w.y, z: w.z, metin: '-' + Math.max(1, Math.round(h)), ad: p ? kisalt(p.ad, 12) : '', tur, t: -gecikme });
  if (V.sayilar.length > 36) V.sayilar.shift();
}
function savunmaGuncelle(dt) {
  if (G.durum !== 'dalga' || !G.canavarlar.length) return;
  // köyün bekçileri (kuleler)
  V.npcT -= dt;
  if (V.npcT <= 0) { V.npcT = A.npcAtes.aralik; const h = onCanavar(); if (h) for (let i = 0; i < 2; i++) { S3.atis(S3.npcPos(i), h.id, 'tas'); hasarVer(h, A.npcAtes.hasar, null, 'npc'); } }
  // katılan herkes kendiliğinden atar (görsel atış sayısı sınırlı, hasar korunur)
  if (V.sersem > 0) { V.sersem -= dt; return; }
  const GI = A.giris;
  for (const p of Object.values(G.oyuncular)) {
    if (!p.girisT || !katilmis(p) || now() - p.girisT > GI.caylakSure * 1000) continue;
    p.caylakAcc = (p.caylakAcc || 0) + dt * GI.caylakAtis;
    if (p.caylakAcc < 1) continue; p.caylakAcc -= 1;
    let h = null; for (const c of G.canavarlar) if (c.hp > 0 && !c.boss && (!h || c.hp < h.hp)) h = c;
    if (h) atisYap(p, h, A.bekciAtes.hasar * GI.caylakHasar, 'tas');
  }
  const ak = aktifOyuncular();
  if (!ak.length) return;
  const hiz = ak.length / A.bekciAtes.aralik * (G.haberciT > 0 ? 2 : 1);           // atış/sn
  const gorsel = Math.min(hiz, 9), carpan = hiz / gorsel;
  V.atisAcc += gorsel * dt;
  while (V.atisAcc >= 1) {
    V.atisAcc -= 1;
    const p = ak[V.atisSira++ % ak.length]; const h = onCanavar(); if (!h) break;
    atisYap(p, h, A.bekciAtes.hasar * carpan, 'tas');
  }
}
// İki dalgada bir otomatik "Muhtarın çağrısı": hedef, son 1 dakikadaki beğeni hızına göre ayarlanır
function otomatikGuncelle(dt) {
  const O = A.otomatik;
  V.begeniKayit = (V.begeniKayit || []).filter(x => now() - x.t < 60000);
  if (G.durum === 'dalga' && !G.gorev && !G.kurtarma && (G.dalga + 1) % O.cagriHerDalga === 0 && G.dalgaT > O.cagriGecikme && G.cagriDalga !== G.dalga) {
    G.cagriDalga = G.dalga;
    const dk = V.begeniKayit.reduce((a, x) => a + x.n, 0);
    const hedef = Math.max(100, Math.round(dk * 1.15 / 10) * 10);
    G.gorev = { tur: 'begeni', hedef, puan: 0, kalan: O.cagriSure, ad: `${hedef} beğeni` };
    ses.anons(`Muhtarın çağrısı! Bir dakikada ${hedef} beğeni! Ocak harlanır, çit onarılır!`);
  }
  // molada hazine sandığı
  if (G.sandik) { G.sandik.kalan -= dt; if (G.sandik.kalan <= 0) { if (!G.sandik.kazanan) bildir('Sandığı kimse kapamadı', C.soluk); G.sandik = null; } }
  else if (G.durum === 'mola' && !G.bilmece && !G.oylama && G.durumT > O.sandikMola && G.sandikMola !== G.dalga && G.durumT < (G.molaSure || A.molaSure) - 6) {
    G.sandikMola = G.dalga;
    const k = O.sandikKelimeler[(Math.random() * O.sandikKelimeler.length) | 0];
    G.sandik = { kelime: k, ascii: sade(k), kalan: O.sandikSure, kazanan: null };
    ses.anons(`Hazine sandığı! İlk ${k} yazan kapar!`);
  }
}
function sandikKazan(p) {
  G.sandik.kazanan = p.id; G.sandik.kalan = Math.min(G.sandik.kalan, 3.5);
  xpVer(p, A.otomatik.sandikXp); for (let i = 0; i < 3; i++) citOnar(i, 0.15); G.ates = Math.max(G.ates, 75);
  V.buyukAn = { baslik: 'SANDIK KAPILDI', alt: `${kisalt(p.ad, 16)} hazineyi buldu · +${A.otomatik.sandikXp} puan, çit onarıldı`, t: 0, renk: C.altin };
  ses.basari(); odakla(p, 'Sandık', 6, `${p.ad} sandığı kaptı!`);
}
function begeniOkGuncelle(dt) {
  if (G.durum !== 'dalga' || !V.begeniOk) return;
  const B = A.begeniOk; V.begeniOkT = (V.begeniOkT || 0) - dt;
  if (V.begeniOkT > 0 || V.begeniOk < B.her) return;
  const n = Math.floor(V.begeniOk / B.her); V.begeniOk -= n * B.her;
  const gorsel = Math.min(n, Math.ceil(B.maxSn / 4)), carp = n / gorsel;   // çok beğenide görsel ok sınırlı, hasar korunur
  V.begeniOkT = 0.25;
  for (let i = 0; i < gorsel; i++) {
    const h = onCanavar(); if (!h) break;
    const sure = S3.atis(S3.ocakPos(), h.id, 'begeni'), ust = S3.canavarUst(h.id);
    const hh = hasarVer(h, B.hasar * carp, null, 'begeni');
    if (ust && hh > 0 && Math.random() < 0.25) sayiEkle(ust, hh, null, 'bekci', sure);
  }
}
function birimGuncelle(dt) {
  for (const b of [...G.birimler]) {
    b.kalan -= dt;
    if (b.kalan <= 0 || G.durum === 'safak') { G.birimler = G.birimler.filter(x => x !== b); continue; }
    let h = G.canavarlar.find(c => c.id === b.hedefId && c.hp > 0);
    if (!h) { h = b.tur === 'pehlivan' ? (bossCanavar() && Math.random() < 0.3 ? bossCanavar() : onCanavar()) : onCanavar(); b.hedefId = h ? h.id : null; }
    const hiz = b.tur === 'kopek' ? 7.5 : 4.2;
    if (!h) { const ex = YOL_X[b.yol ?? 1], ez = CIT_Z - 2; b.x += clamp(ex - b.x, -hiz * dt, hiz * dt); b.z += clamp(ez - b.z, -hiz * dt, hiz * dt); b.vur = false; continue; }
    const dx = h.x - b.x, dz = (h.z + (h.boss ? 1.6 : 0.9)) - b.z, d = Math.hypot(dx, dz);
    const yakin = h.boss ? 2.4 : 1.25;
    if (d > yakin) { b.x += dx / d * hiz * dt; b.z += dz / d * hiz * dt; b.vur = false; }
    else {
      b.vur = true; b.vurT = (b.vurT || 0) - dt;
      if (b.vurT <= 0) {
        const P = b.tur === 'kopek' ? A.kopek : A.pehlivan; b.vurT = P.aralik;
        const sahip = G.oyuncular[b.sahip];
        if (b.tur === 'kopek' && Math.random() < 0.25) ses.havlama();
        if (b.tur === 'pehlivan' && !h.boss && h.hp <= P.hasar * 1.6) { h.z -= 3; h.cit = false; S3.tozXZ(h.x, h.z, 10); }
        { const ust = S3.canavarUst(h.id); const hh = hasarVer(h, P.hasar, sahip, b.tur); if (ust && hh > 0) sayiEkle(ust, hh, sahip, 'ok'); } ses.vurus(b.tur === 'pehlivan' ? 1.6 : 0.6);
      }
    }
  }
}

// ================= HEDİYELER =================
function hediyeSeviye(d, ad) {
  const s0 = sade(ad || '');
  if (s0) { const h = A.hediyeler.find(h => h.adlar && h.adlar.some(x => sade(x) === s0)); if (h) return h; }
  let s = A.hediyeler[0]; for (const h of A.hediyeler) if (d >= h.min) s = h; return s;
}
// Ekranda gösterilecek hediye: odanın gerçek listesinden (ad eşleşirse) resim ve jeton; yoksa ayarlardaki ad
function hediyeGoster(h) {
  const L = V.hediyeListesi || [];
  for (const ad of h.adlar || []) {
    const g = L.find(x => sade(x.name) === sade(ad)); if (g) return { ad: h.hediye, img: g.img, coin: g.coin };
    const gr = V.gorulenHediye && V.gorulenHediye[sade(ad)]; if (gr) return { ad: h.hediye, img: gr.img, coin: gr.coin };
  }
  return { ad: h.hediye, img: '', coin: h.min };
}
function hediyeUygula(p, h, adet, giftName) {
  const dalgada = G.durum === 'dalga';
  const ad = kisalt(p.ad, 14);
  switch (h.id) {
    case 'ok': {
      const n = clamp(adet, 1, A.hediyeKatMax);
      for (let i = 0; i < n; i++) setTimeout(() => { const t = hedefSec(true); if (t) atisYap(p, t, A.okHasar, 'ok'); }, i * 140);
      if (dalgada) ses.ok();
      break;
    }
    case 'tuz': {
      // en kalabalık yolun önüne tuz: canavarlar geri savrulur
      const say = [0, 0, 0]; G.canavarlar.forEach(c => say[c.yol]++);
      const yol = say.indexOf(Math.max(...say));
      S3.tuzSerp(YOL_X[yol], CIT_Z - 4); ses.tuz();
      for (const c of G.canavarlar) if (c.yol === yol && !c.boss) { c.z = Math.max(DOGMA_Z, c.z - A.tuzItme * Math.min(3, adet)); c.cit = false; hasarVer(c, A.tuzHasar, p, 'tuz'); }
      const b = bossCanavar(); if (b && b.yol === yol) hasarVer(b, A.tuzHasar * 4 * adet, p, 'tuz');
      break;
    }
    case 'nazar': {
      const i = enZayifCit(); citOnar(i, A.nazarOnarim * Math.min(5, adet)); S3.nazarParlat(i); ses.basari();
      bildir(`${ad} nazar kalkanı astı · ${A.yollar[i]} onarıldı`, C.mavi, 3.2);
      break;
    }
    case 'kopek': case 'pehlivan': {
      const P = h.id === 'kopek' ? A.kopek : A.pehlivan;
      const var_ = G.birimler.find(b => b.sahip === p.id && b.tur === h.id);
      if (var_) var_.kalan += P.sure * adet;
      else { const sp = S3.slotPos(p.id); G.birimler.push({ id: 'b' + (G.sonId++), tur: h.id, sahip: p.id, ad: p.ad, x: sp ? sp.x : YOL_X[1], z: CIT_Z + 1.2, yol: 1, kalan: P.sure * adet, seed: (Math.random() * 1e5) | 0 }); }
      if (h.id === 'kopek') ses.havlama();
      break;
    }
    case 'demirci': {
      for (let i = 0; i < 3; i++) { const art = A.citCan * A.demirci.citArti; G.citMax[i] += art; G.cit[i] = Math.min(G.citMax[i], G.cit[i] + art); if (G.kirik[i]) { G.kirik[i] = false; } }
      G.kazik = true; ses.kaya();
      bildir(`${ad}: demirci çite kazık çaktı · çit güçlendi`, C.mavi, 3.5);
      break;
    }
    case 'yildiz': yildizPatlat(p); break;
    case 'koy': {
      S3.koyHucum(); S3.yildizPatla(); ses.yildiz();
      for (const c of [...G.canavarlar]) { if (c.boss) hasarVer(c, c.max * A.koyBoss / atesCarpan(), p, 'koy'); else hasarVer(c, 1e6, p, 'koy'); }
      for (let i = 0; i < 3; i++) citOnar(i, 1);
      V.buyukAn = { baslik: 'KÖY AYAĞA KALKTI', alt: `${kisalt(p.ad, 18)} bütün köyü uyandırdı`, t: 0, renk: C.ates };
      break;
    }
  }
}
function okYagmuru(p, n) {
  seritEkle({ tur: 'kombo', p, n });
  ses.anons(`${p.ad}, ok yağmuru!`);
  for (let i = 0; i < A.kombo.ok; i++) setTimeout(() => {
    const L = G.canavarlar.filter(c => c.hp > 0); if (!L.length || G.durum !== 'dalga') return;
    const c = L[(Math.random() * L.length) | 0], ust = S3.canavarUst(c.id), sure = S3.atisGok(c.id);
    const h = hasarVer(c, A.kombo.hasar, p, 'ok'); if (ust && h > 0 && i % 3 === 0) sayiEkle(ust, h, p, 'ok', sure);
  }, i * 70);
  ses.ok();
}
function yildizPatlat(p) {
  S3.yildizPatla(); ses.yildiz();
  for (const c of [...G.canavarlar]) { if (c.boss) hasarVer(c, c.max * A.yildizBoss / atesCarpan(), p, 'yildiz'); else hasarVer(c, 1e6, p, 'yildiz'); }
  V.buyukAn = { baslik: 'ŞAFAK YILDIZI', alt: p ? `${kisalt(p.ad, 18)} karanlığı yırttı` : 'Beğeniler karanlığı yırttı', t: 0, renk: C.altin };
}

// ================= BANTLAR (hoş geldin, hediye, KATIL çağrısı) =================
function seritEkle(o) {
  V.serit = V.serit || [];
  if (o.tur === 'hediye' || o.tur === 'kombo' || o.tur === 'ilkav') { V.serit.unshift(o); if (V.serit.length > 6) V.serit.length = 6; return; }
  if (V.serit.length > 6) return;
  if (o.tur === 'davet') {
    const bekleyen = V.serit.filter(x => x.tur === 'davet');
    if (bekleyen.length >= 2) { bekleyen[bekleyen.length - 1].ek = (bekleyen[bekleyen.length - 1].ek || 0) + 1; return; }
  }
  if (o.tur === 'cta' && V.serit.some(x => x.tur === 'cta')) return;
  V.serit.push(o);
}
function ctaGuncelle(dt) {
  if (G.durum !== 'dalga' && G.durum !== 'mola') { V.ctaT = A.davet.ctaIlk; return; }
  V.ctaT = (V.ctaT ?? A.davet.ctaIlk) - dt; if (V.ctaT > 0) return;
  V.ctaT = A.davet.ctaAralik;
  const kat = Object.values(G.oyuncular).filter(katilmis).length;
  if ((V.izleyici || 0) - kat >= 3 || (V.davet && V.davet.size) || kat < 3) seritEkle({ tur: 'cta' });
}

// ================= BEĞENİ KADEMELERİ =================
function begeniKademe() {
  const L = A.begeniHedefleri, i = G.begeniKademe;
  if (i < L.length) return { ...L[i], adet: L[i].adet };
  return { ad: 'Şafak yıldızı', etki: 'yildiz', adet: L[L.length - 1].adet + (i - L.length + 1) * A.begeniSonraki };
}
function begeniKontrol() {
  for (let k = 0; k < 3; k++) {
    const h = begeniKademe(); if (G.begeniToplam < h.adet) return;
    G.begeniKademe++;
    if (h.etki === 'fener') { G.fener = true; S3.fenerYak(true); bildir('Fener alayı! Çit boyunca fenerler yandı · vuruşlar +%10', C.altin, 4.5); ses.anons('Fener alayı! Köyün fenerleri yandı!'); }
    else if (h.etki === 'davul') { ses.davulZurna(22); S3.davul(); for (const c of G.canavarlar) { c.donmusT = 8; c.donmus = true; } V.buyukAn = { baslik: 'DAVUL ZURNA', alt: 'Canavarlar korkudan dondu', t: 0, renk: C.ates }; ses.anons('Davul zurna çalıyor! Canavarlar korkudan dondu!'); }
    else if (h.etki === 'uyandi') { G.uyandi = true; S3.uyandi = true; const once = G.evler; G.evler = Math.min(A.evSayisi, G.evler + 2); V.buyukAn = { baslik: 'KÖY UYANDI', alt: G.evler > once ? `${G.evler - once} evin ışığı yeniden yandı` : 'Bütün pencereler aydınlandı', t: 0, renk: C.altin }; for (let i = 0; i < 3; i++) citOnar(i, 0.3); }
    else if (h.etki === 'yildiz') { if (G.durum === 'dalga') yildizPatlat(null); else bildir('Beğenilerle Şafak yıldızı doğdu', C.altin); }
  }
}

// ================= BİLMECE, OYLAMA, GÖREV, KAHRAMAN =================
function bilmeceBaslat(karakoncolos) {
  const L = A.bilmeceler; let adaylar = L.map((_, i) => i).filter(i => !G.sorulan.includes(i));
  if (!adaylar.length) { G.sorulan = []; adaylar = L.map((_, i) => i); }
  const i = adaylar[(Math.random() * adaylar.length) | 0]; G.sorulan.push(i);
  G.bilmece = { i, kalan: karakoncolos ? A.karaBilmece.sure : A.bilmeceSure, kazanan: null, bilenler: [], kara: !!karakoncolos };
  ses.anons(`${karakoncolos ? 'Karakoncolos soruyor' : 'Ninenin bilmecesi'}: ${L[i].s}`, true);
}
function bilmeceCevap(u, t) {
  const q = A.bilmeceler[G.bilmece.i]; const s = ' ' + sade(t) + ' ';
  if (!q.c.some(c => s.includes(' ' + c + ' '))) return false;
  if (G.bilmece.bilenler.includes(u.id)) return true;
  let p = G.oyuncular[u.id]; if (!katilmis(p)) p = katil(u);
  p.son = now(); G.bilmece.bilenler.push(u.id);
  if (!G.bilmece.kazanan) {
    G.bilmece.kazanan = p.id; G.bilmece.kalan = Math.min(G.bilmece.kalan, 4);
    xpVer(p, A.xp.bilmece); const d = defter(p); d.bilmece++;
    const kk = kalici(p); kk.bilmece = (kk.bilmece || 0) + 1; if (kk.bilmece >= A.bilgeSay) unvanVer(p, 'bilge');
    ses.basari(); odakla(p, 'Bilmeceyi bildi', 6, `${p.ad} bildi! Cevap: ${q.g}.`);
    if (G.bilmece.kara) {
      const b = bossCanavar();
      if (b) { b.donmusT = A.karaBilmece.donma; b.donmus = true; hasarVer(b, b.max * A.karaBilmece.hasarOran / atesCarpan(), p, 'bilmece'); ses.donma(); }
      V.buyukAn = { baslik: 'KARAKONCOLOS DONDU', alt: `${kisalt(p.ad, 16)} bilmeceyi bildi: ${q.g}`, t: 0, renk: C.buz };
    } else bildir(`${kisalt(p.ad, 16)} bildi: ${q.g} · +${A.xp.bilmece}`, C.altin, 4);
  } else xpVer(p, A.xp.bilmeceDiger);
  return true;
}
function bilmeceGuncelle(dt) {
  if (!G.bilmece) return;
  G.bilmece.kalan -= dt;
  if (G.bilmece.kalan <= 0) {
    const q = A.bilmeceler[G.bilmece.i];
    if (!G.bilmece.kazanan) {
      bildir(`Kimse bilemedi · cevap: ${q.g}`, C.soluk, 4); ses.anons(`Kimse bilemedi. Cevap: ${q.g}.`);
      if (G.bilmece.kara) { const b = bossCanavar(); if (b) { G.boss && (G.boss.bilmeceT = A.karaBilmece.aralik * 0.6); for (let i = 0; i < 3; i++) canavarYap('kedi', (Math.random() * 3) | 0); bildir('Karakoncolos öfkelendi: kara kediler geliyor', C.kirmizi); } }
    }
    G.bilmece = null;
  }
}
function oylamaBaslat() {
  G.oylama = { oy: [0, 0, 0], kim: {}, kalan: A.oylamaSure };
  ses.anons('Hangi yolu tutalım? Bir, iki ya da üç yazın.');
}
function oyVer(u, t) {
  const s = sade(t); let i = -1;
  if (/^[123]\b/.test(s)) i = +s[0] - 1;
  else A.yollar.forEach((y, k) => { if (s.includes(sade(y).split(' ')[0])) i = k; });
  if (i < 0 || G.oylama.kim[u.id] !== undefined) return;
  G.oylama.kim[u.id] = i; G.oylama.oy[i]++;
  const p = G.oyuncular[u.id]; if (katilmis(p)) p.son = now();
}
function oylamaGuncelle(dt) {
  if (!G.oylama) return;
  G.oylama.kalan -= dt; if (G.oylama.kalan > 0) return;
  const oy = G.oylama.oy, top = oy[0] + oy[1] + oy[2];
  G.oylama = null;
  if (!top) { bildir('Oy çıkmadı · en zayıf yol güçlendirildi', C.soluk); const i = enZayifCit(); citOnar(i, A.oylamaOnarim); return; }
  const i = oy.indexOf(Math.max(...oy));
  const art = A.citCan * A.oylamaArti; G.citMax[i] += art; citOnar(i, A.oylamaOnarim); S3.nazarParlat(i);
  bildir(`Köy kararını verdi: ${A.yollar[i]} güçlendirildi (${oy[i]} oy)`, C.yesil, 4.5); ses.basari();
  ses.anons(`${A.yollar[i]} güçlendirildi!`);
}
function gorevGuncelle(dt) {
  const g = G.gorev; if (!g) return;
  g.kalan -= dt;
  if (g.puan >= g.hedef) {
    G.gorev = null; ses.basari();
    for (let i = 0; i < 3; i++) citOnar(i, 0.3); G.ates = 100;
    V.buyukAn = { baslik: 'ÇAĞRI YERİNE GELDİ', alt: 'Ocak harlandı, çit onarıldı', t: 0, renk: C.yesil };
    for (const p of aktifOyuncular()) xpVer(p, A.xp.gorevBonus);
  } else if (g.kalan <= 0) { G.gorev = null; ses.basarisiz(); bildir('Muhtarın çağrısı yetişmedi', C.soluk, 3.5); }
}
function kahramanGuncelle(dt) {
  const kh = G.kahraman;
  if (kh) { kh.kalan -= dt; if (kh.kalan <= 0) { const p = G.oyuncular[kh.id]; bildir(`${p ? kisalt(p.ad, 14) : 'Kahraman'} yetişemedi`, C.soluk); G.kahraman = null; G.kahramanT = rand(...A.kahramanAralik); } return; }
  if (G.durum !== 'dalga' || G.bilmece || G.oylama || V.bolum) return;
  G.kahramanT -= dt; if (G.kahramanT > 0) return;
  const ad = Object.values(G.oyuncular).filter(p => katilmis(p) && p.son > now() - 60000);
  if (!ad.length) { G.kahramanT = 30; return; }
  const p = ad[(Math.random() * ad.length) | 0], gk = A.kahramanGorevleri[(Math.random() * A.kahramanGorevleri.length) | 0];
  G.kahraman = { id: p.id, kelime: gk.kelime, ascii: gk.ascii, metin: gk.metin, kalan: A.kahramanSure };
  odakla(p, 'Yiğitlik anı', 8, `${p.ad}! ${gk.metin}! ${gk.kelime} yaz!`);
}
function kahramanBasari() {
  const kh = G.kahraman, p = G.oyuncular[kh.id]; G.kahraman = null; G.kahramanT = rand(...A.kahramanAralik);
  if (!p) return;
  xpVer(p, A.xp.kahraman);
  // ödül: o yoldaki canavarlara büyük hasar
  for (const c of [...G.canavarlar]) hasarVer(c, c.boss ? c.max * 0.05 : 60, p, 'kahraman');
  S3.yildizPatla();
  V.buyukAn = { baslik: `YİĞİT: ${kisalt(p.ad, 16).toLocaleUpperCase('tr-TR')}`, alt: `${kh.metin} · +${A.xp.kahraman}`, t: 0, renk: C.yesil };
  odakla(p, 'Yiğit', 8, `${p.ad} başardı!`);
}

// ================= BÖLÜM KARTI =================
function bolumGoster(ad) {
  const b = A.bolumler[ad]; if (!b) return;
  V.bolum = { ...b, t: 0 };
  ses.anons(`${b.baslik}. ${b.metin}`, true);
}

// ================= ANA GÜNCELLEME =================
function guncelle(dt) {
  G.durumT += dt;
  if (G.haberciT > 0) G.haberciT = Math.max(0, G.haberciT - dt);
  // ateş
  const sonme = G.tipiT > 0 ? A.ates.tipiSonme : A.ates.sonme;
  G.ates = clamp(G.ates - sonme * dt * (G.durum === 'dalga' ? 1 : 0.4), 0, 100);
  if (G.stat) { const k = G.durum === 'dalga' ? 'd' + (G.dalga + 1) : G.durum; const a = G.stat.dalga[k] = G.stat.dalga[k] || { sure: 0, kisi: {}, yorum: 0, begeni: 0, jeton: 0 }; a.sure += dt; }
  if (G.durum === 'toplanma') {
    if (Object.values(G.oyuncular).some(katilmis)) { G.geriSayim -= dt; if (G.geriSayim <= 0) dalgaBaslat(0); }
    else if (G.durumT >= A.otomatik.lobiMax) { bildir('Köyün bekçileri nöbete başladı · KATIL yaz, yanlarına çık', C.ates, 4); dalgaBaslat(0); }
  } else if (G.durum === 'dalga') {
    dalgaGuncelle(dt); canavarGuncelle(dt); savunmaGuncelle(dt); begeniOkGuncelle(dt); birimGuncelle(dt);
  } else if (G.durum === 'mola') {
    birimGuncelle(dt);
    if (G.durumT >= (G.molaSure || A.molaSure) && !G.bilmece && !G.oylama) dalgaBaslat(G.dalga + 1);
  } else if (G.durum === 'safak') {
    if (G.durumT >= A.safakSure) { G = yeniGece(G); bildir(`${G.gece}. gece için köy hazırlanıyor`, C.soluk); }
  }
  bilmeceGuncelle(dt); oylamaGuncelle(dt); gorevGuncelle(dt); kahramanGuncelle(dt); ctaGuncelle(dt); kurtarmaGuncelle(dt); otomatikGuncelle(dt);
  // aktif sayısı
  V.aktif = Math.max(1, aktifOyuncular().length);
  // yakın çekim kuyruğu
  if (V.odak) { V.odak.t += dt; if (V.odak.t > A.odak.sure) { V.odak = null; V.odakBekle = A.odak.bekleme; } }
  else if ((V.odakBekle = (V.odakBekle || 0) - dt) <= 0 && V.odakKuyruk && V.odakKuyruk.length && !V.bossKart) {
    const o = V.odakKuyruk.shift();
    if (now() - o.t < 12000 && S3.odakla(o.p.id, A.odak.sure)) V.odak = { ...o, t: 0 };
  }
  if (V.davet) for (const [id, d] of V.davet) if (now() - d.t > A.hosgeldin.bekleSure * 1000 || katilmis(G.oyuncular[id])) V.davet.delete(id);
}
function gerilimVar() {
  if (G.durum !== 'dalga') return false;
  if (G.kurtarma || G.evler <= A.kayip.tehlikeEv) return true;
  if (G.cit.some((c, i) => c / G.citMax[i] < 0.25)) return true;
  const b = bossCanavar(); if (b && b.cit) return true;
  if (G.gorev && G.gorev.kalan < 12 && G.gorev.puan < G.gorev.hedef) return true;
  return false;
}
function geceIlerleme() {
  if (G.durum === 'toplanma') return 0;
  if (G.durum === 'safak') return G.sonuc && G.sonuc.dustu ? clamp(G.dalga / DALGA_N, 0, 1) : 1;
  const D = A.dalgalar[Math.max(0, G.dalga)];
  const ic = G.durum === 'dalga' ? clamp(G.dalgaT / (D.sure * (G.sureCarpan || 1)), 0, 1) * 0.85 : 0.85 + clamp(G.durumT / (G.molaSure || A.molaSure), 0, 1) * 0.15;
  return clamp((Math.max(0, G.dalga) + ic) / DALGA_N, 0, 1);
}
function saatYazi(k) { const dk = 18 * 60 + 40 + k * (11 * 60 + 20); const h = Math.floor(dk / 60) % 24, m = Math.floor(dk % 60); return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; }
function kalanDk() {
  // şafağa kalan tahmini süre (dk)
  let s = 0; const K = G.sureCarpan || sureCarpaniHesapla();
  for (let i = Math.max(0, G.dalga); i < DALGA_N; i++) s += A.dalgalar[i].sure * K * 0.8 + A.molaSure;
  if (G.durum === 'dalga') s -= Math.min(G.dalgaT, A.dalgalar[G.dalga].sure * K * 0.8);
  if (G.durum === 'toplanma') s += Math.max(0, G.geriSayim);
  return Math.max(1, Math.round(s / 60));
}

// ================= OLAYLAR (TikTok / deneme) =================
function limOf(id) { let l = V.lim.get(id); if (!l) { l = { yorumT: -1e9, begeni: [], xpBegeni: [] }; V.lim.set(id, l); if (V.lim.size > 6000) V.lim.delete(V.lim.keys().next().value); } return l; }
function dakikaPencere(arr, n, max) {
  const t = now(); while (arr.length && t - arr[0].t > 60000) arr.shift();
  const used = arr.reduce((a, x) => a + x.n, 0); const ok = Math.max(0, Math.min(n, max - used)); if (ok) arr.push({ t, n: ok }); return ok;
}
function olay(e) {
  const u = e.user; if (!u || !u.id) return;
  let p = G.oyuncular[u.id];
  const l = limOf(u.id);
  if (e.kind === 'chat') {
    const t = trLower(e.text).slice(0, 200).trim(), st = sade(t);
    let cevap = false;
    if (G.bilmece) cevap = bilmeceCevap(u, t);
    if (G.oylama) oyVer(u, t);
    p = G.oyuncular[u.id];
    if (G.kahraman && G.kahraman.id === u.id && (st.includes(G.kahraman.ascii))) kahramanBasari();
    if (KATIL.some(k => st.includes(k))) { if (!katilmis(p)) katil(u); else balon(p.id, e.text); return; }
    if (!katilmis(p)) return;
    p.son = now();
    { const m = st.match(/^renk ([a-z]+)/); if (m && A.renkler[m[1]]) { const kk = kalici(p); kk.palto = A.renkler[m[1]]; bildir(`${kisalt(p.ad, 16)} paltosunu ${m[1]} yaptı`, A.renkler[m[1]] === '#2a272e' ? C.krem : A.renkler[m[1]], 3); balon(p.id, e.text); return; } }
    if (G.sandik && !G.sandik.kazanan && st.includes(G.sandik.ascii)) sandikKazan(p);
    balon(p.id, e.text);
    if (p.id === G.koltuk.muhtar && !cevap && now() - (V.muhtarSoz || 0) > A.muhtarSozAralik * 1000 && String(e.text).trim().length >= 3) { V.muhtarSoz = now(); seritEkle({ tur: 'muhtar', p, metin: kisalt(String(e.text).replace(/\s+/g, ' ').trim(), 40) }); }
    if (now() - l.yorumT < A.yorumBekleme * 1000) return;   // spam sınırı
    l.yorumT = now();
    istat(p, 'yorum'); defter(p).yorum++;
    if (G.gorev && G.gorev.tur === 'yorum') G.gorev.puan += 1;
    kurtarmaKatki(A.kayip.yorumDeger);
    xpVer(p, A.xp.yorum);
    if (G.durum === 'dalga' && !cevap) { const h = hedefSec(Math.random() < 0.5); if (h) atisYap(p, h, A.yorumHasar, 'yorum'); }
  } else if (e.kind === 'like') {
    const n = clamp(e.count || 1, 1, 100);
    const say = dakikaPencere(l.begeni, n, A.kisiBegeniDk);
    if (!say) return;
    G.begeniToplam += say; istat(katilmis(p) ? p : null, 'begeni', say);
    (V.begeniKayit = V.begeniKayit || []).push({ t: now(), n: say });
    G.ates = clamp(G.ates + say * A.ates.begeni, 0, 100);
    V.odunBirik = (V.odunBirik || 0) + say; if (now() - (V.odunT || 0) > 350) { V.odunT = now(); S3.odun(V.odunBirik); V.odunBirik = 0; }
    if (G.gorev && G.gorev.tur === 'begeni') G.gorev.puan += say;
    kurtarmaKatki(say);
    begeniKontrol();
    // beğeni = ocaktan ateş oku (beğeniyle oynayan izleyici de canavar devirir)
    if (G.durum === 'dalga') { V.begeniOk = (V.begeniOk || 0) + say; }
    // KATIL yazmadan çok beğenen kendiliğinden çite çıkar
    l.begeniSay = (l.begeniSay || 0) + say;
    if (!katilmis(p) && l.begeniSay >= A.begeniKatil && G.durum !== 'safak') { p = katil(u); bildir(`${kisalt(p.ad, 16)} beğenileriyle çite çıktı`, C.ates, 3); }
    if (katilmis(p)) { p.son = now(); const xp = dakikaPencere(l.xpBegeni, say * A.xp.begeni, A.xp.begeniDkMax); if (xp) xpVer(p, xp); }
  } else if (e.kind === 'gift') {
    if (!katilmis(p)) p = katil(u);
    p.son = now();
    const tek = e.diamonds || 1, adet = clamp(e.count || 1, 1, A.hediyeKatMax), jeton = tek * adet;
    const h = hediyeSeviye(tek, e.giftName), lvl = A.hediyeler.indexOf(h);
    if (e.giftName) {
      V.gorulenHediye = V.gorulenHediye || {}; V.gorulenHediye[sade(e.giftName)] = { img: e.giftImage || '', coin: tek };
      if (!e.sim) { const ha = G.stat.hediyeAd = G.stat.hediyeAd || {}; const k = ha[e.giftName] = ha[e.giftName] || { n: 0, coin: tek, etki: h.ad }; k.n += adet; k.etki = h.ad; }
    }
    istat(p, 'jeton', jeton); defter(p).jeton += jeton;
    kurtarmaKatki(jeton * A.kayip.jetonDeger);
    xpVer(p, jeton * A.xp.hediyeJeton);
    hediyeUygula(p, h, adet, e.giftName);
    if (h.id === 'ok') {
      V.kombo = V.kombo || {}; const kb = V.kombo[p.id] && now() - V.kombo[p.id].t < A.kombo.pencere * 1000 ? V.kombo[p.id] : { n: 0 };
      const once = kb.n; kb.n += adet; kb.t = now(); V.kombo[p.id] = kb;
      if (Math.floor(kb.n / A.kombo.esik) > Math.floor(once / A.kombo.esik)) okYagmuru(p, kb.n);
    }
    balon(p.id, `${e.giftName || h.ad}${adet > 1 ? ' ×' + adet : ''}`);
    if (lvl >= 1) seritEkle({ tur: 'hediye', p, h, adet, giftName: e.giftName, img: e.giftImage || hediyeGoster(h).img });
    else bildir(`${kisalt(p.ad, 14)} · ${h.ad}${adet > 1 ? ' ×' + adet : ''}`, C.ates, 3, h.id);
    ses.hediye(lvl);
    odakla(p, `${e.giftName || h.ad}${adet > 1 ? ' ×' + adet : ''}`, 1 + lvl + (jeton >= 100 ? 2 : 0), lvl >= 3 ? `${p.ad}, ${h.ad} getirdi!` : null);
  } else if (e.kind === 'member') {
    if (katilmis(p) || G.durum === 'safak') return;
    V.davet = V.davet || new Map(); V.karsilandi = V.karsilandi || new Set();
    if (V.karsilandi.has(u.id)) return;
    V.karsilandi.add(u.id); if (V.karsilandi.size > 3000) V.karsilandi = new Set();
    if (A.giris.otomatik) {
      p = katil(u, 'giris'); p.girisT = now(); p.son = now();
      seritEkle({ tur: 'davet', id: u.id, ad: u.name, avatar: u.avatar, oto: true });
      const ad = sesAd(u.name);
      if (now() - (V.girisSesT || 0) > A.giris.sesAralik * 1000) { V.girisSesT = now(); ses.anons(ad ? `Hoş geldin ${ad}! Bekçin çitte!` : 'Hoş geldin! Bekçin çitte!'); }
      return;
    }
    V.davet.set(u.id, { ad: u.name, avatar: u.avatar, t: now() });
    if (V.davet.size > 3) V.davet.delete(V.davet.keys().next().value);
    seritEkle({ tur: 'davet', id: u.id, ad: u.name, avatar: u.avatar });
  } else if (e.kind === 'follow' || e.kind === 'share') {
    if (!katilmis(p)) p = katil(u);
    p.son = now();
    if (e.kind === 'follow') {
      if (!p.takipOdul) {
        p.takipOdul = true; xpVer(p, A.takipXp);
        G.takipFener = G.takipFener || [];
        if (G.takipFener.length < A.takipFenerMax && !G.takipFener.some(f => f.id === p.id)) { G.takipFener.push({ id: p.id, ad: p.ad }); V.fenerEtiket = { i: G.takipFener.length - 1, t: 0 }; }
        seritEkle({ tur: 'takip', p }); ses.basari();
      }
    }
    else if (now() - (p.paylasimT || 0) > A.paylasimBekleme * 1000) {
      p.paylasimT = now(); unvanVer(p, 'haberci'); xpVer(p, A.paylasimXp);
      G.haberciT = Math.min(A.haberciMax, (G.haberciT || 0) + A.haberciSure);
      seritEkle({ tur: 'paylasim', p }); ses.fanfar();
      odakla(p, 'Haberci', 2, `${p.ad} yayını paylaştı!`);
    }
  }
}

function kontrol(m) {
  const a = m.action;
  if (a === 'basla') { if (G.durum === 'toplanma') dalgaBaslat(0); }
  else if (a === 'sonraki') {
    if (G.durum === 'toplanma') dalgaBaslat(0);
    else if (G.durum === 'dalga') { G.canavarlar = []; G.kuyruk = []; G.boss = null; dalgaBitti(false); }
    else if (G.durum === 'mola') { G.bilmece = null; G.oylama = null; dalgaBaslat(G.dalga + 1); }
    else if (G.durum === 'safak') G.durumT = A.safakSure;
  }
  else if (a === 'yeniGece') { G = yeniGece(G); G.gece = Math.max(1, G.gece - 1); }
  else if (a === 'rutbeSifirla') { for (const p of Object.values(G.oyuncular)) { p.xp = 0; p.sxp = 0; } G.koltuk = { muhtar: null, heyet: [] }; }
  else if (a === 'gorevBegeni' || a === 'gorevYorum') {
    if (G.gorev || G.durum === 'safak') { bildir('Şu an çağrı yapılamaz', C.soluk); return; }
    const bg = a === 'gorevBegeni', n = Number(m.value) || (bg ? 500 : 50);
    G.gorev = { tur: bg ? 'begeni' : 'yorum', hedef: n, puan: 0, kalan: 60, ad: `${n} ${bg ? 'beğeni' : 'yorum'}` };
    ses.anons(`Muhtarın çağrısı! Altmış saniyede ${n} ${bg ? 'beğeni' : 'yorum'}!`);
  }
  else if (a === 'bilmece') { if (!G.bilmece) bilmeceBaslat(false); }
  else if (a === 'oylama') { if (!G.oylama) oylamaBaslat(); }
  else if (a === 'tipi') { G.tipiT = 40; bildir('Tipi bastırdı! Ateş hızla sönüyor', C.mavi, 3.5); }
  else if (a === 'atesSondur') { G.ates = Math.max(0, G.ates - 40); bildir('Rüzgâr ocağı söndürmeye çalışıyor! Beğenilerle harlayın', C.kirmizi, 4); ses.anons('Ocak sönüyor! Beğenilerle odun atın!'); }
  else if (a === 'gizliSaldiri') { if (G.durum === 'dalga') { const y = (Math.random() * 3) | 0; for (let i = 0; i < 6; i++) canavarYap('kedi', y); bildir(`Gizli saldırı: ${A.yollar[y]}`, C.kirmizi, 4); ses.kukreme(); } else bildir('Gizli saldırı sadece dalga sırasında', C.soluk); }
  else if (a === 'davul') { ses.davulZurna(22); for (const c of G.canavarlar) { c.donmusT = 8; c.donmus = true; } V.buyukAn = { baslik: 'DAVUL ZURNA', alt: 'Canavarlar korkudan dondu', t: 0, renk: C.ates }; }
  else if (a === 'yildiz') { if (G.durum === 'dalga') yildizPatlat(null); }
  else if (a === 'sonEvTest') { if (G.durum === 'dalga') { G.evler = 2; G.kurtarmaSay = 0; evSondur('Deneme'); } else bildir('Son ev denemesi sadece dalga sırasında', C.soluk); }
  else if (a === 'koyDusurTest') { if (G.durum === 'dalga') { G.evler = 1; G.kurtarma = null; G.kurtarmaSay = 99; evSondur('Deneme'); } else bildir('Sadece dalga sırasında', C.soluk); }
  else if (a === 'hizliGece') { V.hizliMod = m.value; bildir(`Gece süresi: ${m.value}`, C.soluk); }
  else if (a === 'anons') ses.anonsAc(!!m.value);
  else if (a === 'ses') ses.sfxAcik = !!m.value;
  else if (a === 'muzik') ses.muzikAc(!!m.value);
  else if (a === 'muzikSes') ses.seviye(Number(m.value));
}

// ================= KAYIT =================
let ws = null, sonKayit = 0;
function kaydet(hemen) {
  if (!yuklendi || !ws || ws.readyState !== 1) return;
  if (!hemen && now() - sonKayit < 3000) return;
  sonKayit = now();
  ws.send(JSON.stringify({ type: 'kayitYaz', data: G }));
}
function geriYukle(d) {
  if (d && d.ver === 1 && d.durum) {
    G = Object.assign(yeniGece(null), d);
    G.gece = d.gece; G.stat = d.stat || G.stat;
    if (G.gun !== today()) { for (const p of Object.values(G.oyuncular)) p.xp = 0; G.gun = today(); }
    // eski kayıttaki canavar ve boss'a yeni hamle alanlarını tamamla
    for (const c of G.canavarlar) { if (c.bx === undefined) c.bx = c.x; if (c.t === undefined) c.t = 0; if (c.hT === undefined) c.hT = rand(3, 8); if (c.y === undefined) c.y = 0; }
    if (G.boss) G.boss = { isinT: 10, ciglikT: 16, tepinT: 20, sicraT: 15, yarasaT: 25, ...G.boss };
    if (G.uyandi) S3.uyandi = true;
    bildir(`${G.gece}. gece kaldığı yerden sürüyor`, C.soluk);
  }
  yuklendi = true;
}
function sahneyeAta() {
  const k = G.koltuk, list = [];
  const palto = (id) => (G.kalici[id] || {}).palto;
  if (k.muhtar) list.push({ id: k.muhtar, ozel: 'muhtar', palto: palto(k.muhtar) });
  for (const id of k.heyet) list.push({ id, ozel: 'heyet', palto: palto(id) });
  const kat = Object.values(G.oyuncular).filter(p => katilmis(p) && !list.some(x => x.id === p.id)).sort((a, b) => b.son - a.son);
  for (const p of kat) list.push({ id: p.id, palto: palto(p.id) });
  S3.ata(list);
}

// ================= ÇİZİM (HUD) =================
const imgCache = new Map();
function img(url) { if (!url) return null; let im = imgCache.get(url); if (!im) { im = new Image(); im.referrerPolicy = 'no-referrer'; im.src = url; imgCache.set(url, im); if (imgCache.size > 600) imgCache.delete(imgCache.keys().next().value); } return im.complete && im.naturalWidth ? im : null; }
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function panel(x, y, w, h, r = 18, zemin = C.panel, kenar = C.kenar) { ctx.fillStyle = zemin; rr(x, y, w, h, r); ctx.fill(); if (kenar) { ctx.strokeStyle = kenar; ctx.lineWidth = 2; rr(x + 1, y + 1, w - 2, h - 2, r - 1); ctx.stroke(); } }
function yaz(s, x, y, size, renk = C.krem, w = 700, hiza = 'left', font = SANS, taban = 'alphabetic') { ctx.font = `${w} ${size}px ${font}`; ctx.fillStyle = renk; ctx.textAlign = hiza; ctx.textBaseline = taban; ctx.fillText(s, x, y); }
function gyaz(s, x, y, size, renk, w, hiza, font, taban) { ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2; yaz(s, x, y, size, renk, w, hiza, font, taban); ctx.restore(); }
function sigdir(s, max, size, w = 700, font = SANS) { ctx.font = `${w} ${size}px ${font}`; while (size > 18 && ctx.measureText(s).width > max) { size -= 2; ctx.font = `${w} ${size}px ${font}`; } return size; }
function genislik(s, size, w = 700, font = SANS) { ctx.font = `${w} ${size}px ${font}`; return ctx.measureText(s).width; }
function cubuk(x, y, w, h, oran, renk, zemin = 'rgba(255,255,255,.10)') { ctx.fillStyle = zemin; rr(x, y, w, h, h / 2); ctx.fill(); if (oran > 0) { ctx.fillStyle = renk; rr(x, y, Math.max(h, w * clamp(oran, 0, 1)), h, h / 2); ctx.fill(); } }
function avatar(p, x, y, r, halka = '#f2e8d5') {
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.closePath();
  const im = img(p && p.avatar);
  if (im) { ctx.clip(); ctx.drawImage(im, x - r, y - r, r * 2, r * 2); }
  else { ctx.fillStyle = (p && p.renk) || renkOf(p ? p.id : '?'); ctx.fill(); yaz((p && p.ad || '?').charAt(0).toLocaleUpperCase('tr-TR'), x, y + 1, r * 1.05, '#fff', 800, 'center', SANS, 'middle'); }
  ctx.restore(); ctx.strokeStyle = halka; ctx.lineWidth = Math.max(2, r * 0.12); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
}
function satirlar(s, maxW, size, w = 600, font = SANS) {
  ctx.font = `${w} ${size}px ${font}`; const kel = String(s).split(' '); const out = []; let sat = '';
  for (const k of kel) { const den = sat ? sat + ' ' + k : k; if (ctx.measureText(den).width > maxW && sat) { out.push(sat); sat = k; } else sat = den; }
  if (sat) out.push(sat); return out;
}
// ---- ikonlar ----
function alevIkon(x, y, s, renk = C.ates) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 24, s / 24);
  ctx.fillStyle = renk; ctx.beginPath(); ctx.moveTo(0, -12); ctx.bezierCurveTo(9, -3, 10, 4, 7, 9); ctx.bezierCurveTo(4, 13, -4, 13, -7, 9); ctx.bezierCurveTo(-10, 4, -7, -2, -3, -5); ctx.bezierCurveTo(-3, -1, -1, 1, 1, 0); ctx.bezierCurveTo(2, -4, 1, -8, 0, -12); ctx.fill();
  ctx.fillStyle = '#ffe2a8'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(4, 4, 4, 9, 0, 10); ctx.bezierCurveTo(-4, 9, -4, 4, 0, 0); ctx.fill();
  ctx.restore();
}
function evIkon(x, y, w, yanik) {
  const h = w * 0.82;
  ctx.fillStyle = yanik ? '#5a4535' : '#2a2f3a'; ctx.beginPath(); ctx.moveTo(x, y + h * 0.42); ctx.lineTo(x + w / 2, y); ctx.lineTo(x + w, y + h * 0.42); ctx.lineTo(x + w * 0.88, y + h * 0.42); ctx.lineTo(x + w * 0.88, y + h); ctx.lineTo(x + w * 0.12, y + h); ctx.lineTo(x + w * 0.12, y + h * 0.42); ctx.closePath(); ctx.fill();
  ctx.fillStyle = yanik ? '#ffc766' : '#151820'; ctx.fillRect(x + w * 0.36, y + h * 0.52, w * 0.28, h * 0.26);
  if (yanik) { ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(x + w / 2, y + h * 0.65, w * 0.42, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
}
function kalpak(x, y, w) {   // Muhtar başlığı: kürk kalpak
  const h = w * 0.62;
  ctx.save();
  ctx.fillStyle = '#4a3628'; ctx.beginPath(); ctx.moveTo(x - w * 0.5, y); ctx.lineTo(x - w * 0.42, y - h); ctx.quadraticCurveTo(x, y - h * 1.25, x + w * 0.42, y - h); ctx.lineTo(x + w * 0.5, y); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7a5c44'; ctx.lineWidth = Math.max(1.5, w * 0.05);
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * w * 0.17, y - h * 0.1); ctx.lineTo(x + i * w * 0.15, y - h * 0.9); ctx.stroke(); }
  ctx.fillStyle = C.altin; ctx.fillRect(x - w * 0.5, y - h * 0.18, w, h * 0.18);
  ctx.restore();
}
function hediyeIkon(id, x, y, s) {
  ctx.save(); ctx.translate(x, y);
  const k = s / 24; ctx.scale(k, k); ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  if (id === 'ok') { ctx.strokeStyle = '#e8d2a8'; ctx.beginPath(); ctx.moveTo(-10, 10); ctx.lineTo(8, -8); ctx.stroke(); alevIkonMini(9, -9); }
  else if (id === 'tuz') { ctx.fillStyle = '#f4f7fb'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(Math.cos(i * 2.4) * 8, Math.sin(i * 2.4) * 8, 2, 0, 7); ctx.fill(); } }
  else if (id === 'nazar') { for (const [r, c] of [[11, '#2c6fd1'], [7.5, '#f4f7fb'], [5, '#7fc4f0'], [2.6, '#111']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); } }
  else if (id === 'kopek') { ctx.fillStyle = '#c9a878'; ctx.beginPath(); ctx.ellipse(0, 3, 10, 6, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(8, -4, 5, 0, 7); ctx.fill(); ctx.fillStyle = '#2a221c'; ctx.beginPath(); ctx.arc(11, -3, 2.4, 0, 7); ctx.fill(); }
  else if (id === 'pehlivan') { ctx.fillStyle = '#b5794e'; ctx.beginPath(); ctx.arc(0, -6, 5, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, 5, 10, 7, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#2a1d14'; ctx.fillRect(-8, 6, 16, 6); }
  else if (id === 'demirci') { ctx.fillStyle = '#9aa2a8'; ctx.fillRect(-10, -2, 14, 7); ctx.fillStyle = '#6b4a2c'; ctx.fillRect(3, -9, 3, 18); ctx.fillStyle = '#7d848a'; ctx.fillRect(-3, -11, 12, 6); }
  else if (id === 'yildiz' || id === 'koy') { ctx.fillStyle = id === 'koy' ? C.ates : '#fff1c8'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 5 : 12; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
function hediyeResim(h, x, y, s, url) {
  const im = img(url !== undefined ? url : hediyeGoster(h).img);
  if (im) ctx.drawImage(im, x - s / 2, y - s / 2, s, s); else hediyeIkon(h.id, x, y, s * 0.8);
}
function sandikIkon(x, y, s) {
  ctx.save(); ctx.translate(x, y); const k = s / 70; ctx.scale(k, k);
  ctx.fillStyle = '#6b3f1c'; rr(-32, -10, 64, 34, 5); ctx.fill();
  ctx.fillStyle = '#7d4a22'; ctx.beginPath(); ctx.moveTo(-32, -10); ctx.quadraticCurveTo(0, -38, 32, -10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.altin; ctx.fillRect(-34, -12, 68, 5); ctx.fillRect(-4, -14, 8, 38); ctx.fillRect(-28, -10, 5, 34); ctx.fillRect(23, -10, 5, 34);
  ctx.fillStyle = '#fff3c0'; ctx.beginPath(); ctx.arc(0, 4, 5, 0, 7); ctx.fill();
  ctx.restore();
}
function alevIkonMini(x, y) { ctx.fillStyle = C.ates; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); }

// ---- 1) üst şerit: bölüm/dalga · gece saati · evler ----
const UST = { y: 200, h: 112 };
function bolumAdi() {
  if (G.durum === 'toplanma') return 'Köy toplanıyor';
  if (G.durum === 'safak') return G.sonuc && G.sonuc.dustu ? 'Köy düştü' : 'Şafak';
  let ad = 'Alacakaranlık';
  for (let i = 0; i <= Math.max(0, G.dalga); i++) { const b = A.dalgalar[i].bolum; if (b) ad = A.bolumler[b].baslik; }
  return ad;
}
function ustSerit() {
  const { y, h } = UST, x = 24, w = W - 48;
  panel(x, y, w, h, 22);
  // sol: bölüm + dalga
  const ad = bolumAdi();
  yaz(ad, x + 26, y + 50, sigdir(ad, 300, 34, 700, SERIF), C.krem, 700, 'left', SERIF);
  if (G.durum === 'dalga' || G.durum === 'mola') {
    const dl = G.durum === 'dalga' ? `${G.dalga + 1}. dalga` : `Mola · ${sure((G.molaSure || A.molaSure) - G.durumT)}`;
    yaz(dl, x + 26, y + 88, 22, G.durum === 'mola' ? C.yesil : C.soluk, 700);
    // dalga noktaları
    const px = x + 26 + genislik(dl, 22) + 16;
    for (let i = 0; i < DALGA_N; i++) {
      const cx = px + i * 15, cy = y + 81; const gecti = i < G.dalga || (i === G.dalga && G.durum === 'mola'), su = i === G.dalga && G.durum === 'dalga';
      const boss = !!A.dalgalar[i].boss;
      ctx.beginPath(); ctx.arc(cx, cy, boss ? 5.5 : 4.5, 0, 7);
      if (gecti) { ctx.fillStyle = C.ates; ctx.fill(); } else if (su) { ctx.fillStyle = C.krem; ctx.fill(); } else { ctx.strokeStyle = boss ? C.kirmizi : 'rgba(242,232,213,.45)'; ctx.lineWidth = 2; ctx.stroke(); }
    }
  } else if (G.durum === 'toplanma') {
    yaz(`${G.gece}. gece`, x + 26, y + 88, 22, C.soluk, 700);
  } else if (G.sonuc && G.sonuc.dustu) yaz('Rövanş hazırlanıyor', x + 26, y + 88, 22, C.kirmizi, 700);
  else yaz('Güneş doğdu', x + 26, y + 88, 22, C.altin, 700);
  // orta: gece saati (ay → güneş yayı)
  const cx = W / 2, k = geceIlerleme();
  const yx0 = cx - 120, yx1 = cx + 120, yy = y + 46;
  ctx.strokeStyle = 'rgba(242,232,213,.25)'; ctx.lineWidth = 3; ctx.setLineDash([2, 7]); ctx.beginPath(); ctx.moveTo(yx0, yy); ctx.quadraticCurveTo(cx, yy - 26, yx1, yy); ctx.stroke(); ctx.setLineDash([]);
  // ay
  ctx.fillStyle = '#dfe8ff'; ctx.beginPath(); ctx.arc(yx0 - 18, yy, 10, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(10,14,23,1)'; ctx.beginPath(); ctx.arc(yx0 - 13, yy - 4, 9, 0, 7); ctx.fill();
  // güneş
  ctx.fillStyle = C.altin; ctx.beginPath(); ctx.arc(yx1 + 18, yy, 9, 0, 7); ctx.fill();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.strokeStyle = C.altin; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(yx1 + 18 + Math.cos(a) * 12, yy + Math.sin(a) * 12); ctx.lineTo(yx1 + 18 + Math.cos(a) * 16, yy + Math.sin(a) * 16); ctx.stroke(); }
  // işaretçi
  const mx = yx0 + (yx1 - yx0) * k, my = yy - 26 * 2 * k * (1 - k) * 2 * 0.5 * 2;
  ctx.fillStyle = C.ates; ctx.beginPath(); ctx.arc(mx, yy - 52 * k * (1 - k), 7, 0, 7); ctx.fill();
  const saat = G.durum === 'toplanma' ? saatYazi(0) : saatYazi(k);
  yaz(saat, cx, y + 92, 30, C.krem, 800, 'center');
  const altY = G.durum === 'toplanma' ? (Object.values(G.oyuncular).some(katilmis) ? `başlıyor ${sure(G.geriSayim)}` : '') : G.durum === 'safak' ? '' : `şafağa ~${kalanDk()} dk`;
  if (altY) yaz(altY, cx + genislik(saat, 30, 800) / 2 + 12, y + 92, 20, C.soluk, 600, 'left');
  // sağ: 12 ev
  const ew = 26, gap = 7, sutun = 6, ex0 = x + w - 26 - sutun * ew - (sutun - 1) * gap;
  if (G.evler <= A.kayip.tehlikeEv && G.durum === 'dalga') { ctx.save(); ctx.globalAlpha = 0.35 + Math.sin(V.t * 7) * 0.25; ctx.fillStyle = C.kan; rr(ex0 - 8, y + 10, sutun * (ew + gap) + 9, 66, 12); ctx.fill(); ctx.restore(); }
  for (let i = 0; i < A.evSayisi; i++) { const r = Math.floor(i / sutun), c = i % sutun; evIkon(ex0 + c * (ew + gap), y + 18 + r * 30, ew, i < G.evler); }
  yaz(`${G.evler}/${A.evSayisi} ev`, ex0 - 14, y + 66, 24, G.evler <= 4 ? C.kirmizi : C.krem, 800, 'right');
}

// ---- 2) ikinci sıra: ocak · beğeni kademesi · muhtarlık ----
const IKI = { y: 324, h: 62 };
function ikinciSira() {
  const { y, h } = IKI;
  // ocak
  const x1 = 24, w1 = 352;
  panel(x1, y, w1, h, 18);
  const a = G.ates / 100, harli = G.ates >= A.ates.harli, sonuk = G.ates < A.ates.sonuk;
  const titre = 1 + Math.sin(V.t * 12) * 0.06 * a;
  alevIkon(x1 + 32, y + h / 2 + 1, 30 * (0.75 + a * 0.4) * titre, sonuk ? '#8a6a4a' : C.ates);
  const bx = x1 + 62, bw = 128, by = y + h / 2 - 7;
  cubuk(bx, by, bw, 14, a, sonuk ? C.kan : harli ? C.ates : '#c98a3a');
  for (const e of [A.ates.sonuk, A.ates.harli]) { ctx.fillStyle = 'rgba(242,232,213,.6)'; ctx.fillRect(bx + bw * e / 100 - 1, by - 4, 2, 22); }
  const dur = sonuk ? 'Sönüyor!' : harli ? 'Harlı' : 'Ocak';
  yaz(dur, bx + bw + 14, y + 30, 22, sonuk ? C.kirmizi : harli ? C.ates : C.krem, 800);
  if (G.haberciT > 0) yaz('Haberci ×2', bx + bw + 14, y + 53, 20, C.yesil, 800);
  else yaz(sonuk ? 'beğeni = odun' : harli ? 'vuruş ×1,25' : 'beğeni = odun', bx + bw + 14, y + 53, 18 + 2, C.soluk, 600);
  // beğeni kademesi
  const x2 = x1 + w1 + 12, w2 = 330;
  panel(x2, y, w2, h, 18);
  const kd = begeniKademe(), onceki = G.begeniKademe > 0 ? (G.begeniKademe - 1 < A.begeniHedefleri.length ? A.begeniHedefleri[G.begeniKademe - 1].adet : kd.adet - A.begeniSonraki) : 0;
  const kalan = Math.max(0, kd.adet - G.begeniToplam);
  yaz(kd.ad, x2 + 20, y + 30, sigdir(kd.ad, w2 - 40, 22, 800), C.altin, 800);
  yaz(`${sayiTR(kalan)} beğeni kaldı`, x2 + 20, y + 53, 20, C.soluk, 600);
  cubuk(x2 + 20, y + h - 6, w2 - 40, 3, (G.begeniToplam - onceki) / Math.max(1, kd.adet - onceki), C.altin, 'rgba(255,255,255,.08)');
  // muhtarlık
  const x3 = x2 + w2 + 12, w3 = W - 24 - x3;
  panel(x3, y, w3, h, 18);
  const m = G.koltuk.muhtar ? G.oyuncular[G.koltuk.muhtar] : null;
  if (m) {
    avatar(m, x3 + 34, y + h / 2 + 3, 20, C.altin); kalpak(x3 + 34, y + h / 2 - 15, 26);
    yaz(kisalt(m.ad, 11), x3 + 64, y + 29, sigdir(kisalt(m.ad, 11), w3 - 76, 22, 800), C.krem, 800);
    yaz(`Muhtar · ${muhtarJeton()} jeton`, x3 + 64, y + 52, 20, C.altin, 700);
  } else {
    yaz('Muhtarlık boş', x3 + 18, y + 29, 22, C.krem, 800);
    yaz(`${muhtarJeton()} jeton ile Muhtar`, x3 + 18, y + 52, sigdir(`${muhtarJeton()} jeton ile Muhtar`, w3 - 30, 20, 700), C.altin, 700);
  }
}

// ---- 3) boss barı ----
const BOSS = { y: 1068, h: 76 };   // ipucu şeridinin yerinde (yorumların hemen üstü)
function bossBar() {
  const c = bossCanavar(); if (!c) return 0;
  const tip = A.bosslar[c.tur], x = 60, w = W - 120, { y, h } = BOSS;
  panel(x, y, w, h, 18, 'rgba(20,8,8,.84)', 'rgba(224,96,74,.45)');
  yaz(tip.ad, x + 22, y + 34, 30, C.krem, 700, 'left', SERIF);
  let durum = '', renk = C.soluk;
  if (c.donmus) { durum = 'DONDU · hasar ×1,5'; renk = C.buz; }
  else if (c.tur === 'alkarisi' && c.gorunur === false) { durum = 'GÖRÜNMEZ · ocağı harlayın'; renk = C.kirmizi; }
  else if (c.tur === 'alkarisi') { durum = 'GÖRÜNÜR · vurun!'; renk = C.ates; }
  else if (c.tur === 'tepegoz' && c.gozAcik) { durum = 'GÖZÜ AÇIK · hasar ×3'; renk = C.ates; }
  else if (c.tur === 'tepegoz') { durum = `göz ${Math.ceil(Math.max(0, G.boss?.gozT || 0))} sn sonra açılır`; }
  else if (c.tur === 'karakoncolos') { const kb = G.bilmece && G.bilmece.kara; durum = kb ? 'BİLMECE SORUYOR' : 'bilmeceyi bilen dondurur'; renk = kb ? C.buz : C.soluk; }
  if (c.cit) { durum = durum ? durum : 'ÇİTE DAYANDI'; }
  yaz(durum, x + w - 22, y + 33, sigdir(durum, w - 280, 22, 800), renk, 800, 'right');
  const oran = c.hp / c.max;
  cubuk(x + 22, y + 48, w - 44, 16, oran, c.donmus ? C.buz : C.kan, 'rgba(255,255,255,.08)');
  yaz(`${sayiTR(c.hp)} / ${sayiTR(c.max)}`, x + w / 2, y + 62, 18 + 2, '#fff', 800, 'center');
  return y + h;
}

// ---- 4) kart: bilmece / oylama / görev / kahraman ----
function ortaKart(ust) {
  let y = ust + 12;
  const x = 60, w = W - 120;
  if (G.kurtarma) {
    const k = G.kurtarma, h = 132, nab = 0.75 + Math.sin(V.t * 8) * 0.25;
    panel(x, y, w, h, 20, 'rgba(70,8,6,.94)', `rgba(255,120,100,${nab})`);
    yaz('SON EV! KÖYÜ KURTAR', x + 28, y + 44, 30, '#ffd2c8', 900, 'left', SERIF);
    yaz(`${Math.ceil(k.kalan)} sn`, x + w - 28, y + 44, 28, '#fff', 900, 'right');
    cubuk(x + 28, y + 64, w - 56, 22, k.puan / k.hedef, '#ff7a50', 'rgba(255,255,255,.12)');
    yaz(`${sayiTR(Math.min(k.puan, k.hedef))} / ${sayiTR(k.hedef)}`, W / 2, y + 82, 20, '#fff', 900, 'center');
    yaz('Beğeni 1 · yorum 5 · hediye jeton×10 sayılır', W / 2, y + 118, 22, '#ffd2c8', 700, 'center');
    y += h + 12;
  }
  if (G.bilmece) {
    const q = A.bilmeceler[G.bilmece.i], kara = G.bilmece.kara;
    const sat = satirlar(q.s, w - 56, 30, 700, SERIF);
    const h = 70 + sat.length * 38 + 54;
    panel(x, y, w, h, 20, kara ? 'rgba(8,14,26,.90)' : C.panel, kara ? 'rgba(127,224,255,.45)' : C.kenar);
    yaz(kara ? 'KARAKONCOLOS SORUYOR' : 'NİNENİN BİLMECESİ', x + 28, y + 42, 22, kara ? C.buz : C.altin, 800);
    yaz(`${Math.ceil(G.bilmece.kalan)} sn`, x + w - 28, y + 42, 22, C.soluk, 800, 'right');
    sat.forEach((s, i) => yaz(s, x + 28, y + 88 + i * 38, 30, C.krem, 700, 'left', SERIF));
    const kazanan = G.bilmece.kazanan ? G.oyuncular[G.bilmece.kazanan] : null;
    const alt = kazanan ? `${kisalt(kazanan.ad, 16)} bildi: ${q.g}` : 'Cevabı yorumlara yaz';
    yaz(alt, x + 28, y + h - 22, 24, kazanan ? C.yesil : C.ates, 800);
    if (!kazanan && G.bilmece.bilenler.length === 0) cubuk(x + w - 228, y + h - 32, 200, 8, G.bilmece.kalan / (kara ? A.karaBilmece.sure : A.bilmeceSure), kara ? C.buz : C.altin);
    y += h + 12;
  } else if (G.oylama) {
    const o = G.oylama, top = Math.max(1, o.oy[0] + o.oy[1] + o.oy[2]), h = 176;
    panel(x, y, w, h, 20);
    yaz('HANGİ YOLU TUTALIM?', x + 28, y + 42, 24, C.altin, 800);
    yaz(`${Math.ceil(o.kalan)} sn · 1, 2 ya da 3 yaz`, x + w - 28, y + 42, 22, C.soluk, 700, 'right');
    const kw = (w - 56 - 24) / 3;
    A.yollar.forEach((ad, i) => {
      const kx = x + 28 + i * (kw + 12), ky = y + 62, onde = o.oy[i] === Math.max(...o.oy) && o.oy[i] > 0;
      panel(kx, ky, kw, 92, 14, onde ? 'rgba(255,174,74,.16)' : 'rgba(255,255,255,.05)', onde ? 'rgba(255,174,74,.55)' : 'rgba(255,255,255,.12)');
      yaz(String(i + 1), kx + 18, ky + 40, 34, onde ? C.ates : C.krem, 800);
      yaz(ad, kx + 50, ky + 36, sigdir(ad, kw - 64, 22, 700), C.krem, 700);
      yaz(`${o.oy[i]} oy`, kx + 50, ky + 66, 20, C.soluk, 700);
      cubuk(kx + 16, ky + 78, kw - 32, 6, o.oy[i] / top, C.ates);
    });
    y += h + 12;
  }
  if (G.sandik) {
    const s = G.sandik, h = 150, kz = s.kazanan ? G.oyuncular[s.kazanan] : null, nab = 1 + Math.sin(V.t * 6) * 0.04;
    panel(x, y, w, h, 20, 'rgba(40,26,6,.95)', C.altin);
    sandikIkon(x + 80, y + h / 2 + 6, 70);
    yaz('HAZİNE SANDIĞI', x + 140, y + 46, 28, C.altin, 800, 'left', SERIF);
    yaz(`${Math.ceil(s.kalan)} sn`, x + w - 28, y + 46, 24, C.soluk, 800, 'right');
    if (kz) yaz(`${kisalt(kz.ad, 16)} kaptı!`, x + 140, y + 104, sigdir(`${kisalt(kz.ad, 16)} kaptı!`, w - 170, 36, 900), C.yesil, 900);
    else { ctx.save(); ctx.translate(x + 140, y + 104); ctx.scale(nab, nab); yaz(`İlk "${s.kelime.toLocaleUpperCase('tr-TR')}" yazan kapar`, 0, 0, sigdir(`İlk "${s.kelime.toLocaleUpperCase('tr-TR')}" yazan kapar`, w - 180, 36, 900), '#fff', 900); ctx.restore(); }
    y += h + 12;
  } else if (G.durum === 'mola' && !G.bilmece && !G.oylama && G.durumT > 2) {
    const list = haftalikListe(5);
    if (list.length) {
      const h = 86 + list.length * 62;
      panel(x, y, w, h, 20);
      yaz('HAFTANIN BEKÇİLERİ', x + 28, y + 46, 26, C.altin, 800, 'left', SERIF);
      yaz(`sıradaki dalga ${sure((G.molaSure || A.molaSure) - G.durumT)}`, x + w - 28, y + 46, 22, C.soluk, 700, 'right');
      haftalikSatirlar(list, x + 20, y + 72, w - 40, 62);
      y += h + 12;
    }
  }
  if (G.gorev) {
    const g = G.gorev, h = 92;
    panel(x, y, w, h, 20, 'rgba(26,18,8,.88)', 'rgba(232,192,102,.45)');
    yaz('MUHTARIN ÇAĞRISI', x + 28, y + 38, 22, C.altin, 800);
    yaz(`${Math.ceil(g.kalan)} sn`, x + w - 28, y + 38, 22, C.soluk, 800, 'right');
    yaz(`${sayiTR(g.puan)} / ${sayiTR(g.hedef)} ${g.tur === 'begeni' ? 'beğeni' : 'yorum'}`, x + 28, y + 74, 26, C.krem, 800);
    cubuk(x + 330, y + 60, w - 358, 14, g.puan / g.hedef, C.altin);
    y += h + 12;
  }
  if (G.kahraman) {
    const kh = G.kahraman, p = G.oyuncular[kh.id], h = 96;
    if (p) {
      panel(x, y, w, h, 20, 'rgba(14,24,14,.88)', 'rgba(140,196,126,.5)');
      avatar(p, x + 54, y + h / 2, 30, C.yesil);
      yaz(`YİĞİTLİK ANI · ${Math.ceil(kh.kalan)} sn`, x + 100, y + 38, 20, C.yesil, 800);
      const s = `${kisalt(p.ad, 14)}: ${kh.kelime.toLocaleUpperCase('tr-TR')} yaz!`;
      yaz(s, x + 100, y + 74, sigdir(s, w - 130, 30, 800), C.krem, 800);
      y += h + 12;
    }
  }
  return y;
}

// ---- 5) bildirimler (3-4 sn) ----
function bildirimler(ust, dt) {
  let y = ust;
  let n = 0;
  for (const b of V.bildirim) {
    b.t += dt;
    if (b.t > b.life || n >= 2) continue;
    const a = Math.min(1, b.t / 0.25, (b.life - b.t) / 0.4);
    const ikonW = b.ikon ? 40 : 0;
    const size = sigdir(b.metin, W - 200 - ikonW, 26, 700);
    const tw = genislik(b.metin, size, 700) + 48 + ikonW, h = 50, x = (W - tw) / 2;
    ctx.save(); ctx.globalAlpha = a;
    panel(x, y, tw, h, 25, C.panelKoyu, null);
    ctx.fillStyle = b.renk; rr(x, y + 12, 4, h - 24, 2); ctx.fill();
    if (b.ikon) hediyeIkon(b.ikon, x + 34, y + h / 2, 26);
    yaz(b.metin, x + 24 + ikonW, y + h / 2 + 1, size, b.renk, 700, 'left', SANS, 'middle');
    ctx.restore();
    y += h + 8; n++;
  }
  V.bildirim = V.bildirim.filter(b => b.t <= b.life);
}

// ---- 6) bekçi etiketleri ve balonlar ----
const KOLTUK_STIL = { Muhtar: { zemin: '#2a1810', kenar: '#e8c066', isim: '#f8e2a0' }, 'İhtiyar Heyeti': { zemin: '#142230', kenar: '#b9c9d8', isim: '#e6eef6' } };
function etiketler(dt) {
  if (G.durum === 'safak') { for (const b of V.balon.values()) b.t += dt; return; }
  const dolu = [];   // çizilen etiket/balon dikdörtgenleri
  const kesisir = (r) => dolu.some(d => r.x < d.x + d.w + 6 && r.x + r.w + 6 > d.x && r.y < d.y + d.h + 4 && r.y + r.h + 4 > d.y);
  // koltuktakiler her zaman (avatar + ad), diğerleri son 5 sn'de bir şey yaptıysa küçük avatar
  const ozel = [G.koltuk.muhtar, ...G.koltuk.heyet].filter(Boolean);
  const cizilen = new Set();
  const yeniMi = (p) => p.girisT && now() - p.girisT < A.giris.yeniHalka * 1000;
  const yeniler = Object.values(G.oyuncular).filter(p => katilmis(p) && !ozel.includes(p.id) && (now() - p.son < 5000 || yeniMi(p))).sort((a, b) => b.son - a.son).slice(0, 12);
  for (const p of yeniler) {
    const k = S3.ekranKonum(p.id); if (!k || k.y < 420 || k.y > 1100) continue;
    const yeni = yeniMi(p), r = yeni ? 22 : k.sira === 0 ? 19 : 16;
    if (yeni) { ctx.save(); ctx.globalAlpha = 0.45 + Math.sin(V.t * 6) * 0.25; ctx.strokeStyle = C.yesil; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(k.x, k.y - r - 4, r + 7, 0, 7); ctx.stroke(); ctx.restore(); }
    avatar(p, k.x, k.y - r - 4, r, yeni ? C.yesil : 'rgba(242,232,213,.9)'); cizilen.add(p.id);
    if (yeni) { const tw = genislik('YENİ', 18, 900) + 14; panel(k.x - tw / 2, k.y + 2, tw, 24, 8, 'rgba(26,62,24,.95)', C.yesil); yaz('YENİ', k.x, k.y + 20, 18 + 2, '#e8ffd8', 900, 'center'); }
  }
  for (const id of ozel) {
    const p = G.oyuncular[id]; if (!p) continue;
    const k = S3.ekranKonum(id); if (!k) continue;
    const ra = rutbeAdi(p), st = KOLTUK_STIL[ra] || KOLTUK_STIL['İhtiyar Heyeti'], muh = ra === 'Muhtar';
    const r = muh ? 26 : 21;
    avatar(p, k.x, k.y - r - 6, r, st.kenar);
    if (muh) kalpak(k.x, k.y - r * 2 - 2, 34);
    const ad = kisalt(p.ad, 11), size = muh ? 22 : 20;
    const tw = genislik(ad, size, 800) + 22, ty = k.y - r * 2 - (muh ? 46 : 36), tx = clamp(k.x - tw / 2, 12, W - 12 - tw);
    panel(tx, ty, tw, 30, 10, st.zemin, st.kenar);
    yaz(ad, tx + tw / 2, ty + 21, size, st.isim, 800, 'center');
    dolu.push({ x: tx, y: ty, w: tw, h: k.y - ty });
    cizilen.add(id);
  }
  // birimler (köpek / pehlivan): sahibinin adı
  for (const b of G.birimler) {
    const k = S3.dunyaEkran(b.x, b.tur === 'kopek' ? 2.0 : 3.6, b.z); if (k.z > 1) continue;
    const ad = kisalt(b.ad, 10), tw = genislik(ad, 20, 800) + 20;
    panel(k.x - tw / 2, k.y - 30, tw, 28, 10, 'rgba(10,14,23,.82)', 'rgba(255,174,74,.5)');
    yaz(ad, k.x, k.y - 10, 20, C.ates, 800, 'center');
  }
  // konuşma balonları
  const liste = [...V.balon.entries()].sort((a, b) => a[1].t - b[1].t);
  let n = 0;
  for (const [id, b] of liste) {
    b.t += dt; if (b.t > 3.2) { V.balon.delete(id); continue; }
    if (n >= 5) continue;
    const k = S3.ekranKonum(id); if (!k || k.y < 420 || k.y > 1100) continue;
    n++;
    const p = G.oyuncular[id]; const ra = p ? rutbeAdi(p) : '', st = KOLTUK_STIL[ra];
    const un = p && !st ? unvanAdi(p) : '';
    const ust = cizilen.has(id) ? (st ? (ra === 'Muhtar' ? 108 : 86) : 50) : 12;
    const ad = p ? (st ? ra + ' ' : un ? un + ' ' : '') + kisalt(p.ad, 10) + ': ' : '';
    ctx.font = `800 24px ${SANS}`; const aw = ctx.measureText(ad).width; ctx.font = `600 24px ${SANS}`;
    const tw = aw + ctx.measureText(b.metin).width + 28, th = 44, x = clamp(k.x - tw / 2, 14, W - 14 - tw);
    let y = k.y - ust - th - 12, kat = 0;
    while (kesisir({ x, y, w: tw, h: th }) && kat < 3) { y -= th + 8; kat++; }
    if (kesisir({ x, y, w: tw, h: th }) || y < 420) { n--; continue; }
    dolu.push({ x, y, w: tw, h: th });
    ctx.save(); ctx.globalAlpha = Math.min(1, (3.2 - b.t) / 0.4, b.t / 0.15);
    ctx.fillStyle = '#f7f1e4'; rr(x, y, tw, th, 14); ctx.fill();
    const kx = clamp(k.x, x + 16, x + tw - 16); ctx.beginPath(); ctx.moveTo(kx - 9, y + th - 1); ctx.lineTo(kx + 9, y + th - 1); ctx.lineTo(kx, y + th + 10); ctx.closePath(); ctx.fill();
    if (kat) { ctx.strokeStyle = 'rgba(247,241,228,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(kx, y + th + 10); ctx.lineTo(k.x, k.y - ust - 8); ctx.stroke(); }
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = st ? '#8a5a12' : '#9a3a22'; ctx.font = `800 24px ${SANS}`; ctx.fillText(ad, x + 14, y + th / 2 + 1);
    ctx.fillStyle = '#20180f'; ctx.font = `600 24px ${SANS}`; ctx.fillText(b.metin, x + 14 + aw, y + th / 2 + 1);
    ctx.restore();
  }
}

// ---- 6b) canavar can barları, hasar sayıları, seri, çit uyarısı ----
const BAR_W = { kedi: 54, hortlak: 70, gulyabani: 104, yarasa: 44, alkarisi: 170, tepegoz: 200, karakoncolos: 200 };
function canBarlari() {
  if (G.durum !== 'dalga') return;
  for (const c of G.canavarlar) {
    if (c.tur === 'alkarisi' && c.gorunur === false) continue;
    const k = S3.canavarEkran(c.id); if (!k || k.y < 400 || k.y > 1060) continue;
    const w = BAR_W[c.tur] || 70, h = c.boss ? 14 : 9, x = k.x - w / 2, y = k.y - h;
    const oran = clamp(c.hp / c.max, 0, 1), yeni = now() - (c.vuruldu || 0) < 140;
    ctx.fillStyle = 'rgba(8,6,10,.72)'; rr(x - 2, y - 2, w + 4, h + 4, (h + 4) / 2); ctx.fill();
    ctx.fillStyle = c.donmus ? C.buz : oran > 0.5 ? '#e0603f' : oran > 0.25 ? '#f08a2a' : '#ffcf4a';
    if (oran > 0) { rr(x, y, Math.max(h, w * oran), h, h / 2); ctx.fill(); }
    if (yeni) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; rr(x - 2, y - 2, w + 4, h + 4, (h + 4) / 2); ctx.stroke(); }
  }
}
function sayilarCiz(dt) {
  if (!V.sayilar) return;
  for (const s of V.sayilar) {
    s.t += dt; if (s.t < 0 || s.t > 1.1) continue;
    const k = S3.dunyaEkran(s.x, s.y, s.z); if (k.z > 1) continue;
    const a = Math.min(1, s.t / 0.1, (1.1 - s.t) / 0.35), yuk = s.t * 70, olcek = s.t < 0.12 ? 1.35 - s.t * 3 : 1;
    const size = (s.tur === 'ok' ? 44 : s.tur === 'yorum' ? 34 : 24) * olcek, renk = s.tur === 'ok' ? '#ffcf4a' : s.tur === 'yorum' ? '#fff3cf' : '#ffd7a8';
    ctx.save(); ctx.globalAlpha = a; ctx.lineJoin = 'round';
    ctx.font = `900 ${size}px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.strokeStyle = 'rgba(20,8,4,.9)'; ctx.lineWidth = 6; ctx.strokeText(s.metin, k.x, k.y - yuk); ctx.fillStyle = renk; ctx.fillText(s.metin, k.x, k.y - yuk);
    if (s.ad) { ctx.font = `800 20px ${SANS}`; ctx.lineWidth = 5; ctx.strokeText(s.ad, k.x, k.y - yuk + 22); ctx.fillStyle = '#ffffff'; ctx.fillText(s.ad, k.x, k.y - yuk + 22); }
    ctx.restore();
  }
  V.sayilar = V.sayilar.filter(s => s.t <= 1.1);
}
function seriCiz(dt) {
  const s = V.seri; if (!s || perde()) return;
  s.t += dt; if (s.t > 2.4) { V.seri = null; return; }
  const a = Math.min(1, s.t / 0.12, (2.4 - s.t) / 0.4), olcek = s.t < 0.15 ? 1.4 - s.t * 2.6 : 1;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(W - 60, 452); ctx.scale(olcek, olcek);
  const txt = `SERİ ×${s.n}`;
  ctx.font = `900 46px ${SERIF}`; const tw = ctx.measureText(txt).width;
  panel(-tw - 70, -46, tw + 90, 74, 18, 'rgba(40,16,4,.88)', 'rgba(255,174,74,.7)');
  alevIkon(-tw - 40, -9, 34);
  ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = C.ates; ctx.fillText(txt, -10, 6);
  ctx.restore();
}
function citUyari() {
  if (G.durum !== 'dalga') return;
  for (let i = 0; i < 3; i++) {
    const oran = G.cit[i] / G.citMax[i], saldiri = G.canavarlar.some(c => c.cit && c.yol === i);
    if (!(oran < 0.5 || saldiri || G.kirik[i])) continue;
    const k = S3.dunyaEkran(YOL_X[i], 0.2, CIT_Z - 3.4); if (k.z > 1) continue;
    const metin = G.kirik[i] ? 'YIKILDI' : `ÇİT %${Math.round(oran * 100)}`, kritik = G.kirik[i] || oran < 0.3;
    const a = kritik ? 0.75 + Math.sin(V.t * 8) * 0.25 : 0.95;
    ctx.save(); ctx.globalAlpha = a;
    const tw = genislik(metin, 22, 900) + 30, x = k.x - tw / 2, y = Math.min(k.y - 18, 1030);
    panel(x, y, tw, 36, 18, kritik ? 'rgba(150,24,12,.92)' : 'rgba(120,60,10,.9)', kritik ? '#ffb0a0' : '#ffd08a');
    yaz(metin, k.x, y + 26, 22, '#fff', 900, 'center');
    ctx.restore();
  }
}
function fenerEtiketCiz(dt) {
  const fe = V.fenerEtiket; if (!fe) return;
  fe.t += dt; if (fe.t > 6) { V.fenerEtiket = null; return; }
  const f = (G.takipFener || [])[fe.i], k = S3.fenerEkran(fe.i); if (!f || !k || k.z > 1) return;
  const a = Math.min(1, fe.t / 0.3, (6 - fe.t) / 0.6), ad = kisalt(f.ad, 12), tw = genislik(ad, 20, 800) + 24;
  ctx.save(); ctx.globalAlpha = a;
  panel(k.x - tw / 2, k.y - 40, tw, 30, 10, 'rgba(16,58,70,.92)', '#9fe2ec');
  yaz(ad, k.x, k.y - 19, 20, '#e6f8fb', 800, 'center');
  ctx.restore();
}
function ciglikCiz(dt) {
  if (!V.ciglikFlas) return;
  V.ciglikFlas = Math.max(0, V.ciglikFlas - dt * 0.7);
  ctx.fillStyle = `rgba(190,20,20,${V.ciglikFlas * 0.35})`; ctx.fillRect(0, 190, W, 960);
}
// ---- 6c) bantlar: hoş geldin (KATIL yaz), hediye, KATIL çağrısı ----
function katilDugme(cx, cy, size, a = 1) {   // nabız gibi atan [KATIL] rozeti
  const n = 1 + Math.sin(V.t * 7) * 0.07;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(n, n);
  ctx.font = `900 ${size}px ${SANS}`; const tw = ctx.measureText('KATIL').width + size * 0.9, th = size * 1.45;
  ctx.fillStyle = '#ffffff'; rr(-tw / 2, -th / 2, tw, th, th / 2); ctx.fill();
  ctx.fillStyle = '#b5481a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('KATIL', 0, 2);
  ctx.restore(); return tw * n;
}
function seritCiz(ust, dt) {
  if (!V.serit || !V.serit.length || perde()) return ust;
  const o = V.serit[0]; o.t = (o.t || 0) + dt;
  const S = o.tur === 'hediye' || o.tur === 'muhtar' || o.tur === 'ilkav' ? 3.0 : o.tur === 'cta' ? 3.6 : o.tur === 'kombo' ? 2.8 : A.davet.serit;
  if (o.t > S) { V.serit.shift(); return ust; }
  const giris = Math.min(1, o.t / 0.28), e = 1 - Math.pow(1 - giris, 3), cikis = Math.min(1, (S - o.t) / 0.3);
  const x = 40 - (1 - e) * W, w = W - 80, h = 118, y = Math.max(ust + 6, 398);
  ctx.save(); ctx.globalAlpha = cikis;
  if (o.tur === 'davet' || o.tur === 'cta') {
    panel(x, y, w, h, 24, 'rgba(176,70,22,.96)', '#ffd08a');
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(x + 4, y + 4, w - 8, h * 0.42);
    if (o.tur === 'davet') {
      avatar(o, x + 72, y + h / 2, 42, '#fff');
      const ad = `HOŞ GELDİN ${kisalt(o.ad, 14).toLocaleUpperCase('tr-TR')}${o.ek ? ` ve ${o.ek} kişi` : ''}`;
      yaz(ad, x + 132, y + 48, sigdir(ad, w - 160, 32, 900), '#fff', 900);
      if (o.oto) { const s2 = 'Bekçin çitte! Yorum yaz, okun canavara uçsun'; yaz(s2, x + 132, y + 92, sigdir(s2, w - 160, 27, 700), '#ffe7c4', 700, 'left', SANS, 'middle'); ctx.restore(); return y + h + 8; }
      ctx.font = `700 27px ${SANS}`; const w1 = ctx.measureText('Yorumlara ').width;
      yaz('Yorumlara ', x + 132, y + 92, 27, '#ffe7c4', 700, 'left', SANS, 'middle');
      const dw = katilDugme(x + 132 + w1 + 52, y + 91, 26);
      yaz('yaz, köyü koru!', x + 132 + w1 + dw + 18, y + 92, 27, '#ffe7c4', 700, 'left', SANS, 'middle');
    } else {
      const kat = Object.values(G.oyuncular).filter(katilmis).length;
      ctx.font = `900 40px ${SANS}`; const w2 = ctx.measureText(' YAZ, OYUNA GİR!').width, dw = 150;
      const bx = W / 2 - (dw + w2) / 2;
      katilDugme(bx + dw / 2, y + 46, 34);
      yaz(' YAZ, OYUNA GİR!', bx + dw, y + 48, 40, '#fff', 900, 'left', SANS, 'middle');
      yaz(kat ? `Çitte ${kat} bekçi var · sen de gel, köyü koru` : 'İlk bekçi sen ol, köyü koru', W / 2, y + 96, 25, '#ffe7c4', 700, 'center', SANS, 'middle');
    }
  } else if (o.tur === 'takip' || o.tur === 'paylasim' || o.tur === 'muhtar' || o.tur === 'kombo' || o.tur === 'ilkav') {
    const S2 = {
      takip: { zemin: 'rgba(16,58,70,.96)', kenar: '#9fe2ec', renk: '#cfeff4', ust: `${kisalt(o.p.ad, 16)} köye fener astı`, alt: 'Takip için sağ ol · fenerin çitte yanıyor, vuruşlar güçlendi' },
      paylasim: { zemin: 'rgba(26,62,24,.96)', kenar: '#b6e89a', renk: '#dff5d0', ust: `HABERCİ: ${kisalt(o.p.ad, 14)}`, alt: `Köyü haber verdi! ${A.haberciSure} sn bütün bekçiler iki kat hızlı` },
      muhtar: { zemin: 'rgba(42,24,10,.96)', kenar: C.altin, renk: '#f8e2a0', ust: `MUHTAR ${kisalt(o.p.ad, 14).toLocaleUpperCase('tr-TR')}`, alt: `“${o.metin}”` },
      kombo: { zemin: 'rgba(70,26,6,.96)', kenar: '#ffb060', renk: '#ffe0b8', ust: `OK YAĞMURU ×${o.n}`, alt: `${kisalt(o.p.ad, 16)} peş peşe Gül gönderdi, gökten ok yağıyor` },
      ilkav: { zemin: 'rgba(26,62,24,.96)', kenar: '#b6e89a', renk: '#dff5d0', ust: `${kisalt(o.p.ad, 14).toLocaleUpperCase('tr-TR')} İLK CANAVARINI DEVİRDİ!`, alt: o.n > 1 ? `Toplam ${o.n} canavar · yorum yaz, okun büyüsün` : 'Hoş geldin bekçi · yorum yaz, okun büyüsün' },
    }[o.tur];
    panel(x, y, w, h, 24, S2.zemin, S2.kenar);
    avatar(o.p, x + 72, y + h / 2, 42, S2.kenar);
    if (o.tur === 'muhtar') kalpak(x + 72, y + h / 2 - 38, 46);
    yaz(S2.ust, x + 132, y + 48, sigdir(S2.ust, w - 160, o.tur === 'kombo' ? 36 : 30, 900, o.tur === 'kombo' ? SERIF : SANS), o.tur === 'kombo' ? C.ates : o.tur === 'ilkav' ? '#e8ffd8' : '#fff', 900, 'left', o.tur === 'kombo' ? SERIF : SANS);
    yaz(S2.alt, x + 132, y + 92, sigdir(S2.alt, w - 160, 25, 700), S2.renk, 700, 'left', SANS, 'middle');
  } else {
    const p = o.p, buyuk = A.hediyeler.indexOf(o.h) >= 3;
    panel(x, y, w, h, 24, 'rgba(34,20,8,.95)', buyuk ? C.altin : 'rgba(232,192,102,.6)');
    if (buyuk) { ctx.save(); ctx.globalAlpha *= 0.25 + Math.sin(V.t * 6) * 0.1; ctx.strokeStyle = C.altin; ctx.lineWidth = 8; rr(x - 3, y - 3, w + 6, h + 6, 26); ctx.stroke(); ctx.restore(); }
    avatar(p, x + 72, y + h / 2, 42, C.altin);
    yaz(kisalt(p.ad, 16), x + 132, y + 46, sigdir(kisalt(p.ad, 16), w - 330, 30, 900), C.altin, 900);
    hediyeResim(o.h, x + 150, y + 88, 40, o.img);
    const s = `${o.h.ad}${o.adet > 1 ? ' ×' + o.adet : ''} · ${o.h.acik}`;
    yaz(s, x + 176, y + 90, sigdir(s, w - 200, 26, 700), C.krem, 700, 'left', SANS, 'middle');
    yaz(`${o.giftName || o.h.hediye} → ${o.h.ad}`, x + w - 24, y + 46, sigdir(`${o.giftName || o.h.hediye} → ${o.h.ad}`, 300, 22, 700), C.soluk, 700, 'right');
  }
  ctx.restore();
  return y + h + 8;
}

// ---- 7) ipucu şeridi (yorumların hemen üstü) ----
const IPUCU = { y: 1082, h: 58 };
function ipucuSeridi(dt) {
  if (perde() || bossCanavar()) return;
  V.ipucuT += dt;
  const H_ = A.hediyeler;
  const mesajlar = [
    A.giris.otomatik ? [{ t: 'Yorum yaz', r: C.ates }, { t: ', okun canavara uçsun · Beğeni ', r: C.krem }, { t: '= ocağa odun', r: C.ates }]
      : [{ t: 'KATIL', r: C.ates }, { t: ' yaz, çitte yerini al · Beğeni ', r: C.krem }, { t: '= ocağa odun', r: C.ates }],
    ...[[0, 1], [2, 3], [4, 5], [6, 7]].map(([a, b]) => [
      { h: H_[a] }, { t: `${H_[a].hediye} `, r: C.altin }, { t: `→ ${H_[a].ad}     `, r: C.krem },
      { h: H_[b] }, { t: `${H_[b].hediye} `, r: C.altin }, { t: `→ ${H_[b].ad}`, r: C.krem }]),
  ];
  const enIyi = Object.values(G.oyuncular).filter(katilmis).sort((a, b) => (defter(b).oldurme) - (defter(a).oldurme))[0];
  if (enIyi && defter(enIyi).oldurme >= 3) mesajlar.push([{ t: 'Gecenin avcısı: ', r: C.soluk }, { t: kisalt(enIyi.ad, 14), r: C.altin }, { t: ` · ${defter(enIyi).oldurme} canavar`, r: C.krem }]);
  if (G.rekor) mesajlar.push([{ t: 'Köyün rekoru: ', r: C.soluk }, { t: rekorYazi(G.rekor), r: C.altin }]);
  const davetVar = V.davet && V.davet.size > 0;
  const sira = davetVar ? 0 : Math.floor(V.ipucuT / 6) % mesajlar.length, faz = davetVar ? 0.5 : (V.ipucuT % 6) / 6;
  const a = Math.min(1, faz / 0.06, (1 - faz) / 0.06);
  const parca = mesajlar[sira];
  const size = 25;
  let tw = 0; for (const p of parca) tw += p.i || p.h ? 40 : genislik(p.t, size, 700);
  const w = Math.min(W - 24, tw + 56), x = (W - w) / 2, { y, h } = IPUCU;
  const olc = Math.min(1, (W - 80) / tw);
  panel(x, y, w, h, 29, 'rgba(7,10,17,.72)', davetVar && sira === 0 ? `rgba(255,174,74,${0.6 + Math.sin(V.t * 7) * 0.4})` : 'rgba(232,206,160,.18)');
  ctx.save(); ctx.globalAlpha = a;
  if (olc < 1) { ctx.translate(W / 2, y + h / 2); ctx.scale(olc, olc); ctx.translate(-W / 2, -(y + h / 2)); }
  let cx = W / 2 - tw / 2;
  for (const p of parca) {
    if (p.h) { hediyeResim(p.h, cx + 17, y + h / 2, 36); cx += 40; }
    else if (p.i) { hediyeIkon(p.i, cx + 14, y + h / 2, 26); cx += 40; }
    else { yaz(p.t, cx, y + h / 2 + 1, size, p.r, 700, 'left', SANS, 'middle'); cx += genislik(p.t, size, 700); }
  }
  ctx.restore();
}

// ---- 8) büyük kartlar: lobi, bölüm, boss girişi, tören, büyük an, şafak ----
function perde() { return (V.toren && V.toren.length) || !!V.bolum || !!V.bossKart || G.durum === 'safak'; }
function karartma(a) { ctx.fillStyle = `rgba(4,6,12,${0.55 * a})`; ctx.fillRect(0, 0, W, H); }
function ortaYazi(s, cx, y, maxW, size, lh, renk, w = 600, font = SANS) { satirlar(s, maxW, size, w, font).forEach((l, i) => yaz(l, cx, y + i * lh, size, renk, w, 'center', font)); }
function lobi() {
  if (G.durum !== 'toplanma' || V.bolum) return;
  V.lobiY = (V.lobiY ?? 468) + (((V.serit && V.serit.length) ? 528 : 468) - (V.lobiY ?? 468)) * 0.15;
  const x = 60, w = W - 120, y = V.lobiY, h = 540;
  panel(x, y, w, h, 26, 'rgba(8,11,19,.86)');
  const sayfalar = haftalikListe(1).length ? ['kural', 'hediye', 'hafta'] : ['kural', 'hediye'], sayfa = sayfalar[Math.floor(V.t / 9) % sayfalar.length];   // 9 sn'de bir sayfa değişir
  if (sayfa === 'hediye') { lobiHediye(x, y, w, h); return; }
  if (sayfa === 'hafta') { lobiHafta(x, y, w, h); return; }
  yaz('KÖYÜ KORU', W / 2, y + 100, 88, C.krem, 700, 'center', SERIF);
  yaz('Sabaha kadar dayan', W / 2, y + 152, 40, C.ates, 700, 'center', SERIF);
  const lobiAlt = G.rekor ? `Köyün rekoru: ${rekorYazi(G.rekor)}` : 'Canavarlar geliyor. Herkes aynı tarafta.';
  yaz(lobiAlt, W / 2, y + 200, sigdir(lobiAlt, w - 80, 26, 600), G.rekor ? C.altin : C.soluk, 600, 'center');
  const satir = [
    ['KATIL', 'yaz, çitte nöbete gir'], ['Yorum', 'güçlü atış · bilmeceye cevap'], ['Beğeni', 'ocağa odun · ateş harlansın'], ['Hediye', 'köye yardım: ok, tuz, köpek, pehlivan'],
  ];
  satir.forEach(([b, s], i) => { const yy = y + 268 + i * 56; yaz(b, x + 70, yy, 28, C.ates, 800); yaz(s, x + 70 + genislik(b, 28, 800) + 14, yy, 26, C.krem, 600); });
  const kat = Object.values(G.oyuncular).filter(katilmis).length;
  const alt = kat ? `${kat} kişi çitte · gece ${sure(G.geriSayim)} sonra başlıyor` : 'İlk KATIL yazan geceyi başlatır';
  ctx.fillStyle = 'rgba(255,174,74,.14)'; rr(x + 40, y + h - 84, w - 80, 60, 30); ctx.fill();
  yaz(alt, W / 2, y + h - 44, sigdir(alt, w - 120, 28, 800), C.ates, 800, 'center');
  // davet edilenler

}
function haftalikListe(n = 5) {
  const hk = haftaAnahtar();
  return Object.entries(G.kalici || {}).map(([id, k]) => ({ id, ad: k.ad, avatar: k.avatar, puan: Math.round((k.hafta || {})[hk] || 0) }))
    .filter(x => x.puan > 0).sort((a, b) => b.puan - a.puan).slice(0, n);
}
function haftalikSatirlar(list, x, y, w, satirH) {
  list.forEach((k, i) => {
    const yy = y + i * satirH, ilk = i === 0;
    ctx.fillStyle = ilk ? 'rgba(232,192,102,.14)' : 'rgba(255,255,255,.04)'; rr(x, yy, w, satirH - 8, 14); ctx.fill();
    yaz(String(i + 1), x + 26, yy + satirH / 2 + 6, 26, ilk ? C.altin : C.soluk, 900, 'center');
    avatar(k, x + 76, yy + (satirH - 8) / 2, 22, ilk ? C.altin : 'rgba(242,232,213,.7)');
    if (ilk) kalpak(x + 76, yy + (satirH - 8) / 2 - 20, 26);
    yaz(kisalt(k.ad, 16), x + 112, yy + satirH / 2 + 4, sigdir(kisalt(k.ad, 16), w - 260, 26, 800), ilk ? C.altin : C.krem, 800);
    yaz(`${sayiTR(k.puan)} puan`, x + w - 20, yy + satirH / 2 + 4, 22, C.soluk, 700, 'right');
  });
}
function lobiHafta(x, y, w, h) {
  yaz('HAFTANIN BEKÇİLERİ', W / 2, y + 76, sigdir('HAFTANIN BEKÇİLERİ', w - 80, 46, 700, SERIF), C.krem, 700, 'center', SERIF);
  yaz('Her gece nöbet tutan, haftanın tablosuna yazılır', W / 2, y + 116, 22, C.soluk, 600, 'center');
  haftalikSatirlar(haftalikListe(5), x + 36, y + 150, w - 72, 70);
}
function lobiHediye(x, y, w, h) {
  yaz('HEDİYE REHBERİ', W / 2, y + 76, 50, C.krem, 700, 'center', SERIF);
  yaz('Her hediye köye ayrı bir yardım getirir', W / 2, y + 116, 24, C.soluk, 600, 'center');
  const sw = (w - 60) / 2, sh = 80;
  A.hediyeler.forEach((hd, i) => {
    const c = i % 2, r = Math.floor(i / 2), gx = x + 30 + c * sw, gy = y + 138 + r * (sh + 8);
    ctx.fillStyle = 'rgba(255,255,255,.05)'; rr(gx + 4, gy, sw - 8, sh, 16); ctx.fill();
    hediyeResim(hd, gx + 46, gy + sh / 2, 52);
    yaz(hd.hediye, gx + 84, gy + 36, sigdir(hd.hediye, sw - 100, 26, 800), C.altin, 800);
    yaz(hd.ad, gx + 84, gy + 66, sigdir(hd.ad, sw - 100, 22, 700), C.krem, 700);
  });
  yaz('Gelen başka hediyeler de değerine göre köye yardım eder', W / 2, y + h - 22, 20, C.soluk, 600, 'center');
}
function davetSeridi(ust) {
  if (G.durum === 'toplanma' || !V.davet || !V.davet.size || perde()) return ust;
  const list = [...V.davet.values()].slice(-2), s = `Hoş geldin ${list.map(d => kisalt(d.ad, 11)).join(', ')} · KATIL yaz, çite çık`;
  const size = sigdir(s, W - 180, 24, 700), tw = genislik(s, size, 700) + 48, x = (W - tw) / 2;
  panel(x, ust, tw, 46, 23, 'rgba(26,18,8,.82)', 'rgba(232,192,102,.35)');
  yaz(s, W / 2, ust + 24, size, C.altin, 700, 'center', SANS, 'middle');
  return ust + 56;
}
function bolumCiz(dt) {
  const b = V.bolum; if (!b) return;
  b.t += dt; const S = 8; if (b.t > S) { V.bolum = null; return; }
  const a = Math.min(1, b.t / 0.6, (S - b.t) / 0.6);
  ctx.save(); ctx.globalAlpha = a; karartma(1);
  const y = 620;
  yaz(b.saat, W / 2, y, 30, C.ates, 700, 'center');
  ctx.strokeStyle = 'rgba(232,206,160,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W / 2 - 160, y + 26); ctx.lineTo(W / 2 + 160, y + 26); ctx.stroke();
  yaz(b.baslik, W / 2, y + 112, sigdir(b.baslik, W - 120, 76, 700, SERIF), C.krem, 700, 'center', SERIF);
  ortaYazi(b.metin, W / 2, y + 186, W - 180, 30, 44, 'rgba(242,232,213,.88)', 500, SERIF);
  ctx.restore();
}
const BOSS_KART = {
  alkarisi: { baslik: 'AL KARISI GELİYOR', alt: 'Ocağı harlayın: beğeniler onu görünür kılar.' },
  tepegoz: { baslik: 'TEPEGÖZ GELİYOR', alt: 'Tek gözü açıldığında vurun: hasar üç katı.' },
  karakoncolos: { baslik: 'KARAKONCOLOS GELDİ', alt: 'Bilmecesini bilen onu dondurur.' },
};
function bossKartCiz(dt) {
  const b = V.bossKart; if (!b) return;
  b.t += dt; const S = 4.6; if (b.t > S) { V.bossKart = null; return; }
  const a = Math.min(1, b.t / 0.4, (S - b.t) / 0.5), K = BOSS_KART[b.tur];
  ctx.save(); ctx.globalAlpha = a;
  const y = 470, h = 190;
  ctx.fillStyle = 'rgba(20,4,4,.78)'; ctx.fillRect(0, y, W, h);
  ctx.fillStyle = C.kan; ctx.fillRect(0, y, W, 4); ctx.fillRect(0, y + h - 4, W, 4);
  yaz(K.baslik, W / 2, y + 96, sigdir(K.baslik, W - 100, 66, 700, SERIF), C.krem, 700, 'center', SERIF);
  yaz(K.alt, W / 2, y + 148, sigdir(K.alt, W - 120, 28, 600), C.ates, 600, 'center');
  ctx.restore();
}
function torenCiz(dt) {
  if (!V.toren || !V.toren.length || V.bolum) return;
  const o = V.toren[0], T = TOREN[o.tur]; o.t += dt;
  if (o.t > T.sure) { V.toren.shift(); return; }
  const giris = Math.min(1, o.t / 0.45), cikis = o.t > T.sure - 0.5 ? (T.sure - o.t) / 0.5 : 1;
  const a = clamp(Math.min(giris, cikis), 0, 1), olcek = 0.88 + 0.12 * giris;
  const cx = W / 2, cy = 760, w = 940, h = 450;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, cy); ctx.scale(olcek, olcek); ctx.translate(-cx, -cy);
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(0, cy - h / 2 - 30, W, h + 60);
  ctx.fillStyle = T.zemin; rr(cx - w / 2, cy - h / 2, w, h, 26); ctx.fill();
  ctx.save(); rr(cx - w / 2, cy - h / 2, w, h, 26); ctx.clip();
  ctx.translate(cx, cy - 30); ctx.rotate(o.t * 0.35);
  for (let i = 0; i < 16; i++) { ctx.rotate(Math.PI / 8); ctx.fillStyle = i % 2 ? 'rgba(255,215,120,.09)' : 'rgba(255,215,120,.035)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(700, -90); ctx.lineTo(700, 90); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  ctx.strokeStyle = T.kenar; ctx.lineWidth = 5; rr(cx - w / 2, cy - h / 2, w, h, 26); ctx.stroke();
  ctx.lineWidth = 2; rr(cx - w / 2 + 14, cy - h / 2 + 14, w - 28, h - 28, 18); ctx.stroke();
  yaz(T.baslik, cx, cy - h / 2 + 68, sigdir(T.baslik, w - 80, 42, 700, SERIF), T.kenar, 700, 'center', SERIF);
  avatar(o.p, cx, cy - 10, 76, T.kenar);
  if (o.tur === 'muhtar') kalpak(cx, cy - 78, 104);
  const ad = kisalt(o.p.ad, 20);
  yaz(ad, cx, cy + 136, sigdir(ad, w - 80, 66, 700, SERIF), T.isim, 700, 'center', SERIF);
  yaz(T.alt, cx, cy + 184, 26, 'rgba(242,232,213,.85)', 600, 'center');
  ctx.restore();
}
function buyukAnCiz(dt) {
  const b = V.buyukAn; if (!b || perde()) return;
  b.t += dt; const S = 3.4; if (b.t > S) { V.buyukAn = null; return; }
  const a = Math.min(1, b.t / 0.25, (S - b.t) / 0.4), s = 0.9 + 0.1 * Math.min(1, b.t / 0.3);
  ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, 760); ctx.scale(s, s);
  const bs = sigdir(b.baslik, W - 140, 64, 700, SERIF);
  gyaz(b.baslik, 0, 0, bs, b.renk || C.ates, 700, 'center', SERIF);
  gyaz(b.alt, 0, 52, sigdir(b.alt, W - 140, 30, 700), C.krem, 700, 'center');
  ctx.restore();
}
function bossYikildiCiz(dt) {
  const b = V.bossYikildi; if (!b || V.bolum) return;
  b.t += dt; const S = 5; if (b.t > S) { V.bossYikildi = null; return; }
  const a = Math.min(1, b.t / 0.3, (S - b.t) / 0.5);
  ctx.save(); ctx.globalAlpha = a;
  const y = 600, h = 260;
  ctx.fillStyle = 'rgba(8,10,16,.86)'; ctx.fillRect(0, y, W, h); ctx.fillStyle = C.altin; ctx.fillRect(0, y, W, 4); ctx.fillRect(0, y + h - 4, W, 4);
  yaz(`${b.ad.toLocaleUpperCase('tr-TR')} YIKILDI`, W / 2, y + 86, sigdir(`${b.ad} YIKILDI`, W - 100, 60, 700, SERIF), C.krem, 700, 'center', SERIF);
  if (b.p) { avatar(b.p, W / 2 - 150, y + 170, 42, C.altin); yaz('Son vuruş', W / 2 - 92, y + 154, 24, C.soluk, 700); yaz(kisalt(b.p.ad, 16), W / 2 - 92, y + 192, sigdir(kisalt(b.p.ad, 16), 380, 36, 800), C.altin, 800); }
  else yaz('Köy hep birlikte devirdi', W / 2, y + 170, 30, C.altin, 700, 'center');
  ctx.restore();
}
function safakCiz(dt) {
  if (G.durum !== 'safak') return;
  const s = G.sonuc || { evler: G.evler, yildiz: 0 }, dustu = !!s.dustu;
  const t = G.durumT, gec = dustu ? A.kayip.dususBekle : 0;
  if (dustu && t < gec + 0.8) {   // önce canavarların köyü sardığı an + büyük yazı
    const b = Math.min(1, t / 0.3, (gec + 0.8 - t) / 0.5);
    ctx.save(); ctx.globalAlpha = b; ctx.fillStyle = 'rgba(60,0,0,.35)'; ctx.fillRect(0, 190, W, 960);
    gyaz('KÖY DÜŞTÜ', W / 2, 760, 110, '#ff6a50', 700, 'center', SERIF); ctx.restore();
    if (t < gec) return;
  }
  const a = clamp((t - gec) / 1.2, 0, 1);
  ctx.save(); ctx.globalAlpha = a;
  const x = 60, w = W - 120, y = 420, h = 680;
  panel(x, y, w, h, 26, dustu ? 'rgba(24,8,8,.9)' : 'rgba(14,12,16,.86)', dustu ? 'rgba(224,96,74,.55)' : 'rgba(232,192,102,.4)');
  yaz(dustu ? 'KÖY DÜŞTÜ' : 'ŞAFAK SÖKTÜ', W / 2, y + 86, 64, dustu ? '#ff7a62' : C.altin, 700, 'center', SERIF);
  yaz(dustu ? `Canavarlar ${s.dalga}. dalgada köyü sardı` : `${A.evSayisi} evden ${s.evler} tanesi kurtuldu`, W / 2, y + 140, 30, C.krem, 700, 'center');
  if (!dustu) for (let i = 0; i < 3; i++) { const cx = W / 2 - 70 + i * 70, cy = y + 196; ctx.fillStyle = i < s.yildiz ? C.altin : 'rgba(255,255,255,.14)'; ctx.beginPath(); for (let k = 0; k < 10; k++) { const an = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 11 : 26; ctx.lineTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r); } ctx.closePath(); ctx.fill(); }
  else yaz('Rövanşta köyü geri alacağız!', W / 2, y + 204, 30, C.ates, 800, 'center');
  if (G.rekor) {
    const rk = s.yeniRekor ? `YENİ REKOR · ${rekorYazi(G.rekor)}` : `Köyün rekoru: ${rekorYazi(G.rekor)}`;
    yaz(rk, W / 2, y + 246, sigdir(rk, w - 80, 22, 800), s.yeniRekor ? C.altin : C.soluk, 800, 'center');
  }
  // gece defteri
  yaz('GECE DEFTERİ', x + 40, y + 282, 22, C.soluk, 800);
  const list = (V.defter && V.defter.list) || [];
  list.slice(0, 5).forEach((d, i) => {
    const yy = y + 304 + i * 68, p = d.p;
    avatar(p, x + 72, yy + 30, 26, i === 0 ? C.altin : 'rgba(242,232,213,.7)');
    const ra = rutbeAdi(p);
    yaz(`${kisalt(p.ad, 14)} · ${ra}`, x + 112, yy + 24, sigdir(`${kisalt(p.ad, 14)} · ${ra}`, w - 160, 26, 800), i === 0 ? C.altin : C.krem, 800);
    const sat = satirlar(d.satir, w - 160, 21, 600)[0] || '';
    yaz(sat, x + 112, yy + 54, 21, C.soluk, 600);
  });
  if (!list.length) yaz('Bu gece çitte kimse yoktu.', W / 2, y + 340, 26, C.soluk, 600, 'center');
  yaz(`${dustu ? 'Rövanş gecesi' : 'Yeni gece'} ${sure(A.safakSure - t)} sonra`, W / 2, y + h - 30, 24, dustu ? C.ates : C.soluk, 700, 'center');
  ctx.restore();
}
function gerilimCiz() {
  if (!gerilimVar()) return;
  const a = 0.35 + Math.sin(V.t * 4) * 0.15;
  const g = ctx.createRadialGradient(W / 2, H * 0.36, H * 0.25, W / 2, H * 0.36, H * 0.62);
  g.addColorStop(0, 'rgba(160,20,10,0)'); g.addColorStop(1, `rgba(160,20,10,${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 190, W, 960);
}
function guvenliBolge() {
  if (!GUVENLI) return;
  ctx.save();
  ctx.fillStyle = 'rgba(255,0,80,.18)'; ctx.fillRect(0, 0, W, 190);
  ctx.fillStyle = 'rgba(0,160,255,.18)'; ctx.fillRect(0, 1150, W, H - 1150);
  ctx.fillStyle = 'rgba(255,200,0,.22)'; ctx.fillRect(W - 170, 1150, 170, H - 1150);
  ctx.strokeStyle = '#ff2a6a'; ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
  for (const y of [190, 1150]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.setLineDash([]);
  yaz('TikTok başlığı (0-190)', 20, 120, 28, '#fff', 800); yaz('Yorumlar (1150 altı)', 20, 1220, 28, '#fff', 800); yaz('Hediye', W - 150, 1220, 26, '#fff', 800);
  // yorum taklidi
  for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(20, 1290 + i * 78, 620, 64, 32); ctx.fill(); yaz(`izleyici_${i + 1}: örnek yorum satırı`, 44, 1330 + i * 78, 26, '#fff', 600); }
  ctx.restore();
}

function ciz(dt) {
  ctx.clearRect(0, 0, W, H);
  const gr = ctx.createLinearGradient(0, 0, 0, 200); gr.addColorStop(0, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.fillRect(0, 0, W, 200);
  gerilimCiz(); ciglikCiz(dt);
  canBarlari(); citUyari(); fenerEtiketCiz(dt);
  etiketler(dt);
  sayilarCiz(dt);
  ustSerit(); ikinciSira();
  let ust = IKI.y + IKI.h;
  bossBar();
  if (G.durum !== 'toplanma' && G.durum !== 'safak') ust = ortaKart(ust);
  ust = seritCiz(ust, dt);
  bildirimler(Math.max(ust + 6, IKI.y + IKI.h + 14), dt);
  seriCiz(dt);
  lobi(); ipucuSeridi(dt);
  buyukAnCiz(dt); bossYikildiCiz(dt); bossKartCiz(dt); bolumCiz(dt); torenCiz(dt); safakCiz(dt);
  guvenliBolge();
}

// ================= DÖNGÜ =================
let son = performance.now(), saniye = 0;
let hataSay = 0;
function kare(t) {
  requestAnimationFrame(kare);   // önce sıradakini iste: bir hata oyunu dondurmasın
  const dt = clamp((t - son) / 1000, 0, 0.1); son = t; V.t += dt;
  try { kareIc(dt); } catch (e) { if (hataSay++ < 5) console.error('[kare hatası]', e); }
}
function kareIc(dt) {
  if (yuklendi) guncelle(dt);
  saniye += dt;
  if (saniye >= 1) { saniye = 0; koltuklariHesapla(); sahneyeAta(); kaydet(false); durumGonder(); if (G.stat) G.stat.aktifMax = Math.max(G.stat.aktifMax, V.aktif); }
  S3.canavarSenk(G.canavarlar.map(c => ({ id: c.id, tur: c.tur, x: c.x, y: c.y || 0, z: c.z, hiz: c.hiz, cit: c.cit, boss: c.boss, donmus: c.donmus, gorunur: c.gorunur, gozAcik: c.gozAcik, vuruldu: c.vuruldu, seed: c.seed, olcek: c.olcek, atil: c.atil > 0, firlat: c.firlat > 0 })));
  S3.birimSenk(G.birimler);
  S3.pencereler(G.evler);
  { const n = (G.takipFener || []).length; S3.fenerDurum(i => G.fener || i < n); }
  const kz = G.kazik; if (kz !== V.sonKazik) { for (let i = 0; i < 3; i++) S3.kazikGoster(i, kz); V.sonKazik = kz; }
  S3.guncelle(dt, { ates: G.ates / 100, safak: G.durum === 'safak' ? (G.sonuc && G.sonuc.dustu ? 0 : 1) : geceIlerleme() * 0.55, tipi: G.tipiT > 0, citHp: G.cit.map((c, i) => c / G.citMax[i]) });
  ses.guncelle(G.durum === 'safak' && G.sonuc && G.sonuc.dustu ? 'mola' : G.durum, { gerilim: gerilimVar(), boss: !!bossCanavar(), tipi: G.tipiT > 0, ates: G.ates / 100 });
  ciz(dt);
  // gecenin özeti: sonuç kartı tam açılınca bir kez ekran görüntüsü alınır (WebGL tamponu bu karede geçerli)
  if (G.durum === 'safak' && !G.ozetAlindi && G.durumT > (G.sonuc && G.sonuc.dustu ? A.kayip.dususBekle : 0) + 3.2) { G.ozetAlindi = true; ozetKaydet(); }
}
function ozetKaydet() {
  try {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.drawImage(document.getElementById('gl'), 0, 0, W, H); g.drawImage(hud, 0, 0, W, H);
    const veri = c.toDataURL('image/png');
    if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: 'ozetPng', gece: G.gece, gun: G.gun, dustu: !!(G.sonuc && G.sonuc.dustu), veri }));
  } catch (e) { console.error('[özet]', e); }
}
requestAnimationFrame(kare);

// ================= YAYINCI YARDIMCISI (panelde "ŞİMDİ SÖYLE") =================
const GENEL_IPUCU = [
  'Yayına giren herkesin bekçisi kendiliğinden çite çıkıyor, yorum yazanın oku büyüyor!',
  'Rengini seçmek için yorumlara "renk mavi" ya da "renk kırmızı" yazın!',
  'Her 10 beğeni ocaktan bir ateş oku çıkarıyor, beğenileri görmek istiyorum!',
  'Gül ateşli ok, Donut çoban köpeği, El kalpleri pehlivan getiriyor köye!',
  'Takip edenin adıyla çite fener asılıyor, paylaşan Haberci oluyor!',
  'Gecenin birincisi Muhtar oluyor, kalpağı ona!',
];
function yayinciIpucu() {
  const b = bossCanavar();
  if (G.durum === 'toplanma') return { o: 1, m: 'KATIL yazın, gece başlıyor! Renginizi seçmek için "renk mavi" yazın.' };
  if (G.durum === 'safak') return G.sonuc && G.sonuc.dustu ? { o: 3, m: `Köy düştü! ${G.dalga + 1}. dalgaya kadar dayandık. Rövanşta geri alacağız, kalın!` } : { o: 2, m: `Şafak söktü! ${G.evler} ev kurtuldu. Gecenin kahramanlarına teşekkürler!` };
  if (G.kurtarma) return { o: 3, m: `SON EV! Köyü kurtarmak için ${Math.max(0, G.kurtarma.hedef - G.kurtarma.puan)} puan kaldı, ${Math.ceil(G.kurtarma.kalan)} saniye! Beğeni, yorum, her şey sayılıyor!` };
  if (G.evler <= A.kayip.tehlikeEv && G.durum === 'dalga') return { o: 3, m: `Köyde sadece ${G.evler} ev kaldı! Çiti tutun, beğenilerle ocağı harlayın!` };
  if (G.bilmece) { const q = A.bilmeceler[G.bilmece.i]; return { o: 2, m: `Bilmece: ${q.s} Bilen yorumlara yazsın! (Cevap: ${q.g})` }; }
  if (G.oylama) return { o: 2, m: 'Hangi yolu tutalım? 1, 2 ya da 3 yazın!' };
  if (G.sandik && !G.sandik.kazanan) return { o: 2, m: `Hazine sandığı! İlk "${G.sandik.kelime}" yazan kapıyor!` };
  if (G.gorev) return { o: 2, m: `Muhtarın çağrısı: ${Math.max(0, G.gorev.hedef - G.gorev.puan)} ${G.gorev.tur === 'begeni' ? 'beğeni' : 'yorum'} kaldı, ${Math.ceil(G.gorev.kalan)} saniye!` };
  if (b && b.tur === 'alkarisi' && b.gorunur === false) return { o: 3, m: 'Al Karısı görünmez! Ocağı harlamadan vuramıyoruz, beğenileri görmek istiyorum!' };
  if (b && b.tur === 'tepegoz' && b.gozAcik) return { o: 3, m: "Tepegöz'ün gözü açıldı! Şimdi yorum yazın, üç kat vuruyor!" };
  if (b) return { o: 2, m: `${A.bosslar[b.tur].ad} köye geliyor! Hep birlikte vuralım, yorumlar ok oluyor!` };
  if (G.ates < A.ates.sonuk && G.durum === 'dalga') return { o: 2, m: 'Ocak sönüyor! Beğenilerle odun atın, yoksa canavarlar hızlanıyor!' };
  const yeni = Object.values(G.oyuncular).filter(p => p.girisT && now() - p.girisT < 12000).sort((a, b2) => b2.girisT - a.girisT)[0];
  if (yeni) return { o: 1, m: `Hoş geldin ${yeni.ad}! Bekçin çitte, yorum yaz okun büyüsün!` };
  return { o: 0, m: GENEL_IPUCU[Math.floor(Date.now() / 15000) % GENEL_IPUCU.length] };
}

// ================= SUNUCU =================
function durumGonder() {
  if (!ws || ws.readyState !== 1) return;
  const O = G.oyuncular, k = G.koltuk, b = bossCanavar();
  ws.send(JSON.stringify({ type: 'oyunDurum', oyun: 'karakoncolos', durum: G.durum, gece: G.gece, dalga: G.dalga + 1, dalgaN: DALGA_N, sure: Math.round(G.durumT),
    bolum: bolumAdi(), canavar: G.canavarlar.length, kurtarma: G.kurtarma ? `${G.kurtarma.puan}/${G.kurtarma.hedef} · ${Math.ceil(G.kurtarma.kalan)} sn` : null, rekor: G.rekor ? rekorYazi(G.rekor) : null, kuyruk: G.kuyruk.length, boss: b ? { ad: A.bosslar[b.tur].ad, hp: Math.round(b.hp), max: b.max } : null,
    cit: G.cit.map((c, i) => Math.round(c / G.citMax[i] * 100)), evler: G.evler, ates: Math.round(G.ates),
    oyuncu: Object.values(O).filter(katilmis).length, aktif: V.aktif,
    muhtar: k.muhtar ? O[k.muhtar]?.ad : null, heyet: k.heyet.map(id => O[id]?.ad).filter(Boolean),
    ilk5: Object.values(O).filter(katilmis).sort((a, b2) => (b2.sxp || 0) - (a.sxp || 0)).slice(0, 5).map(p => ({ ad: p.ad, xp: Math.round(p.sxp || 0), rutbe: rutbeAdi(p) })),
    anonsSes: ses.trSes() ? ses.trSes().name : null, sureCarpan: G.sureCarpan, begeni: G.begeniToplam, kademe: begeniKademe().ad,
    bilmece: G.bilmece ? A.bilmeceler[G.bilmece.i].s : null, bilmeceCevap: G.bilmece ? A.bilmeceler[G.bilmece.i].c[0] : null,
    yayinci: yayinciIpucu(),
    hediyeAdlari: Object.entries((G.stat && G.stat.hediyeAd) || {}).map(([ad, k]) => `${ad} (${k.coin} jeton) ×${k.n} → ${k.etki}`).slice(0, 12),
    oylama: G.oylama ? G.oylama.oy : null, gorev: G.gorev ? { ad: G.gorev.ad, yuzde: Math.round(G.gorev.puan / G.gorev.hedef * 100), kalan: Math.round(G.gorev.kalan) } : null }));
}
function baglan() {
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws.onopen = () => { V.online = true; ws.send(JSON.stringify({ type: 'oyunHazir', oyun: 'karakoncolos' })); };
  ws.onclose = () => { V.online = false; setTimeout(baglan, 2000); };
  ws.onmessage = (m) => {
    let d; try { d = JSON.parse(m.data); } catch { return; }
    if (d.type === 'kayit') { if (!yuklendi) geriYukle(d.data); }
    else if (d.type === 'event') { if (yuklendi) olay(d); }
    else if (d.type === 'control') kontrol(d);
    else if (d.type === 'viewers') V.izleyici = d.count;
    else if (d.type === 'hediyeListesi' && Array.isArray(d.list)) V.hediyeListesi = d.list;
    else if (d.type === 'ozetKaydedildi') bildir('Gecenin özeti kaydedildi', C.soluk, 3);
  };
}
baglan();
setTimeout(() => { if (!yuklendi) geriYukle(null); }, 2500);
window.addEventListener('pointerdown', () => ses.uyan());
window.kara = { get G() { return G; }, olay, kontrol, S3, V, hediyeTest: (d, ad) => hediyeSeviye(d, ad).ad, ileri: (sn) => { for (let i = 0; i < sn * 10; i++) { guncelle(0.1); } } };
