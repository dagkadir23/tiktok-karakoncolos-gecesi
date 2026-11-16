// İstanbul'un Fethi — kodla üretilen mehter tarzı müzik ve efektler (telifsiz, özgün)
// Hicaz dizisi (Re): Re Mi♭ Fa♯ Sol La Si♭ Do Re
const HICAZ = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16];
const KOK = 62; // Re4
const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);
// Özgün ezgi parçaları (sekizlik notalar; -1 = es)
const MOTIF = [
  [0, 1, 2, 3, 4, -1, 4, -1],
  [4, 4, 5, 4, 3, 2, 1, 0],
  [7, 6, 5, 4, 5, 4, 3, 2],
  [2, 1, 0, -1, 0, -1, -1, -1],
  [4, 5, 7, 5, 4, 3, 4, -1],
  [3, 2, 3, 4, 2, 1, 0, -1],
];
const CUMLE = [0, 1, 2, 3, 4, 1, 5, 3];
// Ceddin Deden (Muallim İsmail Hakkı Bey, ö. 1927 — beste kamu malı). Re kararlı yazımdan; [nota (MIDI), sekizlik süre], -1 = es.
// Re=62 Mi=64 Fa=65 Sol=67 La=69 Si♭=70 Do=72; Mi koma ile hafif pes çalınır.
const R = 62, Mi = 64, F = 65, Sl = 67, L = 69, Sb = 70, D5 = 72, D4 = 60;
const CEDDIN = [
  [R, 1], [L, 2], [L, 1], [L, 3], [-1, 1],          // Ceddin deden
  [Sl, 1], [L, 1], [Sb, 1], [D5, 1], [L, 2], [-1, 2], // neslin baban
  [R, 1], [L, 2], [L, 1], [L, 3], [-1, 1],
  [Sl, 1], [L, 1], [Sb, 1], [D5, 1], [L, 2], [-1, 2],
  [Sb, 2], [Sl, 2], [L, 2], [F, 2],                  // hep kahraman
  [Sb, 2], [L, 2], [Sl, 2], [Sl, 2],                 // Türk milleti
  [Sb, 2], [L, 2], [Sl, 2], [Sl, 2],                 // orduları
  [L, 1], [F, 1], [Mi, 1], [R, 3], [Sl, 2],          // pek çok zaman
  [Sl, 1], [F, 1], [Sl, 1], [Mi, 2], [D4, 3],
  [R, 1], [Mi, 1], [F, 1], [Mi, 1], [R, 4],
  [Sb, 2], [L, 2], [Sl, 2], [Sl, 2],
  [L, 1], [F, 1], [Mi, 1], [R, 3], [Sl, 2],
  [Sl, 1], [F, 1], [Sl, 1], [Mi, 2], [D4, 3],
  [R, 1], [Mi, 1], [F, 1], [Mi, 1], [R, 4],
];
const MARS_ASAMA = new Set(['yuruyus', 'hucum', 'fetih']);
const TEMPO = { toplanma: 84, yuruyus: 98, ordugah: 70, kusatma: 90, halic: 100, hucum: 122, ulubatli: 60, fetih: 104 };

