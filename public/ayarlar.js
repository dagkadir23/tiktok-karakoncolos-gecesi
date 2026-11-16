// Köyü Koru — oyun ayarları
// Sayıları buradan değiştirebilirsin; oyun penceresini yenilemen yeterli (gece kayıttan devam eder).
window.KARA = {
  katilKelimeleri: ['katıl', 'katil', 'katılıyorum', 'join'],

  // ================= GECE AKIŞI =================
  toplanmaSure: 75,           // ilk kişi katılınca geri sayım (sn); kimse katılmazsa otomatik.lobiMax sonra başlar
  molaSure: 55,               // dalgalar arası hazırlık (sn)
  safakSure: 110,             // şafak töreni + gece defteri (sn)
  // Bölümler (sinematik kart + anlatıcı)
  bolumler: {
    alacakaranlik: { saat: '18:40', baslik: 'Alacakaranlık', metin: 'Zemheri geldi çattı. Ninem derdi ki: "Bu gece ocağı söndürmeyin, ormandakiler ateşten korkar." Köyün çitine çıkın.' },
    geceyarisi:   { saat: '23:50', baslik: 'Gece yarısı', metin: 'Ay bulutların ardına saklandı. Al Karısı geliyor. Ateş harlı olmazsa onu kimse göremez.' },
    zemheri:      { saat: '01:30', baslik: 'Zemheri', metin: 'Tipi bastırdı, göz gözü görmüyor. Dağın ardından Tepegöz indi. Tek gözü açıldığında vurun!' },
    seher:        { saat: '04:10', baslik: 'Seher', metin: 'Canavarlar iki yoldan birden yükleniyor. Hangi yolu tutacağınızı siz seçin.' },
    safak:        { saat: '05:40', baslik: 'Şafak öncesi', metin: 'Karakoncolos geldi. Bilmecesini bilen kurtulur. Güneş doğana kadar dayanın!' },
  },
  // 10 dalga. sure: üst sınır (sn); canavar adedi = taban + kisi × (aktif oyuncu - 1)
  // baski: dalganın zorluğu. Canavarların toplam canı = baski × köyün tahmini hasarı × dalga süresi.
  // 1'in altı: köy rahat savunur; 1'in üstü: canavarlar çite dayanır (hediyeler ve beğeniler fark yaratır).
  dalgalar: [
    { bolum: 'alacakaranlik', sure: 200, baski: 0.55, canavar: [['hortlak', 5, 0.5]] },
    { bolum: null,            sure: 220, baski: 0.75, canavar: [['hortlak', 6, 0.5], ['kedi', 3, 0.3], ['yarasa', 3, 0.2]] },
    { bolum: 'geceyarisi',    sure: 300, baski: 0.45, canavar: [['hortlak', 4, 0.3], ['kedi', 3, 0.2]], boss: 'alkarisi' },
    { bolum: 'zemheri',       sure: 240, baski: 0.95, canavar: [['hortlak', 6, 0.5], ['gulyabani', 1, 0.1]], tipi: true },
    { bolum: null,            sure: 240, baski: 1.05, canavar: [['kedi', 7, 0.6], ['gulyabani', 1, 0.15], ['yarasa', 4, 0.3]], tipi: true },
    { bolum: null,            sure: 330, baski: 0.5,  canavar: [['hortlak', 4, 0.3], ['gulyabani', 1, 0.1]], boss: 'tepegoz', tipi: true },
    { bolum: 'seher',         sure: 250, baski: 1.15, canavar: [['hortlak', 7, 0.5], ['kedi', 5, 0.4], ['gulyabani', 2, 0.15]], ikiYol: true },
    { bolum: null,            sure: 260, baski: 1.15, canavar: [['hortlak', 8, 0.6], ['kedi', 5, 0.4], ['gulyabani', 2, 0.2], ['yarasa', 5, 0.3]], ikiYol: true },
    { bolum: 'safak',         sure: 360, baski: 0.55, canavar: [['kedi', 6, 0.4], ['hortlak', 5, 0.3]], boss: 'karakoncolos' },
    { bolum: null,            sure: 300, baski: 1.3,  canavar: [['hortlak', 8, 0.6], ['kedi', 6, 0.4], ['gulyabani', 3, 0.2], ['yarasa', 6, 0.4]], son: true },
  ],
  canavarMax: 34,             // aynı anda sahnede en fazla canavar
  dalgaCanavarMax: 48,        // bir dalgada en fazla canavar (kalabalıkta canlar artar)
  yorumOran: 0.02,            // tahmini hasar için: aktif kişi başı saniyede yorum (ilk canlı gece: 0,011)
  // Canavarlar: taban can (dalga baskısıyla çarpılır), hız (birim/sn), çite hasar (sn başına), öldürme puanı
  canavarlar: {
    hortlak:   { ad: 'Hortlak',   can: 40,  hiz: 1.15, hasar: 4,  xp: 3 },
    kedi:      { ad: 'Kara kedi', can: 16,  hiz: 2.5,  hasar: 2,  xp: 2 },
    gulyabani: { ad: 'Gulyabani', can: 150, hiz: 0.7,  hasar: 9,  xp: 8 },
    yarasa:    { ad: 'Yarasa',    can: 10,  hiz: 3.0,  hasar: 0,  xp: 2, atesHasar: 6 },   // çitin üstünden uçar, ocağa dalar
  },
  // Canavar hamleleri (sn)
  hamle: {
    hortlak: { atilAralik: [6, 11], atilSure: 0.9, atilHiz: 3.2 },           // zikzak süzülür, ara ara atılır
    gulyabani: { aralik: [7, 11], hasar: 14 },                               // durup çite kar topu fırlatır
    alkarisi: { isinlan: 13, ciglik: 22, sersem: 3 },                         // yol değiştirir; çığlık bekçileri sersemletir
    tepegoz: { tepin: 30, tepinHasar: 18 },                                   // yere tepinir, bütün çit sarsılır
    karakoncolos: { sicra: 24, sicraMesafe: 6, yarasa: 36, yarasaAdet: 5 },   // ileri sıçrar, yarasa çağırır
  },
  davet: { serit: 3.4, ctaAralik: 70, ctaIlk: 25 },   // hoş geldin bandı süresi, "KATIL yaz" çağrısı aralığı
  // Boss canı = saniye × köyün tahmini hasarı (en az min). Yani boss ~saniye kadar dayanır; hediyeler kısaltır.
  bosslar: {
    alkarisi:     { ad: 'Al Karısı',    saniye: 110, min: 450,  hiz: 0.55, hasar: 16, xp: 80 },
    tepegoz:      { ad: 'Tepegöz',      saniye: 170, min: 900,  hiz: 0.42, hasar: 24, xp: 120 },
    karakoncolos: { ad: 'Karakoncolos', saniye: 190, min: 1400, hiz: 0.38, hasar: 30, xp: 200 },
  },
  alGorunmezHasar: 0.2,       // Al Karısı görünmezken aldığı hasar oranı
  alAtesEsik: 60,             // ateş bu seviyenin üstündeyse Al Karısı görünür
  tepegozGoz: { aralik: 22, acik: 7, carpan: 3 },   // göz açıkken hasar ×3
  tepegozKaya: { aralik: 26, hasar: 45 },
  karaBilmece: { aralik: 48, sure: 25, donma: 10, hasarOran: 0.08 },

  // Çit: üç yol
  yollar: ['Değirmen yolu', 'Köy kapısı', 'Mezarlık yolu'],
  citCan: 320,                // her bölümün canı
  citMolaOnarim: 0.18,        // her molada canın bu oranı onarılır
  evSayisi: 12,
  // Kaybetme: son ev de sönerse KÖY DÜŞER (rövanş gecesi başlar). 1 ev kalınca "Son ev" kurtarma görevi açılır.
  kayip: { tehlikeEv: 3, kurtarmaSure: 35, kurtarmaTaban: 150, kurtarmaKisi: 20, kurtarmaHak: 2, kurtarmaEv: 3, yorumDeger: 5, jetonDeger: 10, dususBekle: 2.2 },
  evAlmaAralik: 5,            // çit yıkıksa canavar bu kadar sn'de bir ev söndürür

  // ================= SAVUNMA =================
  bekciAtes: { aralik: 2.4, hasar: 5 },    // katılan (son 2 dk aktif) herkes kendiliğinden atar
  npcAtes: { aralik: 1.6, hasar: 5, adet: 3 },   // köyün kendi bekçileri (izleyici olmasa da oyun akar)
  yorumHasar: 13,             // yorum = güçlü atış
  yorumBekleme: 2,            // aynı kişinin yorum katkısı için bekleme (sn)
  kisiBegeniDk: 300,          // bir kişinin dakikada sayılan en fazla beğenisi
  // Ocak ateşi (beğeni = odun)
  ates: { baslangic: 55, begeni: 0.11, sonme: 0.32, tipiSonme: 0.55, harli: 60, sonuk: 20, harliCarpan: 1.25, sonukHiz: 1.3 },

  // Hediyeler: önce HEDİYENİN ADINA göre eşlenir (ekranda "Gül → Ateşli ok" diye görünür).
  // adlar: TikTok'un gönderdiği ad (İngilizce/Türkçe, büyük-küçük harf fark etmez). Listede olmayan bir hediye gelirse
  // tek hediyenin jeton değerine göre (min) en yakın etkiyi yapar, yani hiçbir hediye boşa gitmez.
  // hediye: ekranda yazan ad. Yayında farklı bir hediye kullanmak istersen adlar'ın başına onun adını ekle.
  hediyeler: [
    { min: 1,    id: 'ok',       hediye: 'Gül',         adlar: ['rose', 'gül', 'gul'],                         ad: 'Ateşli ok',        acik: 'adınla yanan ok' },
    { min: 5,    id: 'tuz',      hediye: 'Parmak kalp', adlar: ['finger heart', 'parmak kalp'],                ad: 'Tuz serpme',       acik: 'canavarları geri iter' },
    { min: 10,   id: 'nazar',    hediye: 'Parfüm',      adlar: ['perfume', 'parfüm', 'parfum'],                ad: 'Nazar kalkanı',    acik: 'çiti onarır' },
    { min: 30,   id: 'kopek',    hediye: 'Donut',       adlar: ['doughnut', 'donut'],                          ad: 'Çoban köpeği',     acik: 'adınla canavar kovalar' },
    { min: 99,   id: 'pehlivan', hediye: 'El kalpleri', adlar: ['hand hearts', 'el kalpleri', 'confetti', 'konfeti'], ad: 'Pehlivan',  acik: 'canavarı kaldırıp atar' },
    { min: 299,  id: 'demirci',  hediye: 'Corgi',       adlar: ['corgi'],                                      ad: 'Demirci',          acik: 'çite demir kazık çakar' },
    { min: 999,  id: 'yildiz',   hediye: 'Galaksi',     adlar: ['galaxy', 'galaksi'],                          ad: 'Şafak yıldızı',    acik: 'küçük canavarları temizler' },
    { min: 4999, id: 'koy',      hediye: 'Aslan',       adlar: ['lion', 'aslan', 'universe', 'evren'],         ad: 'Köy ayağa kalkar', acik: 'bütün köy hücum eder' },
  ],
  hediyeKatMax: 20,
  okHasar: 16,
  tuzHasar: 10, tuzItme: 7,
  nazarOnarim: 0.14,
  kopek: { sure: 26, hasar: 9, aralik: 0.8 },
  pehlivan: { sure: 32, hasar: 60, aralik: 2.2 },
  demirci: { citArti: 0.25, kazikHasar: 6 },
  yildizBoss: 0.12,
  koyBoss: 0.35,

  // ================= PUAN VE UNVAN =================
  xp: { katil: 10, yorum: 2, begeni: 0.2, begeniDkMax: 20, hediyeJeton: 10, oldurme: 1, bossSon: 60, bilmece: 50, bilmeceDiger: 10, kahraman: 40, gorevBonus: 25, safak: 40 },
  rutbeler: [
    { ad: 'Köylü', xp: 0 },
    { ad: 'Bekçi', xp: 30 },
    { ad: 'Avcı', xp: 120 },
    { ad: 'Yiğit', xp: 350 },
    { ad: 'Pehlivan', xp: 800 },
    { ad: 'Kethüda', xp: 1500 },
  ],
  // Rütbe silahları (Köylü, Bekçi, Avcı, Yiğit, Pehlivan, Kethüda) ve vuruş çarpanı
  rutbeSilah: ['tas', 'tas', 'bekci', 'mizrak', 'dev', 'dev'],
  rutbeHasar: [1, 1.05, 1.12, 1.2, 1.3, 1.4],
  // Yorumda "renk mavi" → bekçinin paltosu boyanır (kalıcı)
  renkler: { kirmizi: '#b5362c', mavi: '#2f62a8', lacivert: '#22386e', yesil: '#3f8a3c', sari: '#d1a52c', turuncu: '#d0661c', mor: '#71408a', pembe: '#c45c82', siyah: '#2a272e', beyaz: '#dcd8cc', kahverengi: '#6e4a2c', gri: '#7d7f86', bordo: '#7a1f2a', turkuaz: '#2a9a9a' },
  // Otomatik etkinlikler
  otomatik: { lobiMax: 90, cagriHerDalga: 2, cagriGecikme: 40, cagriSure: 60, sandikMola: 36, sandikSure: 15, sandikXp: 60,
    sandikKelimeler: ['sandık', 'altın', 'hazine', 'fener', 'kalkan', 'nazar', 'meşale', 'kalpak'] },
  muhtarMinXp: 400,           // gecenin 1.'si bu puanı geçince Muhtar olur
  heyetMinXp: 250,            // 2. ve 3. sıra: İhtiyar Heyeti

  // ================= KATILIM =================
  hosgeldin: { aralik: 3, bekleSure: 25 },
  // Yayına giren izleyici: KATIL yazmasına gerek kalmadan bekçisi çite çıkar, adıyla karşılanır,
  // ilk 25 sn "çaylak" atışlarıyla en zayıf canavarı hedefler → kısa sürede ilk canavarını devirir.
  giris: { otomatik: true, sesAralik: 7, caylakSure: 25, caylakAtis: 1.6, caylakHasar: 2, yeniHalka: 30 },
  anons: { acik: true, aralik: 4 },
  odak: { sure: 3.2, bekleme: 1.5 },
  aktifPencere: 120,          // son 2 dk'da bir şey yapan "aktif" sayılır
  begeniHedefleri: [          // gece boyunca toplam beğeni kademeleri
    { adet: 1000, ad: 'Fener alayı', etki: 'fener' },
    { adet: 3000, ad: 'Davul zurna', etki: 'davul' },
    { adet: 6000, ad: 'Köy uyandı', etki: 'uyandi' },
    { adet: 10000, ad: 'Şafak yıldızı', etki: 'yildiz' },
  ],
  begeniSonraki: 3000,        // son kademeden sonra her bu kadar beğenide bir Şafak yıldızı (ilk gece dakikada ~370 beğeni geldi)
  begeniOk: { her: 10, hasar: 8, maxSn: 6 },   // her 10 beğenide ocaktan bir ateş oku çıkar
  begeniKatil: 30,            // KATIL yazmadan 30 kez beğenen kendiliğinden çite çıkar
  oylamaSure: 25, oylamaOnarim: 0.4, oylamaArti: 0.2,
  bilmeceSure: 30,
  kahramanAralik: [140, 220], kahramanSure: 20,
  kahramanGorevleri: [
    { kelime: 'meşale', ascii: 'mesale', metin: 'Meşaleyi yak, karanlığı dağıt' },
    { kelime: 'tuz', ascii: 'tuz', metin: 'Çitin önüne tuz serp' },
    { kelime: 'nazar', ascii: 'nazar', metin: 'Nazar boncuğunu as' },
    { kelime: 'kazan', ascii: 'kazan', metin: 'Kaynar kazanı dök' },
    { kelime: 'çan', ascii: 'can', metin: 'Köy çanını çal, herkesi uyandır' },
  ],
  seri: { xp: 10, max: 50 },
  takipXp: 20, paylasimXp: 30, paylasimBekleme: 600,
  takipFenerGuc: 0.02, takipFenerMax: 9,   // takip eden çite adıyla fener asar: her fener vuruşa +%2
  haberciSure: 15, haberciMax: 30,         // paylaşım: bütün bekçiler bu süre iki kat hızlı atar
  kombo: { pencere: 5, esik: 10, ok: 24, hasar: 24 },   // aynı kişi 5 sn içinde 10 Gül → ok yağmuru
  muhtarSozAralik: 20,                     // Muhtar'ın yorumu en fazla bu aralıkla bantta görünür
  hizliGece: 'normal',        // 'normal' | 'otomatik' (az izleyicide kısalır) | 'hizli'
  sureCarpanlari: [{ max: 5, k: 0.55 }, { max: 15, k: 0.75 }],
  gerilimSure: 45,

  // Kalıcı unvanlar (günler arası saklanır; balonda isimden önce görünür)
  unvanSira: ['karakoncolos', 'muhtar', 'tepegoz', 'bilge', 'haberci', 'bekci'],
  unvanAd: { karakoncolos: 'Karakoncolos Avcısı', muhtar: 'Eski Muhtar', tepegoz: 'Tepegöz Avcısı', bilge: 'Bilge', haberci: 'Haberci', bekci: 'Gece Bekçisi' },
  bilgeSay: 3,                // bu kadar bilmeceyi ilk bilen "Bilge" olur

  // Bilmeceler (halk bilmeceleri; cevaplar sade yazımla: ı→i, ş→s ...)
  bilmeceler: [
    { s: 'Ben giderim o gider, ben dururum o durur. Nedir?', c: ['golge'], g: 'Gölge' },
    { s: 'Çarşıdan aldım bir tane, eve geldim bin tane. Nedir?', c: ['nar'], g: 'Nar' },
    { s: 'Bir küçük fıçıcık, içinde iki türlü turşucuk. Nedir?', c: ['yumurta'], g: 'Yumurta' },
    { s: 'Benim bir halım var, ne katlanır ne dürülür. Nedir?', c: ['yol'], g: 'Yol' },
    { s: 'Yer altında sakallı baba. Nedir?', c: ['pirasa'], g: 'Pırasa' },
    { s: 'Sabah dört, öğlen iki, akşam üç ayaklı. Nedir?', c: ['insan'], g: 'İnsan' },
    { s: 'Ne kadar çok olursa o kadar az görürsün. Nedir?', c: ['karanlik'], g: 'Karanlık' },
    { s: 'Kırılmadan kullanılmaz. Nedir?', c: ['yumurta'], g: 'Yumurta' },
    { s: 'Ne kadar kurularsa o kadar ıslanır. Nedir?', c: ['havlu'], g: 'Havlu' },
    { s: 'Dişleri var ama ısırmaz. Nedir?', c: ['tarak'], g: 'Tarak' },
    { s: 'Ağzı yok dili yok, ama her dili konuşur. Nedir?', c: ['kitap'], g: 'Kitap' },
    { s: 'Kanadı yok uçar, ayağı yok kaçar. Nedir?', c: ['ruzgar', 'bulut'], g: 'Rüzgâr' },
    { s: 'Gece gelir, gündüz kaybolur, gökte parlar. Nedir?', c: ['yildiz', 'ay'], g: 'Yıldız' },
    { s: 'Ufacık mermer taşı, içinde beyler aşı. Nedir?', c: ['yumurta'], g: 'Yumurta' },
    { s: 'Yandıkça kısalır. Nedir?', c: ['mum'], g: 'Mum' },
    { s: 'Beyaz yorgan, dağları örter, güneş görünce erir gider. Nedir?', c: ['kar'], g: 'Kar' },
    { s: 'Hep önündedir ama göremezsin. Nedir?', c: ['gelecek', 'yarin'], g: 'Gelecek' },
    { s: 'Ayağı yok yürür, eli yok gösterir. Nedir?', c: ['saat'], g: 'Saat' },
  ],

  ses: true,
  muzik: true,
  muzikSes: 0.4,
  ortamSes: 0.25,

  kurallar: [
    'Yorumlara KATIL yaz, köyün çitinde yerini al. Bekçin kendiliğinden atış yapar.',
    'Her yorumun güçlü bir atıştır. Bilmecelere ve oylamalara yorumla katıl.',
    'Beğeniler ocağa odundur. Ateş harlıysa vuruşlar güçlenir, Al Karısı görünür.',
    'Hediyeler köye yardım çağırır: Gül ateşli ok, Parmak kalp tuz, Parfüm nazar kalkanı, Donut çoban köpeği, El kalpleri pehlivan.',
    'Katkın arttıkça unvanın yükselir. Gecenin birincisi Muhtar olur.',
    'Oyun eğlence içindir; para veya ödül verilmez.',
  ],
};
