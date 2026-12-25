# Türkiye Fethi · Aşama 5

[Yerel uygulama](http://127.0.0.1:8019) · [Yol haritası](YOL_HARITASI.md)

Laravel 12, Vue 3 ve TypeScript tek uygulamada çalışır. XAMPP PHP 8.2 ve ayrı bir MariaDB 10.4 geliştirme örneği kullanılır. Yalnızca yerel geliştirme içindir. İnternete açmayın. Bu sürümde kullanıcı hesapları, harita, başlangıç yönetimi ve ilçe sahipliği, dersler ve sınavlar var. Temel kaynak üretimi ve üç dalgalı ilçe kuşatması açıktır.

## Bu bilgisayarda yeniden başlatma

Bilgisayar yeniden başladıysa proje klasöründe ilk PowerShell penceresinde veritabanını başlatın.

```powershell
C:\xampp\mysql\bin\mysqld.exe "--defaults-file=$pwd\.local\db\my.ini" --bind-address=127.0.0.1 --port=3319 --console
```

İkinci PowerShell penceresinde proje klasöründen web sunucusunu başlatın. Veritabanı yalnızca bu projenin .local dizinini kullanır. Çalışan sunucuyu tekrar başlatmak gerekmez.

```powershell
.\Baslat.ps1
```

Web sunucusunu durdurmak için çalıştığı terminalde Ctrl+C kullanın. Yalnızca bu projeye ait MariaDB örneğini kapatmak için proje klasöründe şu komutu kullanın.

```powershell
C:\xampp\mysql\bin\mysqladmin.exe "--defaults-file=$pwd\.local\admin.ini" shutdown
```

.env uygulama hesabını, .local/admin.ini ise yerel veritabanı yönetici bilgilerini içerir. Bu dosyaları ve .local dizinini paylaşmayın. Veritabanı 127.0.0.1 üzerinde 3319 portunda çalışır. Uygulama hesabı yalnızca turkiye_fethi veritabanına erişir.

## Başka bir makinede temiz kurulum

PHP 8.2 ve gerekli Laravel eklentileri, PDO MySQL, test için PDO SQLite, Composer 2 ve Node.js 24 kullanın. MySQL veya MariaDB üzerinde boş bir veritabanı ve yalnızca bu veritabanına erişimi olan kullanıcı hazırlayın. .env.example dosyasını .env olarak kopyalayın ve DB ayarlarını güncelleyin. Mevcut .env dosyasını değiştirmeyin.

```powershell
composer install
php artisan key:generate
php artisan migrate --seed
npm.cmd ci
npm.cmd run build
php artisan test
php artisan serve --host=127.0.0.1 --port=8019
```

Bu bilgisayarda Composer komutu yerine php "$env:APPDATA\Composer\latest.phar" kullanılabilir. Arayüz değişikliklerinden sonra yeniden derleyin veya ayrı terminalde npm.cmd run dev çalıştırın.

## Yönetim ve API

Yeni hesaplar oyuncudur. Yönetici özeti kayıtlı oyuncu sayısını gösterir. Yetkiyi yalnızca sunucu konsolundan mevcut bir hesaba verin. Örnek adresi kayıtlı e-postayla değiştirin.

```powershell
php artisan player:admin oyuncu@example.test
php artisan player:admin oyuncu@example.test --revoke
```

Aynı site oturum çerezi kullanılır. İstemci önce / sayfasını açar. JSON istekleri Accept application/json başlığı taşır. POST isteklerinde sayfadaki csrf-token meta değerini X-CSRF-TOKEN başlığına ekleyin. Giriş, kayıt ve çıkıştan sonra sayfayı yenileyin.

| Yöntem ve yol | Girdi | Sonuç |
|---|---|---|
| POST /api/register | name, email, password, password_confirmation | 201 ve profil |
| POST /api/login | email, password | 200 ve profil |
| GET /api/me | Oturum | name, email, is_admin |
| POST /api/logout | Oturum | 204 |
| GET /api/admin/summary | Yönetici oturumu | players |
| GET /up | Yok | Uygulama sağlık kontrolü |

401 oturum yok, 403 yetkisiz, 419 oturum anahtarı geçersiz, 422 alan doğrulaması, 429 deneme sınırı. Veritabanı tabloları users, sessions, password_reset_tokens, cache, cache_locks, jobs, job_batches, failed_jobs ve migrations.


## Harita ve başlangıç

[Topografya v2026.12.0](https://github.com/topografya/veri/tree/v2026.12.0) · [© OpenStreetMap katkıcıları](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)

1 Aralık 2026 tarihli 81 il ve 973 ilçenin sınırları public/atlas altında yerel olarak sunulur. Leaflet ülke ölçeğinde yaklaşık 500 m toleranslı TopoJSON verisini kullanır. Seçilen il için yaklaşık 30 m toleranslı ilçe geometrileri ayrıca yüklenir. Bunlar resmî kadastro verileri değildir. İl sınırında farklı ayrıntı seviyelerinden dolayı küçük görsel sapmalar olabilir.

node build-atlas.mjs komutu 84 kaynak dosyasından public/atlas/index.json dosyasını üretir. Plaka kodu il kimliği, OSM ilişki numarası ilçe kimliğidir. Komşuluk ülke genelinde aynı çizgi parçasını paylaşan poligonlardan hesaplanır. Tek noktada temas yeterli değildir. İl içi bağlantılar ayrıntılı katmanla karşılaştırılır. 2.618 çiftin 926 tanesi il sınırını geçer. Adalar, Gökçeada, Bozcaada ve Marmara için deniz geçişi tanımlanmadı. Veriler [yerel lisans sayfasından](http://127.0.0.1:8019/atlas/veri.html) indirilebilir.

İlk kurulumda php artisan migrate --seed çalıştırın. php artisan db:seed aynı veri sürümünü tekrar aktarabilir. Başlangıç ayarları ve oyuncu sahiplikleri korunur. Yeni coğrafi sürüm için ayrı bir geçiş gerekir. Mevcut harita sürümünü veya OSM kimliklerini canlı veride doğrudan değiştirmeyin.

- Giresun ilindeki Dereli, Bulancak ve Tirebolu pilot olarak açıldı. Bir yönetici haritada ilçe seçip başlangıç iznini değiştirebilir. İlk kayıt otomatik olarak yönetici olmaz.
- Kalıcı dünyada hesap başına tek başlangıç ve ilçe başına tek sahip vardır. Başlangıç seçimi sunucuda kilitli işlemle kaydedilir. İl yönetimi bağımsızdır.
- Tablolar map_versions, provinces, districts, district_neighbors, worlds, starting_locations, world_players, district_ownership, province_ownership ve ownership_history.

| Yöntem ve yol | Yetki | Sonuç |
|---|---|---|
| GET /api/atlas | Herkes | Açık, dolu, bana ait ilçelerin kimlikleri ve başlangıcım |
| GET /api/districts/{id}/neighbors | Herkes | Komşu ilçe kimlikleri |
| POST /api/start | Oyuncu | district_id ile seçim. Kapalı ise 403, dolu veya ikinci seçim ise 409 |
| POST /api/admin/starts | Yönetici | district_id ve enabled ile başlangıcı aç veya kapat |

## Öğrenme ve sınav

Mevcut aşama 2 kurulumunda php artisan migrate ve php artisan db:seed --class=LessonSeeder çalıştırılır. Temiz kurulumdaki migrate --seed hem haritayı hem dersleri yükler. Ders aktarımı mevcut editör kayıtlarını değiştirmez. Arayüz npm.cmd run build ile derlenir.

Haritadan bir ilçe seçip Öğren düğmesini açın. Herkes dersleri okuyabilir. Bir başlangıç ilçesi alan oyuncu o ilçenin kara komşusunu seçip dersin sonundaki Dersi tamamladım düğmesiyle okuduğunu bildirir. Sınav hakkı sahipliğe göre sunucuda yeniden kontrol edilir.

- 973 ilçe için plaka, il ve ilçe bilgileri, harita alanları, alan sıralaması ve komşuluklardan ders ve çoktan seçmeli soru üretilir. Yüzölçümleri harita modeline aittir. Farklı ilçelerde benzer soru kalıpları vardır.
- Üç pilot başlangıç ve doğrudan komşularının oluşturduğu 15 ilçe için ek okuma ve ikişer soru bulunur. database/seeders/yerel.json her kaydın resmî kaynak adresini içerir. Diğer ilçeler coğrafyayla sınırlıdır.
- Sınav 10 sorudur. 8, 9 ve 10 doğru sırasıyla %10, %20 ve %30 kazandırır. Kurallar app/Services/Exam.php içindedir. Bonus oyuncu, dünya ve hedef ilçeye özeldir. Sahiplik vermez. Mücadele başladığında bonus o mücadeleye ayrılır.
- Soru seti ve sıralama sunucuda sabittir. Teslim öncesi işaretlemeler aynı sekmede sessionStorage ile tutulur. Başarısızlıkta tekrar için önce önceki sınavda çıkmayan sorular seçilir. Havuz küçükse bazı sorular tekrar çıkar.
- Yönetici, ilçe dersinin altından içerik, kaynak, soru metni, seçenekler, doğru seçenek, açıklama ve yayın durumunu düzenler. Tekrar için en az 11 etkin soru gereklidir. Düzenleme devam eden sınavın cevap anahtarını değiştirmez.
- Tablolar district_lessons, lesson_reads ve exam_attempts. Testler tests/Feature/LearningTest.php dosyasında.

| HTTP | Kullanım |
|---|---|
| GET /api/lessons/{id} | Ders, koşullar ve oyuncunun son denemesi |
| POST /api/lessons/{id}/read | revision alanıyla okuma onayı |
| POST /api/lessons/{id}/exam | Sınav başlat veya devam et |
| POST /api/exams/{attempt}/submit | answers dizisiyle 0–3 arasında 10 seçenek gönder |
| GET ve POST /api/admin/lessons/{id} | Ders ve soru havuzunu görüntüle veya revizyon kontrolüyle kaydet |

## İlçe mücadelesi

## 0.7 · Kışla ve kuşatma

Güncelleme için php artisan migrate ve npm.cmd run build çalıştırılır. Haritada Kışla bölümünden veya #sefer bağlantısından bir kara komşusu seçilir. Başlangıç ilçeleri korumalıdır. Aynı ittifaktaki oyuncular birbirini hedef alamaz.

- Başlangıçta 300 altın, 180 erzak ve beş birlik vardır. Her beş dakikada 20 altın ve 12 erzak üretilir. Birlik eğitimi anlıktır. Topçu ocağının iki yükseltmesi sırasıyla 4 ve 8 madalya gerektirir.
- 1–8 birlikle en fazla üç dalga oynanır. Sunucu her dalgada beş adım hesaplar. Kale canı biterse ilçe el değiştirir. Sağ kalanlar geri döner. Sahip veya sınır değişirse sonraki emirde sefer iptal edilir ve birlikler ile varsa bilgi bonusu geri verilir.
- Sınav isteğe bağlıdır. Kullanılan bonus tek seferliktir. Komutan, kale, dünya etkinliği ve bilgi katkıları sefer başında sabitlenir.
- GET /api/campaigns son on kaydı, kışlayı ve ligleri döndürür. POST /api/campaigns alanları district_id, commander, army ve use_bonus. POST /api/campaigns/{id}/turn alanları turn (1–3) ve card (0–2). Önceki sürümden kalan etkin kart oyunları eski kurallarla tamamlanabilir.
- POST /api/barracks güncel version ile train, foundry, unlock, claim, league ve team işlemlerini yapar. Ayça veya Turgut altı madalyayla kalıcı olarak açılır.
- Dünya etkinliği ve oyuncuya özel eğitim görevi Türkiye saatiyle gece yarısında yenilenir. 14 günlük ligde her zafer 30 puan getirir. İttifak puanı sefer başındaki takıma yazılır. Kişisel 60 ve ittifak 90 puan ödülleri sezon bitmeden bir kez alınabilir.


## Kale, kervan ve il hâkimiyeti

[Yerel kale](http://127.0.0.1:8019/#kale) · Önceki kurulum için php artisan migrate ve npm.cmd run build yeterlidir. Önceki oyuncuların başlangıç ilçeleri korunur. İlk kale ziyaretinde 110 odun ve 85 taş eklenir. Altın ve erzak, ilçe mücadeleleriyle ortak bakiyeyi kullanır.

- İç kale, darphane, çiftlik, kereste üretimi, taş ocağı ve pazar beş seviyelidir. Tek usta çalışır. İlk yan bina 30 saniye, ilk kale yükseltmesi 60 saniye sürer. Süreler sunucu saatiyle hesaplanır. Çevrimdışı ilerleme bir sonraki istekte işlenir.
- Üretim dakikada 3, 5, 8, 12 veya 17 birimdir. Her ürün için birikim sınırı iç kale seviyesinin 120 katıdır. Topla düğmesi ürünleri harcanabilir bakiyeye aktarır. İç kale seviyesi yeni mücadelelerde tur başına 0–4 puan ekler.
- Kervanda beş satırda aşağı veya çapraz ilerlenir. En yüksek puanın üç eksiğine ulaşmak yeterlidir. Başarılı seferden sonra iki dakika beklenir. Görev ödülleri birer kez alınır.
- İller sekmesindeki merkez ve stratejik ilçeler oyun hedefleridir. İl yönetimine geçmek için iç kale en az 2. seviyede olmalı, hedef ilçeler kontrol edilmeli ve yedi satırda en yüksek puan elde edilmelidir. Giresun için merkez, Keşap ve Yağlıdere seçildi. Gerekli ilçelerden biri kaybedilirse hâkimiyet sona erer. Diğer ilçeler bağımsız kalır. Valilik seçimi henüz yok.
- Varsayılanlar database/seeders/provinces.json dosyasındadır. province-rules.mjs bunları yeniden üretir. Yönetici değişiklikleri province_targets tablosuna kaydedilir.
- POST /api/estate için action alanı sync, collect, build, trade, open, finish, quit, claim veya targets olabilir. Hedef il province, değişikliklerde güncel sıra version ile gönderilir. Sunucu kaydı world_players.estate, mücadele başlangıcındaki kale katkısı campaigns.castle_bonus alanındadır.

## 0.6 · Divan ve ödüller

Mevcut kurulumda php artisan migrate ve npm.cmd run build komutlarını çalıştır. Divan sekmesi #divan bağlantısıyla açılır.

- Türkiye saatiyle gece yarısında görevler yenilenir. 8/10 sınav, başarılı kervan veya ilçe zaferinden biri günlük ödülü açar. Yedinci ödül üç sandıktır. Ara verilen günler ilerlemeyi silmez.
- Her oyuncuya bir başlangıç sandığı ve her yeni fetih için bir sandık verilir. Madalyalar Defne veya Bora'yı beşinci seviyeye kadar geliştirir. İlk seviyeden sonraki her seviye ordu gücüne %3 ekler.
- İttifak puanı mevcut üyelerin toplam zaferidir. En az iki üye sandık başına 10 altın sağlar. Lider ayrıldığında en küçük kullanıcı numaralı üyeye liderlik geçer.
- Sıralamada ilçe başına en iyi sınavların ortalaması %25, farklı fetihler %30, ekonomi %20 ve sonuçlanmış seferlerde zafer oranı %25 ağırlık taşır. Fetih puanı il ve ülke genelinde ilçe başına 20, ilçe tablosunda 100'dür. Ekonomi eldeki ilçe başına 10, bölgedeki ana kalede her bina geliştirmesine 3 ve başarılı kervana 2 puan verir. Her ölçüt 100 ile sınırlıdır.
- Dönemi başlat düğmesi ilde ilçesi olan en yüksek puanlı oyuncuyu yedi günlüğüne vali yapar. Eşitlikte bilgi ve ardından küçük kullanıcı numarası önceliklidir. Vali desteği, başlangıç ilçesi o ilde olanların sandıklarına 20 altın veya erzak ekler.

## 0.8 · Kale yerleşimi

- Başlangıç ilçesinin harita işareti yerleşime açılır. Mevcut altı yapı korunur. Konut, yel değirmeni, maden, çit ve ambar boş arsa olarak başlar. Yerleşim başlangıç kalesine bağlıdır.
- Her inşaat ve yükseltme altın, erzak, odun ve taş gerektirir. Konut sekiz, diğer yapılar iki sakin getirir. Her 30 sakin bütün ürünlerin dakikalık üretimini birer artırır.
- 26 sakine ulaşınca günlük köy işi açılır. Malzemeleri teslim edince bir sandık ve iki madalya kazanılır. Gün Türkiye saatiyle gece yarısında yenilenir.
- Kuruluş bağışı 120 altın, 40 erzak, 50 odun ve 35 taştır. Sonraki ortak bağışlar 50 altın, 20 erzak, 20 odun ve 15 taştır. Her üç bağış üyelerin sandıklarına beş altın ekler. En fazla 12 bağış yapılabilir.
- Kahraman, nadir komutan ve topçu ocağı işlemlerinde madalyalara ek olarak depodan malzeme harcanır. Harcamalar sunucuda doğrulanır.

## 0.9 · İlçe yerleşimleri ve sevkiyat

Haritada sahip olduğun ilçenin kale işaretini aç veya Kalem ve kervan ekranından yerleşim seç. Kuruluş ana kaleden 60 altın, 30 erzak, 30 odun ve 20 taş harcar. Her yeni yerleşim 18 sakinle başlar. Yerel depoda 20 altın, 10 erzak, 10 odun ve 5 taş bulunur. Her ilçenin tek üründe +2/dk uzmanlığı vardır. İnşaat, üretim ve pazar o ilçenin deposunu kullanır.

Sevkiyat sekmesi açık yerleşimler arasında aynı anda üç kervana izin verir. Normal yol 90 saniye ve 5 erzak, hızlı yol 30 saniye ve 15 erzak gerektirir. Pazar yük sınırı 100 + seviye × 50 birimdir. Bir birlik 20 birim yer tutar. Günün en az 50 malzeme taşıyan ilk teslimatı bir sandık kazandırır. Her üç ödül günü 3 madalya verir. Ödül günü varış anının Türkiye tarihine göre belirlenir. Sunucu varışları zaman damgasına göre sonraki sorguda işler.

Yerel savunma iç kale, çit ve garnizona bağlıdır. 1, 3 ve 5 asker sırasıyla +1, +2 ve +3 güç sağlar. Değerler kuşatma başında kaydedilir. Yerleşim kurulmamışsa ana kalenin savunması kullanılır. İlçe kaybedildiğinde yapılar ve devam eden inşaat ilçede kalır. Garnizon, depolar, biriken üretim ve o hedefe giden yük ana kaleye aktarılır.

POST /api/estate içinde district gönderilmezse ana kale kullanılır. found kuruluşu, send sevkiyatı başlatır. send için version, destination, express, goods (gold, food, wood, stone) ve soldiers (azap, yeniçeri, sipahi, topçu) gerekir.

## 0.10 · Mesafeli ticaret ve ittifak desteği

Kale ve ticaret bölümünde Komşu ticareti sekmesini aç. Teklifler kara komşusu ilçelerin oyun içi pazarlarından gelir. Teklif seçimi depoya dokunmaz. Onayda bedel düşülür. Ürün ve görev ilerlemesi sunucudaki varış zamanı dolduğunda ilk senkronizasyonda kaydedilir. Üçüncü günlük ticaret teslimatı bir sandık kazandırır. Eski sayı oyunu ve anlık takas kaldırıldı. İl hâkimiyeti için iç kale seviyesi ve ilçe koşulları korunur.

- Tüm yeni yolculukların normal süresi 20 saniye + 2 saniye × ilçe merkezlerinin yuvarlanmış kuş uçuşu kilometresi. Hızlı sevkiyat bunun yarısı kadar sürer. Önceden yola çıkmış yüklerin varış saati değişmez.
- Sevkiyat sekmesinden kendi yerleşimlerine veya ittifak üyelerinin ana kalelerine malzeme ve birlik yolla. Günün en az 40 malzemelik veya asker içeren ilk müttefik teslimatı bir madalya kazandırır. Varışta ittifak bağı kalmadıysa yük geri döner.
- Haritadaki canlı ticaret yolları her beş saniyede güncellenir. Bir rakip yüke tek baskın yapılabilir. Bedel 5 erzak, bekleme süresi 60 saniyedir. Baskın her malzemenin beşte birini, asker eşliğinde onda birini aşağı yuvarlayarak alır. Askerler el değiştirmez.

## 0.11 · İttifak savaşları

- Yürüyüş, oyuncunun ana kalesinden hedefe kuş uçuşu mesafeye göre 8 saniye ve her 3 km için yukarı yuvarlanan 1 saniye sürer. Erken varan ortaklar sefer liderini bekler. Rakip ve dost birlikler savaş taraflarının haritalarında görünür.
- Seferi başlatan ordunun varışından itibaren savaş tam 60 saniyedir. Her 10 saniyede sunucu bir dalga hesaplar. Emir değişmezse son emir kullanılır. Kale canı 2,5 kat, kuleler 1,6 kattır. Uzayan savaşa göre dalga başına savunma hasarı azaltılmıştır.
- Üyeler savaş başına bir kez 1–6 birlik gönderebilir. Taraf başına 18 takviye sınırı vardır. Yetişmeyen birlikler yola çıkmaz. Savunma desteği ilk uygun dalgada kale canını üst sınıra kadar birlik başına 70 yeniler ve 35 ek çit canı sağlar. Saldırı desteği ana orduya katılır.
- 60. saniyede kale canı sıfırsa sefer lideri ilçeyi alır. Aksi hâlde saldırı kaybedilir. Destek veren kazanan oyuncular birer sandık kazanır. Savunmaya gelenler ve saldırıdan sağ çıkanlar sahiplerine döner. Sonuçlar sunucu zamanıyla ilk güncel sorguda hesaplanır. Önceki sürümden kalan açık seferler eski kurallarıyla tamamlanır.

## 0.12 · İttifak sohbeti ve destek çağrıları

Harita, kale ve Divan ekranlarında İttifak sohbeti ve Bildirimler düğmeleri bulunur. Son 60 mesaj yalnızca güncel ittifak üyelerine gösterilir. Mesajlar en fazla 240 karakterdir. İki gönderim arasında en az iki saniye beklenir.

Kuşatma kaydedildiğinde kale sahibi ve savunan ittifak üyeleri otomatik çağrı alır. Saldıran ittifak kendi sefer duyurusunu görür. Takviye göndermek oyuncunun kararıdır. Savaş sonuçları ve son 50 bildirim oyun içinde görüntülenir. Bildirimler açık ve görünür sayfada yaklaşık 3–4 saniyede bir yenilenir. Tarayıcı kapalıyken cihaz bildirimi gönderilmez.

Günlük birlik görevinde iki farklı üye katkı vermelidir. Hazine bağışı, savaş desteğinin varması veya müttefike bir asker ya da en az 40 birim malzemenin teslim edilmesi geçerli katkıdır. Katkı veren her oyuncu sohbet panelinden 1 sandık ve 2 madalya alabilir. Ödül sınırı oyuncu başına Türkiye saatiyle günde birdir.
 
## 0.17 • Telefon bildirimleri ve ödüller

Oyun içinde Bildirimler → Telefon bildirimlerini aç yolunu kullanın. iOS ve iPadOS 16.4 veya üstünde oyunu önce ana ekrana ekleyin ve oradan açın. Oyun sunucusunun cihazdan geçerli HTTPS ile erişilebilir olması gerekir. Bilgisayardaki 127.0.0.1 adresi telefonda aynı sunucuya bağlanmaz.

1. Sunucuda APP_URL değerini oyunun gerçek HTTPS adresine ayarlayın. PHP için OpenSSL, cURL, mbstring ve bcmath veya GMP gerekir.
2. composer install, php artisan migrate --force ve php artisan push:keys çalıştırın. storage/app/private/vapid.json dosyasını özel ve kalıcı tutun. Anahtar değişiminde cihazlar yeniden abone olmalıdır.
3. Savaş olaylarında uygulama yanıt verdikten sonra gönderimi tetikler. Tüm oyuncular çevrimdışıyken savaş sonuçlarını ilerletmek ve geçici teslim sorunlarında yeniden denemek için üretimde php artisan push:deliver --loop komutunu servis yöneticisinde tek örnek olarak çalıştırın. php artisan push:deliver tek tur çalışır.
4. İki farklı hesap ve gerçek cihazla ön plan, kapalı ekran, bildirime dokunma, abonelik kapatma ve oturumdan çıkış senaryolarını doğrulayın. Yapay cihaz testlerinde dış sağlayıcıya gönderim yapılmaz.

Ödüllü reklam ve kozmetik paket önerileri REKLAM-PAKETLERI.md dosyasındadır. Bu sürümde reklam SDK kurulumu ve ödeme yoktur.
