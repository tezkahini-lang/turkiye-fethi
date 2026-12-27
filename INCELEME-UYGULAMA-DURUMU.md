# Türkiye Fethi | İnceleme sonrası uygulama durumu

## Canlı sunucu

Cloudflare Worker sürümü e2672e72-5223-4f9e-b78f-a057b5f0ffd1 yayında. Sağlık yanıtı ok ve rewardLedger=1. Mevcut saves ve players22 tabloları değişmedi. Ödül tablosu ve temizleme dizini eklendi. Mevcut kullanıcıları yeniden kaydetmek, veritabanını sıfırlamak veya şema dosyasını canlıda yeniden çalıştırmak gerekmiyor.

Eski istemcilerin kayıt ve ittifak çağrıları korunuyor. Yeni ödül sayacı yalnızca yeni istemciyle çalışır. Çevrimiçi bağlı profillerde bir hak video başlamadan önce beş dakikalığına ayrılır. İptalde bırakılır, başarı durumunda aynı işlem numarası tekrar gönderilse bile tek kez sayılır. Misafir ve çevrimdışı kullanımda yerel sınır geçerli. Bu sayaç reklam ağından imzalı sunucu doğrulaması değildir.

## Yeni uygulama derlemesinde gelecekler

- Bağlantı hatası, bulunamayan komutan ve farklı kayıtlar ayrı gösterilir. Eski seferin kopyası tutulur. Yanlış Apple hesabı ile silme engellenir.
- Otomatik bulut kayıtları normal oyunda 30 saniyelik gruplarda gönderilir. Yavaş başlangıçta yerel kayıtla devam seçeneği vardır. Çakışmada tarih, kale seviyesi, ilçe ve sandık karşılaştırılır.
- Dört kaynağın ortak sınırı günde 10 × 500. Sandık iki grupta da günde 3. Önceki sürümde aynı gün alınmış ödüller geri alınmaz. Toplam 10 aşıldıysa yeni hak Türkiye saatiyle gece yarısında açılır.
- Depoya sığmayan kaynak bekler. Süresi dolmuş inşaat ve yolculuk desteği sonraki uygun işlemde kullanılabilir. Reklam istekleri, gösterimler, tamamlamalar ve videosuz destekler ayrılır.
- Elçisi ulaşan hedefler ilk sekmede, isyanlar ayrı şeritte. İl ve yol filtreleri, elçi süresi, üçlü sayfalama, kışla kapasitesi, ikinci sefer ve deniz koşulları güncellendi.

## Etkinleştirme ve kabul testleri

iOS için Codemagic ortamına IOS_ADMOB_APP_ID ve IOS_ADMOB_REWARD_ID birlikte eklendiğinde sonraki derleme iOS reklam eklentisini içerir. Kimlikler yokken iOS video desteği kapalıdır. Android kimlikleri bu amaçla kullanılmaz.

Sunucudaki ek mağaza denetimi için Cloudflare Worker gizli değerleri PLAY_SERVICE_ACCOUNT (Android Publisher erişimli hizmet hesabının JSON bilgisi) ve APPLE_STORE_CREDENTIALS (issuerId, keyId ve private_key alanları) gerekir. Bunları kaynak dosyasına veya sohbete yazmayın. Mevcut kurulumda mağaza SDK’larının yerel kontrolü sürer. Sunucu denetimi ek bir iptal kontrolüdür. Hesaba ait bağımsız, platformlar arası lisans aktarımı sağlamaz.

Kontrol edilenler: yerel SQLite veritabanında eski kayıt, çakışma, iki cihazın son hak yarışı, silme; sahte Apple hesabı, bağlantı hatası ve günlük sayaç; küçük yatay tarayıcıda sefer sıralaması, iptal, yinelenen ödül, paketler ve sandık sınırı. Mağaza yüklemesi veya gerçek ücretli işlem yapılmadı.

Yeni dağıtımdan önce fiziksel Android ve iOS cihazlarında satın alma, iade, yeniden kurulum, reklam kapanışı, uygulamanın arka planda sonlandırılması ve çevrimdışı iki cihazdan dönüş sınanmalı. Bu dosya bir mağaza gönderimi değildir.
