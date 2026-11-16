# Köyü Koru — kurgu

Ekrandaki ad: **Köyü Koru · Sabaha kadar dayan** (kod adı Karakoncolos Gecesi; Karakoncolos son boss olarak kalır).

Zemheri gecesi. Anadolu'da karlı bir dağ köyü, ormandan folklor canavarları iniyor.
İzleyicilerin hepsi aynı tarafta: köyü **şafağa kadar** korurlar. Takım yok, rakip yok, düşman canavarlar.

## Neden bu tür (araştırma özeti, 2026-11-16)
- Çin'de Douyin canlı oyunlarının en büyük türü kale/köy savunması ve dalga savunması. TikTok kataloglarında da "Plants vs Zombies", "Dead Run" ve "Crowd Army" gibi savunma oyunları var.
- En çok hediye getiren takım savaşı (kırmızı-mavi, ülke-ülke). Bunu ban kuralı yüzünden **ortak düşmana karşı** çeviriyoruz: boss can barı, takım savaşındaki skor barının yerini alır.
- Hediye başına **görünür ve anlık** etki şart. Bir gül bile ekranda bir şey değiştirmeli.
- Yorum ve beğeni de oyuna katkı vermeli. Bu sayede hediye atmayan izleyici de oynar ve yayında kalır.
- Uzun bir akış izlenme süresini artırır. Kişisel tanınma (isim, avatar, unvan) ise hediyeyi artırır.

## Akış (~60-75 dk, panelden hızlı mod ~20 dk)
Gece beş bölümden ve on dalgadan oluşur. Her bölüm sinematik bir kartla açılır.

| Bölüm | Dalgalar | Ne olur |
|---|---|---|
| Alacakaranlık | 1-2 | Hortlaklar ve kara gölgeler gelir. Oyun öğretilir: "katıl" yaz, beğeni = odun. |
| Gece yarısı | 3 | **Al Karısı** gelir. Görünmez olur; ancak ateş harlıysa görünür ve ona vurulabilir. |
| Zemheri | 4-6 | Tipi çıkar, görüş daralır. **Tepegöz** gelir; tek gözüne isabet edince sersemler. |
| Seher | 7-8 | Canavarlar iki yoldan birden gelir. Oylama yapılır: hangi kapı güçlendirilecek? |
| Şafak | 9-10 | **Karakoncolos** gelir. Bilmece sorar; doğru cevap onu dondurur. Son dakika gerilimi, ardından güneş doğar. |

- Dalgalar arasında 60-90 sn hazırlık molası vardır: sur onarımı, oylama ve ateşi harlama.
- **Kaybetme:** Çit yıkılırsa canavar köye girer ve bir evin ışığı söner. Köyde 12 ev var.
  - 3 ev kalınca tehlike: ev ikonları kırmızı nabız atar, kırmızı kenar ve hızlı müzik.
  - 1 ev kalınca **SON EV**: 35 sn'lik topluluk kurtarma görevi (beğeni 1, yorum 5, hediye jeton×10 puan). Başarılırsa 3 ev yanar, çit onarılır, canavarlar geri savrulur. Gecede en fazla 2 kez.
  - Son ev de sönerse **KÖY DÜŞTÜ**: ocak söner, canavarlar köyü sarmış kalır, gece defteri çıkar, "Rövanş gecesi" başlar. Ekran hiç kapanmaz.
  - Şafağa varılırsa "12 evden 9'u kurtuldu" ve 1-3 yıldız.
  - **Köyün rekoru** kalıcıdır (lobide ve ipucu şeridinde): şafağı gören gece, düşen geceden üstündür.
- Karakoncolos bilmecesi folklordan gelir (Karakoncolos soru sorar, cevap veremeyene musallat olur). Bu, yorumları patlatan an olur. İlk doğru cevap verene "Bilge" rozeti verilir, cevap veren herkes oyuna otomatik katılır.

## Zorluk (oyuncu sayısına göre kendiliğinden)
- Köyün saniyede vereceği tahmini hasar aktif oyuncu sayısından hesaplanır (bekçi atışları + yorumlar + kule bekçileri).
- Her dalganın bir **baskısı** var (0,45-1,4). Canavarların toplam canı = baskı × tahmini hasar × dalga süresi. 1'in altı rahat, üstü canavarlar çite dayanır.
- Boss canı = belirli saniye × tahmini hasar (Al Karısı 110, Tepegöz 170, Karakoncolos 190 sn). Hediyeler, beğeni (harlı ateş) ve bilmeceler bu süreyi kısaltır.
- Böylece 3 kişilik yayında da 50 kişilik yayında da gerilim olur. Sayılar `public/ayarlar.js` içinde.

