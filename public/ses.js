// Karakoncolos Gecesi — kodla üretilen telifsiz gece müziği, ortam sesleri ve efektler (özgün)
// Gece: Hüseyni tadında yavaş kaval ezgisi + dem. Davul zurna: beğeni kademesinde coşkulu özgün halay motifi.
// Şafak: Rast tadında aydınlık ezgi.
const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);
// La kararlı dizi (Hüseyni yaklaşımı; Si koma ile hafif pes çalınır): La Si Do Re Mi Fa# Sol La Si Do
const HUS = [0, 2, 3, 5, 7, 9, 10, 12, 14, 15];
const KOK = 57;  // La3
// Sol kararlı Rast yaklaşımı (şafak): Sol La Si Do Re Mi Fa# Sol
const RAST = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];
const KOK_R = 55;
// Özgün ezgi cümleleri (sekizlik; -1 es, 'u' bir önceki notayı uzat)
const GECE_EZGI = [
  [4, 'u', 3, 2, 3, 'u', 'u', -1], [2, 1, 2, 3, 1, 'u', 0, -1],
  [4, 5, 6, 'u', 5, 4, 3, -1], [3, 2, 1, 2, 0, 'u', 'u', -1],
  [7, 'u', 6, 5, 4, 'u', 5, 4], [3, 'u', 2, 1, 0, 'u', 'u', -1],
];
const HALAY = [
  [0, 2, 4, 2, 4, 5, 4, 2], [4, 5, 7, 5, 4, 2, 4, -1],
  [7, 7, 6, 5, 4, 5, 4, 2], [2, 4, 2, 1, 0, -1, 0, -1],
];
const SAFAK_EZGI = [
  [0, 2, 4, 'u', 5, 4, 2, 'u'], [4, 5, 7, 'u', 5, 4, 5, -1],
  [7, 'u', 5, 4, 2, 4, 2, 1], [0, 'u', 'u', -1, 0, 2, 0, -1],
];

