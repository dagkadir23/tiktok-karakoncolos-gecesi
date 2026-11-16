# Köyü Koru — TikTok LIVE ortak savunma oyunu

Kod adı: karakoncolos-gecesi (klasör ve repo adı). Ekranda ve yayında görünen ad: **Köyü Koru · Sabaha kadar dayan**.
Önerilen yayın başlığı: "Köyü Koru 🔥 yorum yaz, oyuna katıl".

Dikey (1080×1920), Three.js ile 3D canlı yayın oyunu. İzleyiciler karlı bir dağ köyünü zemheri gecesi boyunca
folklor canavarlarına (Al Karısı, Tepegöz, Karakoncolos) karşı şafağa kadar korur. Herkes aynı taraftadır.

Bütün kurgu için bkz. [docs/KURGU.md](docs/KURGU.md).

## Çalıştırma
1. `baslat.bat`'e çift tıkla. Panel (`http://localhost:3960/panel`) ve dikey oyun penceresi açılır.
2. TikTok LIVE Studio'da dikey düzeni seç, **Pencere yakalama** ile "Köyü Koru" penceresini ekle.
3. Yayını başlat. Panelde kullanıcı adını yaz ve **Bağlan**'a bas.

Oyun penceresi ayrı bir tarayıcı profiliyle açılır, başka pencerenin arkasında kalsa da donmaz. Paneli yayına ekleme.

## Test
Açık oyunun kaydına dokunmamak için ayrı portta: `PORT=3961 DATA_DIR=data-test node server.js`

## Dosyalar
- `server.js`: TikTok LIVE okuma (tiktok-live-connector 2.5, proto v3 alanları), WebSocket, kayıt (`data/kayit.json`, `data/geceler.jsonl`). Port 3960.
- `public/panel.*`: kontrol ve deneme paneli.
- `public/ses.js`: kodla üretilen telifsiz ses.
- Altyapı `istanbul-fethi` projesinden kopyalandı (bkz. `../TIKTOK-OYUN-REHBERI.md`).