## Yeni gelen izleyiciyi tutmak (ilk 30 saniye)
İlk canlı denemede gelenler hemen gidiyordu. TikTok'ta karar 2-3 saniyede veriliyor; o yüzden:
- **Otomatik çite çıkma:** Yayına giren herkesin avatarlı bekçisi KATIL yazmasına gerek kalmadan çitte belirir ve atmaya başlar (`giris.otomatik`).
- **Adıyla karşılama:** "HOŞ GELDİN AYŞE · Bekçin çitte!" bandı + sesli "Hoş geldin Ayşe!" (7 sn'de bir; kullanıcı adındaki rakam/alt çizgi atılır).
- **İlk canavar anı:** Yeni gelenin bekçisi ilk 25 sn "çaylak" atışlarıyla en zayıf canavarı hedefler; devirince "AYŞE İLK CANAVARINI DEVİRDİ!" bandı, sesli kutlama ve yakın çekim.
- **YENİ halkası:** Yeni gelenin avatarı 30 sn yeşil nabız halkası ve "YENİ" etiketiyle görünür kalır.
- **Beğenen de oynar:** Her 10 beğeni ocaktan ateş oku; 30 kez beğenen kendiliğinden çite çıkar.
- **Yayıncı yardımcısı:** Panelin en üstünde "Şimdi söyle" kutusu o anki duruma göre söylenecek cümleyi verir; son ev, boss, bilmece gibi anlarda uyarı sesi çalar. Yayıncının sesi yayında olursa TikTok "dönen ekran" saymaz.

## İzleyici ne yapar
- **Yorumda "katıl":** Avatarıyla çitin üstünde bir bekçi olur ve kendiliğinden sapan atar.
- **Her yorum:** Bekçisi güçlü bir atış yapar (kişi başı 2 sn'de bir). Yorum, karakterinin üstünde balon olarak çıkar.
- **Beğeni = odun:** Köy ocağını harlar. Ateş ne kadar büyükse ışık alanı o kadar geniş olur, canavarlar yavaşlar ve Al Karısı görünür. Ateş kendiliğinden söner, bu yüzden beğeni hep anlamlıdır.
- **Topluluk beğeni kademeleri:**
  - 1000 beğeni: fener alayı.
  - 3000 beğeni: davul-zurna (canavarlar korkar).
  - 10.000 beğeni: bütün köy ayağa kalkar.
- **Yayına giren:** Karşılama ve "katıl yaz" davet şeridi görür.

## Hediyeler (jeton değerine göre, hediye atan anında oyuna girer)
Her hediyede kamera atana yaklaşır, sesli anons yapılır ve adı görünür.

| Jeton | Etki |
|---|---|
| 1+ | Ateşli ok: tek hedef, adıyla uçar |
| 5+ | Tuz serpme: önündeki canavarları geri iter (folklor: tuz kötü ruhu kovar) |
| 10+ | Nazar kalkanı: çitin bir parçasını onarır |
| 30+ | Çoban köpeği: canavar kovalar, sahibinin adını taşır |
| 99+ | Pehlivan: yağlı güreşçi yakın dövüş birliği, canavarı kaldırıp atar |
| 299+ | Demirci ustası: çite demir kazık çakar |
| 999+ | Şafak yıldızı: ekrandaki bütün küçük canavarları ışıkla temizler |
| 4999+ | Köy kalkar: bütün köylüler meşaleyle hücum eder, boss'a büyük hasar verir |

- Boss can barı **topluluk hedefi** olur. Örnek: "Tepegöz: 1800 can". Hediyeler büyük hasar verir, yorumlar küçük hasar verir.
- Eşikler her yerde **jeton cinsinden** yazılır: "Muhtar: 521 jeton".

## Unvanlar (köy teması)
Köylü → Bekçi → Avcı → Yiğit → Pehlivan → Kethüda → **Muhtar** (gecenin 1.'si).
- 2. ve 3. sıradakiler **İhtiyar Heyeti** olur.
- Muhtar ve İhtiyar Heyeti'ne ortada tören kartı çıkar. Unvan rengi ve şapkası ayrışır: Muhtar kalpaklı ve mühürlü olur.
- Zirvedeki kişiye alt rütbe duyurusu yapılmaz.
- Puan; jeton, yorum, beğeni ve canavar öldürme katkılarının toplamıdır.

## Geri gelme sebepleri
- **Gece defteri:** Kim hangi boss'u vurdu, kim köyü kurtardı.
- **Kahraman anı:** Son vuruşu yapana sinematik yakın çekim.
- **Kalıcı unvanlar ve sayılar:** Kalıcı unvanlar (örneğin "3 kez Muhtar") ve öldürülen canavar sayısı.
- **Gün serisi ve haftalık tablo:** "Haftanın Yiğitleri".
- **Anlatıcı (köyün yaşlı ninesi):** Bölüm kartlarında kısa bir masal cümlesi okur. Ses olarak `speechSynthesis` ile Microsoft Tolga kullanılır.

## Ekran (1080×1920)
- **Kamera:** Köyün arkasından, yarı kuşbakışı. Orman ekranın üstünde (y ≈ 200-450) kalır. Canavarlar aşağı, çite doğru iner (çit y ≈ 1000-1080).
- **Ev ışıkları ve ocak:** Çitin altındaki ışıklar ve ocak yorum alanına denk gelir. Orası zaten süs alanıdır, bilgi oraya konmaz.
- **HUD:** Bütün aksiyon ve bilgi y 190-1150 arasında olur.
  - Üst şerit (y 200-312): bölüm ve dalga noktaları, gece saati (ay → güneş), 12 ev ikonu.
  - İkinci sıra (y 324-386): ocak ateşi, sıradaki beğeni kademesi, Muhtarlık için gereken jeton.
  - Boss barı alttadır (y 1068-1144), boss dalgasında ipucu şeridinin yerini alır. Böylece canavarların çıktığı orman kenarı (y≈507) açık kalır.
  - Bilmece, oylama, çağrı ve yiğitlik kartları ikinci sıranın altında; kısa bildirimler (en fazla 2) onların altında.
  - Yorum balonları birbirine binmez: çakışan balon yukarı kayar ve ince çizgiyle sahibine bağlanır, yer yoksa gösterilmez.
- **Kamera (ölçülerek ayarlandı):** konum (0, 20, 34), bakış (0, 0, -4.5), görüş açısı 45. Çit y≈965, bekçi başı y≈920, canavar doğma noktası z=-34 → y≈507. Yakın çekim kamerayı bekçiye %27 yaklaştırır (baş y≈860), savaş alanı görünür kalır.
- **Yerleşim kontrolü:** `http://localhost:3960/?guvenli=1` TikTok başlık, yorum ve hediye bölgelerini oyunun üstüne çizer.
- **Yazı ve bildirim:** Kalıcı yazı en az 20 px olur. Olaylar 3-4 sn'lik kısa bildirimdir; haber paneli yoktur.
- **Görünüş:** Sade ve gece tonlu: lacivert-siyah gökyüzü, sıcak turuncu ateş ışığı, beyaz kar. Neon ve gradyan şablon kullanılmaz.
- **Modeller ve korku seviyesi:** Three.js ile koddan düşük poligonlu modeller üretilir. Canavarlar ürkütücü ama çizgi film tadında olur; kan ve vahşet yoktur.

## Ses
- Kodla üretilen, telifsiz bir gerilim ambiyansı: rüzgâr, tipi, ateş çıtırtısı, baykuş ve uzaktan gelen hırıltılar.
- Davul-zurna anı sentezle yapılır.
- `public/muzik/gece.mp3` yuvası lisanslı kayıt içindir.

## Ban güvenliği
- Para, ödül ya da çekiliş vaadi yok. Ekranda "hediye at" ısrarı yok, sadece eşik bilgisi var.
- Takım yok: herkes köyü korur.
- Folklor canavarları dinî figür değildir. Cin, şeytan gibi dinî terimler kullanılmaz.
- Yayıncının sesi ya da kamerası önerilir. Karakoncolos bilmecesini yayıncı yüksek sesle okuyabilir.

## Panel (yayıncı)
- **Bağlantı ve ölçüm:** TikTok bağlantısı, gecikme ölçümü, son geceler tablosu.
- **Deneme düğmeleri:** Katılım, yorum, beğeni, her hediye kademesi, spam testi, otomatik demo.
- **Yayıncı düğmeleri:**
  - Dalga: dalgayı şimdi başlat, sonraki bölüm.
  - Görev: 60 sn'de N beğeni ya da yorum.
  - Etkileşim: bilmece sor, oylama aç.
  - Canavar hamlesi: tipi, ateş söndürme, gizli saldırı.
  - Süre ve sıfırlama: hızlı/normal gece, geceyi baştan başlat.