export class Ses {
  constructor(A) {
    this.A = A; this.ac = null; this.anonsAcik = A.anons?.acik !== false;
    if ('speechSynthesis' in window) speechSynthesis.getVoices();
    this.sfxAcik = A.ses !== false; this.muzikAcik = A.muzik !== false; this.vol = A.muzikSes ?? 0.4;
    this.adim = 0; this.olcu = 0; this.next = 0;
    this.durum = 'toplanma'; this.davulT = 0; this.gerilim = false; this.boss = false; this.tipi = false; this.ates = 0.5;
    this.uyan();
  }
  uyan() {
    try {
      if (!this.ac) {
        const ac = this.ac = new (window.AudioContext || window.webkitAudioContext)();
        this.comp = ac.createDynamicsCompressor(); this.comp.threshold.value = -16; this.comp.ratio.value = 4; this.comp.connect(ac.destination);
        // basit yankı: gecikme geri beslemesi (kaval için mekân hissi)
        this.yanki = ac.createDelay(1); this.yanki.delayTime.value = 0.33; const fb = ac.createGain(); fb.gain.value = 0.32; const yf = ac.createBiquadFilter(); yf.type = 'lowpass'; yf.frequency.value = 1800;
        this.yanki.connect(yf).connect(fb).connect(this.yanki); const yg = ac.createGain(); yg.gain.value = 0.5; yf.connect(yg).connect(this.comp);
        this.muzik = ac.createGain(); this.muzik.gain.value = this.muzikAcik ? this.vol : 0; this.muzik.connect(this.comp);
        this.kavalYol = ac.createGain(); this.kavalYol.gain.value = 1; this.kavalYol.connect(this.muzik); this.kavalYol.connect(this.yanki);
        this.efekt = ac.createGain(); this.efekt.gain.value = 0.9; this.efekt.connect(this.comp);
        const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.gurultu = b;
        this.next = ac.currentTime + 0.1;
        setInterval(() => this.zamanla(), 25);
      }
      if (this.ac.state === 'suspended') this.ac.resume().catch(() => {});
    } catch {}
  }
  muzikAc(b) { this.muzikAcik = b; this.dosyaGuncelle(); }
  // ---- Sesli anons (Windows/Chrome Türkçe sesi varsa) ----
  trSes() {
    if (!('speechSynthesis' in window)) return null;
    const vs = speechSynthesis.getVoices();
    return vs.find(v => /^tr(-|_|$)/i.test(v.lang)) || null;
  }
  anonsAc(b) { this.anonsAcik = b; if (!b && 'speechSynthesis' in window) speechSynthesis.cancel(); }
  anons(metin, oncelik = false) {
    if (this.anonsAcik === false || !metin) return;
    const v = this.trSes(); if (!v) return;
    const simdi = performance.now(), bekle = (this.A.anons?.aralik ?? 4) * 1000;
    if (oncelik) { speechSynthesis.cancel(); this._konusuyor = false; this._bekleyen = null; this._anlatici = simdi; }
    else if (this._anlatici && simdi - this._anlatici < 9000) { this._bekleyen = metin; this._bekleyenZamanla(); return; }
    else if (this._konusuyor || simdi - (this._anonsT || 0) < bekle) { this._bekleyen = metin; this._bekleyenZamanla(); return; }
    this._anonsT = simdi;
    const u = new SpeechSynthesisUtterance(metin);
    u.voice = v; u.lang = v.lang; u.rate = oncelik ? 0.9 : 1.02; u.pitch = oncelik ? 0.8 : 0.95; u.volume = 1;
    u.onstart = () => { this._konusuyor = true; };
    u.onend = u.onerror = () => { this._konusuyor = false; };
    speechSynthesis.speak(u);
  }
  _bekleyenZamanla() {
    if (this._bekleTimer) return;
    this._bekleTimer = setTimeout(() => { this._bekleTimer = null; const m = this._bekleyen; this._bekleyen = null; if (m) this.anons(m); }, 1500);
  }
  // Kendi lisanslı kaydın: public/muzik/gece.mp3 varsa sentez müzik yerine o çalar
  dosyaDene() {
    if (this._dosyaDenendi) return; this._dosyaDenendi = true;
    fetch('muzik/gece.mp3', { method: 'HEAD' }).then(r => {
      if (!r.ok) return;
      const a = this.kayit = new Audio('muzik/gece.mp3'); a.loop = true; a.volume = this.vol; this.dosyaGuncelle();
    }).catch(() => {});
  }
  dosyaGuncelle() { if (!this.kayit) return; this.kayit.volume = this.vol; if (this.muzikAcik) this.kayit.play().catch(() => {}); else this.kayit.pause(); }
  seviye(v) { this.vol = Math.max(0, Math.min(1, v || 0)); this.dosyaGuncelle(); }
  davulZurna(sn = 20) { this.davulT = sn; }
  // durum: 'toplanma' | 'dalga' | 'mola' | 'safak'
  guncelle(durum, ek = {}) {
    this.durum = durum; this.gerilim = !!ek.gerilim; this.boss = !!ek.boss; this.tipi = !!ek.tipi; this.ates = ek.ates ?? 0.5;
    this.dosyaDene(); this.ortamGuncelle();
  }

