# TikTok LIVE oyunu yaparken rehber

Bu klasördeki oyunlardan (`zirve-yarisi` = Çarpışma Arenası, `istanbul-fethi` = 3D İstanbul'un Fethi, `karakoncolos-gecesi` = 3D köy savunması) çıkan, denenmiş kurallar.
Yeni bir TikTok canlı yayın oyunu yaparken önce bunu oku, altyapıyı sıfırdan yazma, bu projelerden kopyala.

## 1. Hazır altyapı (kopyala)
`istanbul-fethi/` en güncel ve en eksiksiz örnek.
- **`server.js`:** Yerel Node sunucusu.
  - TikTok LIVE'ı `tiktok-live-connector@2.5` ile **okur** (gönderme yok).
  - Olayları WebSocket (`/ws`) ile oyuna ve panele iletir.
  - Oyun durumunu `data/kayit.json` dosyasına kaydeder. Pencere yenilense de oyun kaldığı yerden sürer.
  - Sefer istatistiklerini `data/seferler.jsonl` dosyasına yazar.
  - Her oyun **ayrı port** kullanır: arena 3939, fetih 3950. Yenisi 3960 gibi olabilir.
- **`public/panel.html` + `panel.js`:** Sadece yayıncının gördüğü kontrol paneli. Panelde şunlar var:
  - TikTok bağlantısı.
  - Sahte olay gönderen deneme düğmeleri: katılım, yorum, beğeni, hediye, spam testi, otomatik demo.
  - Yayıncı düğmeleri: ferman, soru, oylama, düşman hamlesi.
  - Gecikme ölçümü ve son seferler tablosu.
  - **Panel asla yayına eklenmez.**
- **`baslat.bat`:**
  - Sunucuyu açar.
  - Paneli normal bir pencerede açar.
  - Oyunu **ayrı Chrome profiliyle** şu bayraklarla açar: `--disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-background-timer-throttling --autoplay-policy=no-user-gesture-required`.
  - Bu bayraklar olmadan Chrome, üstü kapanan pencerede oyunu dondurur ve yayında donmuş görüntü gider.

## 2. TikTok olay alanları (connector 2.5 = proto v3)
README'deki eski alan adları yanlış. Doğruları:
- **Kullanıcı:** `user.displayId` (kullanıcı adı), `user.nickname`, `user.avatarThumb.urlList[0]`.
- **Yorum:** `content`.
- **Beğeni:** `count`.
- **Hediye:**
  - `gift.name`, `gift.diamondCount`, `gift.type`.
  - `repeatCount`, `repeatEnd`, `groupId`.
  - Seri hediyelerde sadece farkı say.
- **İzleyici sayısı:** `total`.
- **Yayına giriş:** `WebcastEvent.MEMBER`.
- **Takip ve paylaşım:** `FOLLOW` ve `SHARE`.
- Bağlanınca eski yorum geçmişi topluca gelir. Gecikmeyi `common.createTime` alanından ölç.
- Kısa sürede çok test bağlantısı açılırsa TikTok `DEVICE_BLOCKED` verir. Yayın sırasında ayrı test bağlantısı açma.

## 3. Ekran yerleşimi (1080×1920, dikey)
- Üst ~190 px'i TikTok başlığı kaplar. Telefonda **alt ~%40'ı (y > ~1150) yorumlar**, sağ altı hediye ve paylaş düğmeleri kaplar. Bilgi ve aksiyon **y 190-1150** arasında olmalı.
- Ayrı "haber" paneli koyma. Olaylar 3-4 sn'lik kısa bildirim olsun.
- Kalıcı yazılar 1080 genişlikte **en az ~20 px** olmalı, çünkü telefonda yaklaşık üçte bire küçülür.
- 3D kamera açılarını tahminle değil, noktaları ekrana yansıtarak ölçerek ayarla.
- Tasarım sade olmalı. Mor-mavi gradyan, neon, "yapay zekâ şablonu" görünümü istemiyoruz.

## 4. Katılımı yüksek tutan şeyler (fetih'te hepsi var)
- **Katılım:** Yorumda "katıl". Yayına girene karşılama ve davet şeridi.
- **Açık hedefler:** Rütbe ve koltuk eşikleri **jeton cinsinden** yazılır ("Taht: 521 jeton").
- **Anında geri bildirim:**
  - Kamera, hediye atanın askerine yaklaşır.
  - Sesli anons yapılır (Windows Türkçe sesi Microsoft Tolga, `speechSynthesis`).
  - Yorum o kişinin karakterinin üstünde balon olarak çıkar.
- **Hediye:** Hediye atan beklemez, anında oyuna girer. Hediye seviyeleri jeton değerine göredir.
- **Topluluk hedefleri:** Hediye hedefi ve beğeni kademeleri.
- **Yorum patlatan anlar:** Tarih ya da bilgi sorusu (cevap veren otomatik katılır) ve oylama.
- **Tören:** Padişah, Sadrazam ya da Vezir olana ortada tören kartı çıkar. Unvanlar renk ve tacıyla ayrışır. Zirvedeki kişiye alt rütbe duyurusu yapılmaz.
- **Kişisel hikâye ve geri gelme sebebi:**
  - Kahraman anı.
  - Sefer defteri.
  - Kalıcı unvanlar.
  - Gün serisi.
  - Haftalık tablo.
- **Gerilim:** Görünür sonuçlu düşman hamleleri, son dakika gerilimi, vakanüvis anlatıcısı, sinematik geçişler.
- **Süre:** Oyun "oldu bitti" olmamalı. Uzun, bölümlü bir akış tercih edilir (fetih yaklaşık 75 dk).
- **Spam sınırları:** Kişi başı yorum katkısı 2 sn'de bir, beğeni dakikada 300, tekrarlanan "katıl" yok sayılır.

## 5. Ban ve telif güvenliği
- **Ban:**
  - Para, ödül ya da çekiliş vaat etme.
  - "Hediye at" diye ısrar etme.
  - İzleyicileri din, millet ya da kulüp üzerinden karşı karşıya getiren takım yapısından kaçın. Herkes aynı tarafta oynasın.
  - Sadece dönen bir ekran "özgün olmayan içerik" sayılabilir. Yayıncının sesi ya da kamerası önerilir.
- **Müzik:**
  - Telifli kayıt (YouTube, TRT, albüm) kullanma.
  - Kamu malı besteyi kendi sentezinle çal (WebAudio). Örnek: Ceddin Deden, besteci 1927'de vefat etti.
  - `public/muzik/` altına lisanslı dosya konabilecek bir yuva bırak.

## 6. Test
- Test için ayrı portta deneme sunucusu aç: `PORT=3961 DATA_DIR=data-test node server.js`. Kullanıcının açık oyununun kaydına dokunma.
- Sunucu kaydı bellekte tutar, dosyayı silmek yetmez. Temiz test için sunucuyu yeniden başlat.
- Tarayıcı testi: Playwright `C:/Users/Kadir/devtools/ui-qa/node_modules/playwright`, `--use-gl=angle --use-angle=swiftshader` bayraklarıyla.
  - Her aşamada ekran görüntüsü al ve gözle kontrol et.
  - `window.<oyun>` üzerinden olay enjekte et.
- JS'i bash heredoc içinden python ile yamalama, `\n` gibi kaçışlar bozuluyor. Yamayı `.py` dosyasına yazıp çalıştır.

## 7. Proje kuralları
- Yeni oyun `D:\Projeler\10-Oyun\<oyun-adı>` klasörüne gider. GitHub'da **private** repo açılır (`dagkadir23/tiktok-<oyun>`). Sık commit ve push yapılır.
- Kullanıcıya bütün yazılar **Türkçe**.
- Canlı yayında sunucuyu yeniden başlatmak TikTok bağlantısını koparabilir. Önce yayında olup olmadığını kontrol et. Sadece `public/` dosyaları değiştiyse oyun penceresini yenilemek (F5) yeterli.

## 8. Karakoncolos Gecesi'nden gelenler (yeni oyunda bunları da kopyala)
`karakoncolos-gecesi/` (port 3960) fetih altyapısının üstüne şunları ekledi:
- **Yerleşim katmanı:** `?guvenli=1` ile oyun, TikTok başlık (0-190), yorum (1150 altı) ve hediye bölgelerini üstüne çizer. Her ekran görüntüsünü bununla da kontrol et.
- **Kamera ölçümü:** Açıyı gözle değil, node + three ile noktaları projekte ederek ara (`kalibre` betiği: konum/bakış/fov tarayıp hedef y değerlerine en yakını seç). Yakın çekim de ölçülmeli; aksi halde karakter yorum alanına iner.
- **Döngü dayanıklılığı:** `requestAnimationFrame` en başta çağrılır, kare `try/catch` içindedir, `dt` 0-0,1 arasına sıkıştırılır (ilk kare negatif gelebiliyor, bir hata bütün oyunu donduruyordu).
- **Zorluk:** Canavar/boss canı aktif oyuncu sayısından hesaplanan "tahmini hasar" ile çarpılır (dalga başına baskı katsayısı). Az izleyicide de kalabalıkta da gerilim olur; hediyeler ödül olarak üstüne gelir.
- **Sabit yer:** Oyuncuların karakter yeri her saniye yeniden dağıtılmaz; yerleşen kalır, koltuk sahipleri (Muhtar, heyet) sabit yerlerine geçer. Yoksa avatarlar zıplar.
- **Balon çakışması:** Balonlar ve isim etiketleri dikdörtgen listesiyle çakışma kontrolünden geçer; çakışan yukarı kayar, yer yoksa atlanır.
- **Performans:** Hareketsiz nesneler (ağaç, kaya, ev, kule) açılışta malzemeye göre tek mesh'te birleştirilir (`statikBirlestir`): 3.594 parça → 33, çizim çağrısı yarıya iner.
- **Test hızlandırma:** `window.<oyun>.ileri(sn)` oyun mantığını ileri sarar; yazılım GPU'sunda (swiftshader) oyun yavaş akar, gerçek süre beklemek gerekmez.
- **Gölge alan şeffaf zemin:** Zemine konan şeffaf düzlemler `receiveShadow` almazsa gölgede ışık hüzmesi gibi parlar; ya gölge al ya hiç koyma.

## 9. İzleyici tutma (Köyü Koru canlı denemesinden, 2026-11-16)
İlk canlı gece: 45 dk, 2 kişi, 16.862 beğeni, 60 yorum, 80 jeton. İzleyiciler beğeniyle oynuyor, yorum az; gelenler hemen gidiyordu.
- **KATIL yazdırmayı bekleme:** Yayına gireni (`member` olayı) otomatik oyuna al, avatarıyla ekranda göster, adıyla sesli karşıla.
- **İlk 30 saniyede kişisel başarı:** Yeni gelen kısa sürede bir şey başarsın (ilk canavar), büyük bant + sesli kutlama.
- **Beğeniye doğrudan güç ver:** Beğeni sadece bar doldurmasın; ekranda görünen bir şey yapsın (ateş oku). Çok beğeneni otomatik katılımcı yap.
- **Zorluk tahmini gerçek oranla:** Kişi başı yorum oranı varsayımı gerçekte 7 kat düşüktü (0,011/sn). Canlı veriyi `data/kayit.json` ve `geceler.jsonl`'dan oku, ayarı ona göre yap.
- **Hediyeleri adla eşle:** TikTok adları İngilizce geliyor (Rose, Doughnut, Hand Hearts). Ada göre eşle, bilinmeyeni jetona göre; gelen adları kaydet, panelde göster. Ekranda "Gül → Ateşli ok" rehberi.
- **Kaybetme olmalı ama ekran kapanmamalı:** Son şans görevi (topluluk kurtarma) + düşüş + rövanş + kalıcı rekor.
- **Yayıncıya ne diyeceğini söyle:** Panelde anlık "Şimdi söyle" cümlesi ve önemli anda uyarı sesi.
- **Canlı sırasında güncelleme:** Sadece `public/` değiştiyse oyun penceresine F5 yeter (WScript.Shell AppActivate + SendKeys). Önce değişikliği canlı kaydın kopyasıyla ayrı portta dene. Sunucu değişikliği yayından sonra.
