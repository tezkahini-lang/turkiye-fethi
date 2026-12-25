# Türkiye Fethi 0.18 • Destekler ve AdMob

**Divan → Destekler ve paketler** ekranında görevler tüm hesaplara açıktır. Android test sürümü Google'ın örnek kimlikleriyle reklam gösterimini denemek içindir. Test izlemeleri gerçek envanteri değiştirmez. Canlı gösterim varsayılan olarak kapalıdır.

| Günlük kart | Ödül | Ücretsiz görev |
|---|---|---|
| Sefer hazırlığı | 24 saat içinde ilk tarafsız, sıradan ilçe seferine +%5 güç | Komşu ticaretinin teslim edilmesi |
| Usta yardımı | Ana kaledeki aktif inşaatı 60 saniyeye kadar kısaltan kupon | Yerleşimde üretim toplama |
| Yol azığı | 20 erzak, 10 odun | Keşif ekibinin hedefe ulaşması |

Görev ve reklam aynı günlük hakkı kullanır. Gün Türkiye saatiyle 00.00 itibarıyla yenilenir. Üç kart bir sandık verir. Tamamlanan her üç set ayrıca üç madalya kazandırır. Sefer desteği birikmez. Sefer iptalinde kalan süresiyle iade edilir. İnşaat kuponları biriktirilebilir.

Saray süsleri 5, Gezgin defteri 8 madalyadır. Bu kalıcı görünümler çatı, sancak, kapı süsü ve giriş yolunu değiştirir. Güç vermez. Gerçek para ödemesi yoktur.

## Android test derlemesi

- JDK 21, Android SDK 36 ve Gradle sarmalayıcısı kullanılır. Android dizininde Windows için `./gradlew.bat assembleDebug` çalışır.
- Test APK'sı Android emülatöründen bilgisayarın `http://10.0.2.2:8019` adresine bağlanır. Yerel Laravel sunucusu açık olmalıdır. Oyun dosyaları ve ilerleme sunucuda tutulur.
- Telefon testi için HTTPS test sunucusu kullanarak `./gradlew.bat assembleDebug -PGAME_ORIGIN=https://oyun.example.org` ile yeniden derleyin. Sonuna eğik çizgi eklemeyin. Debug modunda yalnızca Google test kimlikleri kullanılır.
- Tarayıcı ve Android WebView oturumları ayrıdır. Web Push desteği tarayıcı ve kurulu web uygulaması içindir. Android kabuğu ayrıca yerel FCM içermiyor.

## Canlıya geçiş

1. Laravel sunucusuna HTTPS kurun. APP_URL değerini güncelleyin. `php artisan migrate --force` ve `npm run build` ile sürümü hazırlayın.
2. AdMob'da Android uygulama paketini `tr.fetih.game` olarak kaydedin. Ödüllü reklam biriminin ödülünü 1 adet `paket` olarak tanımlayın. Google UMP izin mesajlarını ve gizlilik seçeneklerini ilgili kitle için yapılandırın.
3. Sunucu tarafı doğrulama adresi `https://oyun.example.org/api/admob/ssv` olmalıdır. Sunucunun Google doğrulama anahtarlarına erişmesi ve özgün sorgu dizisinin korunması gerekir. AdMob panelindeki örnek doğrulama isteğinde gerçek bilet bulunmayacağı için envantere ödül yazılmaz.
4. Laravel ortamında ADMOB_REWARDED_UNIT değerine tam reklam birimi kimliğini girin. ADMOB_ELIGIBLE_PLAYERS yalnızca uygunluğu kontrol edilmiş yetişkinlerin virgülle ayrılmış kullanıcı numaralarını alır. Boş liste reklamları kapatır. Bu liste yaş doğrulaması yapmaz. Çocuk hesaplarına izin vermeyin. Yapılandırma önbelleğini yenileyin.
5. Android derlemesine GAME_ORIGIN, ADMOB_APP_ID ve ADMOB_UNIT_ID Gradle özelliklerini sağlayın. Son kimlik sunucudaki reklam birimiyle aynı olmalıdır. `./gradlew.bat bundleRelease` ile yayın paketi üretin ve kendi yayın anahtarınızla imzalayın. Canlı kimliklerle denemeden önce fiziksel cihazı AdMob'da test cihazı olarak tanımlayın.
6. İzin reddi, reklam bulunamaması, erken kapanış, gecikmeli doğrulama, tekrar gönderim ve iki cihazdan aynı kartı kazanma senaryolarını kontrol edin. Gelir üreten reklamları kendiniz tıklamayın.

Uygulama reklam tamamlandığında yalnızca sunucudan güncel durumu ister. Laravel günlük karta bağlı rastgele bir bilet üretir. Google imzası, reklam birimi, ödül miktarı, zamanı ve tekil işlem kimliği doğrulandıktan sonra envanter sunucuda güncellenir. Bilet ve işlem kimliklerini içeren sorgu dizilerini erişim günlüklerinde maskeleyin.

[Android ödüllü reklamlar](https://developers.google.com/admob/android/rewarded) · [Sunucu doğrulaması](https://developers.google.com/admob/android/ssv) · [Gizlilik ve izin](https://developers.google.com/admob/android/privacy)