  // ---- Ortam ----
  ortamKur() {
    if (this.ortam || !this.ac) return;
    const ac = this.ac, cik = ac.createGain(); cik.gain.value = this.A.ortamSes ?? 0.25; cik.connect(this.comp);
    const katman = (tip, f, q = 0.7) => { const n = ac.createBufferSource(); n.buffer = this.gurultu; n.loop = true; const fl = ac.createBiquadFilter(); fl.type = tip; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); g.gain.value = 0; n.connect(fl).connect(g).connect(cik); n.start(); return { g, fl }; };
    this.ortam = { cik, ruzgar: katman('bandpass', 380, 0.8), ugultu: katman('lowpass', 160), ates: katman('bandpass', 900, 0.5), sonOlay: 0 };
  }
  ortamGuncelle() {
    if (!this.ac || this.ac.state !== 'running') return;
    this.ortamKur(); const o = this.ortam, t = this.ac.currentTime;
    const hedef = (g, v) => g.gain.setTargetAtTime(v, t, 0.8);
    const ruz = (this.tipi ? 0.75 : 0.32) + Math.sin(t * 0.17) * 0.14 + Math.sin(t * 0.41) * 0.06;
    hedef(o.ruzgar.g, this.durum === 'safak' ? ruz * 0.4 : ruz); o.ruzgar.fl.frequency.setTargetAtTime(this.tipi ? 620 + Math.sin(t * 0.7) * 200 : 380 + Math.sin(t * 0.3) * 80, t, 0.6);
    hedef(o.ugultu.g, this.durum === 'dalga' ? 0.28 : 0.12);
    hedef(o.ates.g, 0.04 + this.ates * 0.08);
    if (t - o.sonOlay < 0.05) return; o.sonOlay = t;
    const r = Math.random();
    if (r < 0.15 + this.ates * 0.35) this.citirti(t);
    if (this.durum !== 'safak' && r > 0.996) this.baykus(t);
    if (this.durum === 'dalga' && r < 0.006) this.hirilti(t);
  }
  citirti(t) { this.gur(t, 0.012, 0.18 + Math.random() * 0.25, 'highpass', 2600, this.ortam.cik); }
  baykus(t) { const g = this.ortam.cik; this.osc('sine', 420, t, 0.32, 0.12, g, { kay: 360, a: 0.06 }); this.osc('sine', 410, t + 0.5, 0.55, 0.1, g, { kay: 330, a: 0.08 }); }
  hirilti(t) { const g = this.ortam.cik; this.osc('sawtooth', 70 + Math.random() * 30, t, 1.4, 0.18, g, { kay: 45, filtre: 'lowpass', ff: 260, a: 0.3 }); this.gur(t, 1.2, 0.12, 'lowpass', 300, g); }

  // ---- temel sesler ----
  env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  osc(type, f, t, dur, peak, hedef, opt = {}) {
    const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (opt.kay) o.frequency.exponentialRampToValueAtTime(opt.kay, t + dur);
    let son = o;
    if (opt.filtre) { const fl = ac.createBiquadFilter(); fl.type = opt.filtre; fl.frequency.value = opt.ff; fl.Q.value = opt.q || 1; o.connect(fl); son = fl; }
    if (opt.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = opt.vibHiz || 5.2; lg.gain.value = f * (opt.vibDer || 0.012); l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
    this.env(g, t, opt.a ?? 0.005, peak, dur); son.connect(g).connect(hedef); o.start(t); o.stop(t + dur + 0.05);
  }
  gur(t, dur, peak, tip, f, hedef, q = 1) {
    const ac = this.ac, n = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    n.buffer = this.gurultu; fl.type = tip; fl.frequency.value = f; fl.Q.value = q; this.env(g, t, 0.002, peak, dur);
    n.connect(fl).connect(g).connect(hedef); n.start(t, Math.random() * 0.5); n.stop(t + dur + 0.02);
  }
  // kaval: yumuşak üçgen + nefes gürültüsü + vibrato
  kaval(m, t, dur, v = 1) {
    const f = mf(m) * (m % 12 === 11 ? Math.pow(2, -0.3 / 12) : 1);   // Si koma
    this.osc('triangle', f, t, dur, 0.12 * v, this.kavalYol, { a: 0.09, vib: true, vibHiz: 4.6, vibDer: 0.008 });
    this.osc('sine', f * 2, t, dur, 0.025 * v, this.kavalYol, { a: 0.12 });
    this.gur(t, Math.min(dur, 0.25), 0.03 * v, 'bandpass', f * 2.5, this.kavalYol, 3);
  }
  zurna(m, t, dur, v = 1) {
    const f = mf(m);
    this.osc('sawtooth', f, t, dur, 0.08 * v, this.muzik, { filtre: 'bandpass', ff: 1500, q: 1.3, vib: true, a: 0.02 });
    this.osc('square', f, t, dur, 0.03 * v, this.muzik, { filtre: 'lowpass', ff: 2600, a: 0.02 });
  }
  dem(t, dur, m = KOK - 12) { this.osc('sawtooth', mf(m), t, dur, 0.035, this.muzik, { filtre: 'lowpass', ff: 260, a: 0.8 }); this.osc('sine', mf(m + 7), t, dur, 0.02, this.muzik, { a: 1 }); }
  kos(t, v = 1) { this.osc('sine', 68, t, 0.9, 0.85 * v, this.muzik, { kay: 36 }); this.gur(t, 0.3, 0.22 * v, 'lowpass', 220, this.muzik); }
  dum(t, v = 1) { this.osc('sine', 105, t, 0.35, 0.55 * v, this.muzik, { kay: 52 }); this.gur(t, 0.12, 0.14 * v, 'lowpass', 600, this.muzik); }
  tek(t, v = 1) { this.gur(t, 0.06, 0.26 * v, 'bandpass', 2300, this.muzik, 2); }
  nabiz(t, v = 1) { this.osc('sine', 58, t, 0.28, 0.5 * v, this.muzik, { kay: 40 }); }

  // ---- zamanlayıcı ----
  zamanla() {
    const ac = this.ac; if (!ac || ac.state !== 'running') return;
    const now = ac.currentTime;
    this.muzik.gain.setTargetAtTime(this.muzikAcik ? this.vol * (this._konusuyor ? 0.35 : 1) : 0, now, 0.25);
    if (this.davulT > 0) this.davulT -= 0.025;
    if (this.next < now - 0.3) this.next = now + 0.05;
    const dav = this.davulT > 0;
    const bpm = dav ? 128 : this.durum === 'safak' ? 84 : this.boss || this.gerilim ? 92 : this.durum === 'dalga' ? 72 : 64;
    const sd = 60 / bpm / 4;
    while (this.next < now + 0.12) {
      if (this.muzikAcik && (!this.kayit || dav)) { try { this.calAdim(this.adim, this.next, sd, dav); } catch {} }
      this.next += sd; this.adim = (this.adim + 1) % 16; if (this.adim === 0) this.olcu++;
    }
  }
  calAdim(s, t, sd, dav) {
    if (dav) {   // davul zurna: düm-tek halay
      if (s === 0 || s === 6 || s === 8) this.kos(t, 1);
      if (s === 4 || s === 12 || s === 14) this.tek(t, 1);
      if (s % 2 === 0) { const ez = HALAY[this.olcu % HALAY.length], d = ez[s / 2]; if (d >= 0) { this.zurna(KOK + 12 + HUS[d], t, sd * 1.8, 1); this.zurna(KOK + HUS[d], t, sd * 1.8, 0.45); } }
      return;
    }
    const d = this.durum;
    if (s === 0 && this.olcu % 2 === 0) this.dem(t, sd * 32, d === 'safak' ? KOK_R - 12 : KOK - 12);
    // dalgada kalp atışı gibi nabız; boss/gerilimde sıklaşır
    if (d === 'dalga') {
      if (s === 0 || s === 3) this.nabiz(t, s === 0 ? 0.9 : 0.6);
      if ((this.boss || this.gerilim) && (s === 8 || s === 11)) this.nabiz(t, s === 8 ? 0.9 : 0.6);
      if (this.boss && s % 4 === 2) this.tek(t, 0.35);
    }
    if (d === 'safak' && (s === 0 || s === 8)) this.dum(t, 0.6);
    // ezgi: gece kavalı (dalgada seyrek), şafakta Rast
    const ezgiler = d === 'safak' ? SAFAK_EZGI : GECE_EZGI;
    const seyrek = d === 'dalga' && !this.boss ? this.olcu % 4 >= 2 : d === 'toplanma' ? this.olcu % 2 === 1 : false;
    if (s % 2 === 0 && !seyrek) {
      const ez = ezgiler[this.olcu % ezgiler.length], n = ez[s / 2];
      if (typeof n === 'number' && n >= 0) {
        let uz = 1; for (let k = s / 2 + 1; k < 8 && ez[k] === 'u'; k++) uz++;
        const dizi = d === 'safak' ? RAST : HUS, kok = d === 'safak' ? KOK_R + 12 : KOK + 12;
        this.kaval(kok + dizi[n], t, sd * 2 * uz * 0.95, this.boss ? 0.8 : 1);
      }
    }
  }

  // ---- efektler ----
  hazir() { return this.ac && this.ac.state === 'running' && this.sfxAcik; }
  katil() { if (!this.hazir()) return; const t = this.ac.currentTime; this.osc('triangle', 660, t, 0.12, 0.12, this.efekt); this.gur(t, 0.05, 0.1, 'bandpass', 2400, this.efekt, 2); }
  hediye(l = 0) { if (!this.hazir()) return; const t = this.ac.currentTime; [0, 3, 7, 12, 15].slice(0, 2 + Math.min(3, l)).forEach((d, i) => this.osc('triangle', mf(69 + d), t + i * 0.07, 0.35, 0.12, this.efekt)); }
  rutbe() { if (!this.hazir()) return; const t = this.ac.currentTime; [0, 3, 7].forEach((d, i) => this.osc('triangle', mf(64 + HUS[d % HUS.length]), t + i * 0.1, 0.3, 0.12, this.efekt)); }
  fanfar() { if (!this.hazir()) return; const t = this.ac.currentTime; [0, 2, 4, 7].forEach((d, i) => this.zurnaEf(KOK + 12 + HUS[d], t + i * 0.16, 0.4)); this.kos(t, 1); }
  zurnaEf(m, t, dur) { this.osc('sawtooth', mf(m), t, dur, 0.08, this.efekt, { filtre: 'bandpass', ff: 1600, vib: true, a: 0.03 }); }
  basari() { if (!this.hazir()) return; const t = this.ac.currentTime; this.osc('triangle', mf(72), t, 0.2, 0.15, this.efekt); this.osc('triangle', mf(79), t + 0.12, 0.35, 0.15, this.efekt); }
  basarisiz() { if (!this.hazir()) return; const t = this.ac.currentTime; this.osc('triangle', mf(69), t, 0.25, 0.13, this.efekt); this.osc('triangle', mf(63), t + 0.16, 0.45, 0.13, this.efekt); }
  vurus(guc = 1) { if (!this.hazir()) return; const t = this.ac.currentTime; this.osc('sine', 160, t, 0.12, 0.12 * guc, this.efekt, { kay: 80 }); this.gur(t, 0.07, 0.08 * guc, 'bandpass', 1200, this.efekt, 1.5); }
  ok() { if (!this.hazir()) return; const t = this.ac.currentTime; this.gur(t, 0.3, 0.12, 'bandpass', 3000, this.efekt, 4); }
  olum(buyuk) { if (!this.hazir()) return; const t = this.ac.currentTime; this.gur(t, buyuk ? 1.4 : 0.45, buyuk ? 0.45 : 0.14, 'lowpass', buyuk ? 500 : 1400, this.efekt); this.osc('sine', buyuk ? 90 : 220, t, buyuk ? 1.2 : 0.3, buyuk ? 0.5 : 0.08, this.efekt, { kay: buyuk ? 30 : 90 }); }
  kukreme() { if (!this.hazir()) return; const t = this.ac.currentTime; this.osc('sawtooth', 95, t, 1.8, 0.35, this.efekt, { kay: 48, filtre: 'lowpass', ff: 520, a: 0.15, vib: true, vibHiz: 9, vibDer: 0.05 }); this.gur(t, 1.6, 0.3, 'lowpass', 420, this.efekt); }
  kaya() { if (!this.hazir()) return; const t = this.ac.currentTime; this.osc('sine', 60, t, 1, 0.7, this.efekt, { kay: 30 }); this.gur(t, 0.9, 0.5, 'lowpass', 700, this.efekt); }
  tuz() { if (!this.hazir()) return; const t = this.ac.currentTime; for (let i = 0; i < 6; i++) this.osc('sine', 2400 + Math.random() * 1600, t + i * 0.04, 0.25, 0.04, this.efekt); this.gur(t, 0.4, 0.1, 'highpass', 5000, this.efekt); }
  yildiz() { if (!this.hazir()) return; const t = this.ac.currentTime; [0, 4, 7, 12, 16, 19].forEach((d, i) => this.osc('sine', mf(72 + d), t + i * 0.06, 1.4, 0.09, this.efekt)); this.gur(t, 1.2, 0.2, 'highpass', 3000, this.efekt); }
  havlama() { if (!this.hazir()) return; const t = this.ac.currentTime; for (const d of [0, 0.22]) this.osc('sawtooth', 380, t + d, 0.12, 0.14, this.efekt, { kay: 220, filtre: 'bandpass', ff: 900, q: 2 }); }
  donma() { if (!this.hazir()) return; const t = this.ac.currentTime; for (let i = 0; i < 8; i++) this.osc('sine', 1800 + i * 240, t + i * 0.03, 0.6, 0.05, this.efekt); }
}