export class Ses {
  constructor(A) {
    this.A = A; this.ac = null; this.anonsAcik = A.anons?.acik !== false;
    if ('speechSynthesis' in window) speechSynthesis.getVoices();   // sesleri erken yükle this.sfxAcik = A.ses !== false; this.muzikAcik = A.muzik !== false; this.vol = A.muzikSes ?? 0.4;
    this.adim = 0; this.olcu = 0; this.next = 0; this.marsI = 0; this.marsKalan = 0; this.asamaAdi = 'toplanma'; this.mehterAktif = false; this.gece = 0;
    this.uyan();
  }
  uyan() {
    try {
      if (!this.ac) {
        const ac = this.ac = new (window.AudioContext || window.webkitAudioContext)();
        this.comp = ac.createDynamicsCompressor(); this.comp.threshold.value = -16; this.comp.ratio.value = 4; this.comp.connect(ac.destination);
        this.muzik = ac.createGain(); this.muzik.gain.value = this.muzikAcik ? this.vol : 0; this.muzik.connect(this.comp);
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
    const v = this.trSes(); if (!v) return;          // Türkçe ses yoksa yanlış telaffuzla okumaktansa susar
    const simdi = performance.now(), bekle = (this.A.anons?.aralik ?? 4) * 1000;
    if (oncelik) { speechSynthesis.cancel(); this._konusuyor = false; this._bekleyen = null; this._anlatici = simdi; }
    else if (this._anlatici && simdi - this._anlatici < 9000) { this._bekleyen = metin; this._bekleyenZamanla(); return; }   // anlatıcı konuşurken bekle
    else if (this._konusuyor || simdi - (this._anonsT || 0) < bekle) { this._bekleyen = metin; this._bekleyenZamanla(); return; }
    this._anonsT = simdi;
    const u = new SpeechSynthesisUtterance(metin);
    u.voice = v; u.lang = v.lang; u.rate = oncelik ? 0.92 : 1.02; u.pitch = oncelik ? 0.85 : 0.95; u.volume = 1;
    u.onstart = () => { this._konusuyor = true; };
    u.onend = u.onerror = () => { this._konusuyor = false; };
    speechSynthesis.speak(u);
  }
  _bekleyenZamanla() {
    if (this._bekleTimer) return;
    this._bekleTimer = setTimeout(() => { this._bekleTimer = null; const m = this._bekleyen; this._bekleyen = null; if (m) this.anons(m); }, 1500);
  }
  // Kendi lisanslı kaydın: public/muzik/mehter.mp3 varsa sentez müzik yerine o çalar
  dosyaDene() {
    if (this._dosyaDenendi) return; this._dosyaDenendi = true;
    fetch('muzik/mehter.mp3', { method: 'HEAD' }).then(r => {
      if (!r.ok) return;
      const a = this.kayit = new Audio('muzik/mehter.mp3'); a.loop = true; a.volume = this.vol; this.dosyaGuncelle();
    }).catch(() => {});
  }
  dosyaGuncelle() { if (!this.kayit) return; this.kayit.volume = this.vol; if (this.muzikAcik) this.kayit.play().catch(() => {}); else this.kayit.pause(); }
  seviye(v) { this.vol = Math.max(0, Math.min(1, v || 0)); this.dosyaGuncelle(); }
  asama(ad) { if (ad !== this.asamaAdi) { this.marsI = 0; this.marsKalan = 0; } this.asamaAdi = ad; this.dosyaDene(); }
  mehter(on) { this.mehterAktif = on; if (on) this.kos(this.ac ? this.ac.currentTime : 0, 1.2); }
  guncelle(asama, mehter, gece, ek = {}) { this.asamaAdi = asama; this.mehterAktif = mehter; this.gece = gece; this.konak = !!ek.konak; this.yagmurVar = !!ek.yagmur; this.gerilim = !!ek.gerilim; this.ortamGuncelle(); }
  // ---- Ortam sesleri: sürekli gürültü katmanları + rastgele olaylar ----
  ortamKur() {
    if (this.ortam || !this.ac) return;
    const ac = this.ac, cik = ac.createGain(); cik.gain.value = this.A.ortamSes ?? 0.22; cik.connect(this.comp);
    const katman = (tip, f, q = 0.7) => { const n = ac.createBufferSource(); n.buffer = this.gurultu; n.loop = true; const fl = ac.createBiquadFilter(); fl.type = tip; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); g.gain.value = 0; n.connect(fl).connect(g).connect(cik); n.start(); return g; };
    this.ortam = { cik, ruzgar: katman('bandpass', 420, 0.6), kalabalik: katman('lowpass', 700), deniz: katman('lowpass', 260), yagmur: katman('highpass', 3200), sonOlay: 0 };
  }
  ortamGuncelle() {
    if (!this.ac || this.ac.state !== 'running') return;
    this.ortamKur(); const o = this.ortam, t = this.ac.currentTime, a = this.asamaAdi;
    const hedef = (g, v) => g.gain.setTargetAtTime(v, t, 0.8);
    const ruz = 0.35 + Math.sin(t * 0.13) * 0.15;
    hedef(o.ruzgar, a === 'halic' || this.konak ? ruz * 0.7 : ruz);
    hedef(o.kalabalik, a === 'yuruyus' && !this.konak ? 0.35 : a === 'kusatma' || a === 'hucum' ? 0.5 : a === 'fetih' ? 0.7 : 0.18);
    hedef(o.deniz, a === 'halic' ? 0.6 + Math.sin(t * 0.4) * 0.25 : a === 'kusatma' ? 0.12 : 0);
    hedef(o.yagmur, this.yagmurVar ? 0.55 : 0);
    if (t - o.sonOlay < 0.05) return; o.sonOlay = t;
    const r = Math.random();
    if (a === 'yuruyus' && !this.konak) { if (r < 0.5) this.nal(t); }                        // at nalları
    if (this.konak) { if (r < 0.25) this.citirti(t); if (r > 0.93) this.cirCir(t); }       // ateş + cırcır
    if (a === 'kusatma' && r < 0.012) this.uzakTop(t);                                       // uzak top gürlemesi
    if (a === 'hucum' && r < 0.03) this.uzakTop(t);
  }
  nal(t) { const g = this.ortam.cik; this.gur(t, 0.03, 0.12, 'bandpass', 900 + Math.random() * 500, g, 3); }
  citirti(t) { const g = this.ortam.cik; this.gur(t, 0.015, 0.2 + Math.random() * 0.2, 'highpass', 2500, g); }
  cirCir(t) { const g = this.ortam.cik; for (let i = 0; i < 3; i++) this.osc('sine', 4300 + Math.random() * 300, t + i * 0.07, 0.04, 0.03, g); }
  uzakTop(t) { const g = this.ortam.cik; this.osc('sine', 55, t, 1.4, 0.5, g, { kay: 30 }); this.gur(t, 1.2, 0.25, 'lowpass', 300, g); }

  // ---- temel sesler ----
  env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  osc(type, f, t, dur, peak, hedef, opt = {}) {
    const ac = this.ac, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
    if (opt.kay) o.frequency.exponentialRampToValueAtTime(opt.kay, t + dur);
    let son = o;
    if (opt.filtre) { const fl = ac.createBiquadFilter(); fl.type = opt.filtre; fl.frequency.value = opt.ff; fl.Q.value = opt.q || 1; o.connect(fl); son = fl; }
    if (opt.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.5; lg.gain.value = f * 0.012; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
    this.env(g, t, opt.a ?? 0.005, peak, dur); son.connect(g).connect(hedef); o.start(t); o.stop(t + dur + 0.05);
  }
  gur(t, dur, peak, tip, f, hedef, q = 1) {
    const ac = this.ac, n = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    n.buffer = this.gurultu; fl.type = tip; fl.frequency.value = f; fl.Q.value = q; this.env(g, t, 0.002, peak, dur);
    n.connect(fl).connect(g).connect(hedef); n.start(t, Math.random() * 0.5); n.stop(t + dur + 0.02);
  }
  kos(t, v = 1) { if (!this.ac) return; this.osc('sine', 70, t, 0.9, 0.9 * v, this.muzik, { kay: 38 }); this.gur(t, 0.3, 0.25 * v, 'lowpass', 220, this.muzik); }
  dum(t, v = 1) { this.osc('sine', 110, t, 0.35, 0.6 * v, this.muzik, { kay: 55 }); this.gur(t, 0.12, 0.15 * v, 'lowpass', 600, this.muzik); }
  tek(t, v = 1) { this.gur(t, 0.06, 0.28 * v, 'bandpass', 2400, this.muzik, 2); }
  zil(t, v = 1) { this.gur(t, 0.5, 0.11 * v, 'highpass', 6500, this.muzik); }
  zurna(m, t, dur, v = 1) {
    const f = mf(m) * (m % 12 === 4 ? Math.pow(2, -0.25 / 12) : 1);   // Mi koma ile
    this.osc('sawtooth', f, t, dur, 0.09 * v, this.muzik, { filtre: 'bandpass', ff: 1400, q: 1.4, vib: true, a: 0.03 });
    this.osc('square', f, t, dur, 0.035 * v, this.muzik, { filtre: 'lowpass', ff: 2600, a: 0.03 });
  }
  dem(t, dur) { this.osc('sawtooth', mf(KOK - 24), t, dur, 0.05, this.muzik, { filtre: 'lowpass', ff: 320, a: 0.4 }); }

  // ---- zamanlayıcı ----
  zamanla() {
    const ac = this.ac; if (!ac || ac.state !== 'running') return;
    const now = ac.currentTime;
    this.muzik.gain.setTargetAtTime(this.muzikAcik ? this.vol * (this.gece ? 0.75 : 1) * (this._konusuyor ? 0.35 : 1) : 0, now, 0.25);
    if (this.next < now - 0.3) this.next = now + 0.05;
    const bpm = (TEMPO[this.asamaAdi === 'yuruyus' && this.gece > 0.5 ? 'ordugah' : this.asamaAdi] || 90) * (this.gerilim ? 1.12 : 1), sd = 60 / bpm / 4;     // onaltılık
    while (this.next < now + 0.12) {
      if (this.muzikAcik && !this.kayit) { try { this.calAdim(this.adim, this.next, sd); } catch {} }
      this.next += sd; this.adim = (this.adim + 1) % 16; if (this.adim === 0) this.olcu++;
    }
  }
  calAdim(s, t, sd) {
    const a = this.asamaAdi === 'yuruyus' && this.gece > 0.5 ? 'ordugah' : this.asamaAdi, m = this.mehterAktif;
    const yogun = a === 'hucum' || m ? 3 : a === 'kusatma' || a === 'halic' || a === 'yuruyus' || a === 'fetih' ? 2 : a === 'ulubatli' ? 0 : 1;
    if (s === 0 && this.olcu % 2 === 0) this.dem(t, sd * 32);
    if (a === 'ulubatli') { if (s % 2 === 0) this.dum(t, 0.4 + (this.olcu % 4) * 0.15); return; }   // davul gürlemesi
    // davullar: düm-tek
    if (s === 0) this.kos(t, yogun >= 2 ? 1 : 0.6);
    if (s === 0 || s === 8 || (yogun >= 3 && (s === 6 || s === 14))) this.dum(t, yogun >= 2 ? 1 : 0.6);
    if (s === 4 || s === 12 || (yogun >= 2 && (s === 10 || s === 15)) || (this.gerilim && s % 2 === 1)) this.tek(t, yogun >= 2 ? 1 : 0.5);
    if (this.gerilim && (s === 2 || s === 10)) this.dum(t, 0.8);
    if (yogun >= 2 && s % 4 === 2) this.zil(t, yogun >= 3 ? 1 : 0.6);
    // Marş: Ceddin Deden (yürüyüş, hücum, fetih ve Mehter çalarken)
    if (MARS_ASAMA.has(a) || m) {
      if (s % 2 === 0) {
        if (this.marsKalan > 0) { this.marsKalan--; return; }
        const [nota, sure] = CEDDIN[this.marsI % CEDDIN.length]; this.marsI++;
        this.marsKalan = sure - 1;
        if (nota > 0) { const oct = a === 'fetih' || m ? 12 : 0; this.zurna(nota + oct, t, sd * 2 * sure * 0.92, 1); if (m || a === 'hucum') this.zurna(nota + oct - 12, t, sd * 2 * sure * 0.92, 0.5); }
      }
      return;
    }
    // zurna ezgisi (sekizlikler)
    if (yogun >= 1 && s % 2 === 0 && (yogun >= 2 || this.olcu % 2 === 0)) {
      const motif = MOTIF[CUMLE[this.olcu % CUMLE.length]];
      const d = motif[s / 2];
      if (d >= 0) {
        const oct = a === 'fetih' || m ? 12 : 0;
        this.zurna(KOK + HICAZ[d] + oct, t, sd * 1.9, yogun >= 3 ? 1.1 : 0.85);
        if (m) this.zurna(KOK + HICAZ[d] - 12, t, sd * 1.9, 0.5);
      }
    }
  }

  // ---- efektler ----
  hazir() { return this.ac && this.ac.state === 'running' && this.sfxAcik; }
  top(buyuk) { if (!this.hazir()) return; const t = this.ac.currentTime; this.osc('sine', buyuk ? 70 : 95, t, buyuk ? 1.2 : 0.7, buyuk ? 1 : 0.7, this.efekt, { kay: 28 }); this.gur(t, buyuk ? 1.4 : 0.8, buyuk ? 0.7 : 0.45, 'lowpass', 900, this.efekt); }
  katil() { if (!this.hazir()) return; const t = this.ac.currentTime; this.osc('triangle', 660, t, 0.12, 0.12, this.efekt); this.gur(t, 0.05, 0.1, 'bandpass', 2400, this.efekt, 2); }
  hediye(l = 0) { if (!this.hazir()) return; const t = this.ac.currentTime; [0, 4, 7, 12].slice(0, 2 + Math.min(2, l)).forEach((d, i) => this.osc('triangle', mf(74 + d), t + i * 0.07, 0.35, 0.12, this.efekt)); }
  rutbe() { if (!this.hazir()) return; const t = this.ac.currentTime; [0, 4, 7].forEach((d, i) => this.osc('triangle', mf(67 + HICAZ[d % HICAZ.length]), t + i * 0.1, 0.3, 0.12, this.efekt)); }
  fanfar() { if (!this.hazir()) return; const t = this.ac.currentTime; [0, 2, 4, 7].forEach((d, i) => this.osc('sawtooth', mf(KOK + HICAZ[d] + 12), t + i * 0.16, 0.4, 0.08, this.efekt, { filtre: 'bandpass', ff: 1600, vib: true, a: 0.03 })); this.kos(t, 1); }
  basari() { if (!this.hazir()) return; const t = this.ac.currentTime; this.osc('triangle', mf(74), t, 0.2, 0.15, this.efekt); this.osc('triangle', mf(81), t + 0.12, 0.35, 0.15, this.efekt); }
  basarisiz() { if (!this.hazir()) return; const t = this.ac.currentTime; this.osc('triangle', mf(69), t, 0.25, 0.13, this.efekt); this.osc('triangle', mf(63), t + 0.16, 0.45, 0.13, this.efekt); }
  davulVurus() { if (!this.hazir()) return; const t = this.ac.currentTime; this.kos(t, 1); this.dum(t + 0.18, 0.8); this.dum(t + 0.3, 0.8); }
}
