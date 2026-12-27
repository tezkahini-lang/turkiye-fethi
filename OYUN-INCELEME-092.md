# Türkiye Fethi | Oyun ve hesap incelemesi

**Kapsam** — Yerel 0.92 (91) kaynakları ve henüz sürüme girmeyen çalışma dosyaları. Mağazadaki paketle birebir aynı olduğu varsayılmadı. Bu rapor kod incelemesini, yerel benzetim sonuçlarını ve önerileri ayırır. Canlı oyuncu kayıtlarına yazılmadı.

## 1. Öncelik sırası

| Öncelik | Oyuncunun gördüğü sorun | Durum |
|---|---|---|
| Kritik | İttifakta komutan bulunamadı uyarısı tekrarlanıyor | Kaynakta otomatik denemeler durduruldu, kurtarma ekranı eklendi |
| Kritik | Geç açılan bulut kaydı ile ekrandaki sefer farklı olabiliyor | Bağlı hesapta bulut yüklemesi sonuçlanmadan oyun başlatılmıyor |
| Kritik | Apple oturumu farklıyken etkin bulut hesabı silinebilir | Apple üzerinden silmede iki anahtarın eşleşmesi zorunlu oldu |
| Yüksek | Sürekli yedekleme çağrısı ve belirsiz sonuç | Otomatik kayıt, son sunucu zamanı ve hata halinde tekrar deneme eklendi |
| Yüksek | Reklam tamamlanınca eksik kaynak veya süresi dolmuş hedef | Ödül için yer ayırma ve telafi önerildi |
| Yüksek | Ücretli paket ve ödül hakları cihazlar arasında tutarsızlaşabilir | Sunucu doğrulaması ve cihaz testi gerekli |
| Orta | Hazır kaleler sefer listesinin gerisinde kalıyor | Aşağıda ilk sayfa tasarımı önerildi |

## 2. İttifakta komutan neden bulunamıyor?

Sunucu 48 karakterli hesap anahtarını kontrol ediyor. Biçimi doğru anahtara bağlı komutan satırı yoksa 401 döndürüyor. Bu aşamada 8 karakterli ittifak davet kodu henüz okunmadı. Hatalı biçim, internet kesintisi ve iki kayıt sürümünün çakışması ayrı durumlar.

Önceki açılışta cihazda saklı komutan adı önce yükleniyordu. Sunucu anahtarı reddedince uygulama bunu çevrimdışı olarak gösteriyor, fakat komutan adını bağlı saymaya devam ediyordu. İttifak ekranı açılırken ve ardından 9 saniyede bir aynı anahtarı gönderiyordu. Bazı cihazlarda kalmış eski oturum, başka cihazda silinmiş hesap veya başka bir sunucudan taşınmış profil bu duruma yol açabilir. Hangi cihazda hangisinin yaşandığı erişim kayıtları olmadan kesinleşmez. Android ve iOS kaynaklarında aynı sunucu adresi var.

**Düzeltilen akış** — Yanıt 401 olunca arka plan denemeleri durur. Sefer telefonda saklanır. Önce tekrar bağlanılır, gerekirse eski telefonun yedek giriş kodu girilir. Kurtarma öncesinde yerel seferin ayrı kopyası tutulur. Eski kod yoksa oyuncu ayrıca onaylayarak yerel seferle yeni profil açabilir. Bu son seçenek eski ittifak üyeliğini, sunucu kimliğini veya eski hesaptaki farklı ilerlemeyi aktaramaz. Otomatik yeni hesap oluşturulmaz.

**Destek için** — Telefon verilerini silmeyin, uygulamayı kaldırmayın. Destek kaydına yalnızca uygulama sürümü, işletim sistemi, olay saati, işlem adı ve yanıt kodunu alın. Kurtarma anahtarını istemeyin. Sonraki sunucu değişikliğinde dil bağımsız hata kodlarıyla hesap yok, anahtar biçimi geçersiz ve sürüm çakışmasını ayırın.

Kaynaklar — cloud-worker/src/index.ts (297–406), resources/js/game/cloud22.ts, resources/js/Alliance22.vue, phone/main.ts.

## 3. Bulut kaydı ve hesap

- Önceki düğme bekleyen kayıt olmasa bile etkin kalıyordu. Düğmeye basıldığında veri gönderilmeden başarı yazılabiliyordu. Otomatik fiziksel tıklama kanıtı bulunmadı.
- Üretim saati saniyede bir değişiyor. Derin izleyici her değişiklikte 550 ms sonra kayıt planlıyordu. Kesintisiz oyunda yaklaşık 60 istek/dakika mümkündü. Yeni normal zamanlayıcı 30 saniyede bir son durumu yollar, yaklaşık 2 istek/dakika. İttifak işlemleri, çıkış, ağın geri gelmesi ve arka plana geçiş ek gönderim tetikleyebilir.
- Yerel kayıt anlık kalır. Ekranda son sunucu zamanı, bekleyen değişiklik ve hata durumu gösterilir. Hatasız durumda tekrar yükleme düğmesi yoktur. Oyun zorla kapatılırsa son değişiklikler bir süre yalnızca telefonda kalabilir. Cihaz değiştirirken son kayıt saatine bakın.
- Eski 2,2 saniyelik başlangıç zamanlayıcısı bulut cevabından önce oyunu açabiliyordu. Bağlı hesap artık cevabı veya bağlantı zaman aşımını bekler. Yavaş bağlantıda açılış uzayabilir. Bir sonraki adımda yükleniyor ekranına çevrimdışı devam seçeneği eklenmeli ve geç gelen yanıt bu seçimden sonra oyuna uygulanmamalı.
- Aynı içerikteki kaydın sunucu sürümü farklıysa gereksiz çakışma çıkarılmaz. Gerçek farkta iki sürüm korunur. İleride iki kartta tarih, kale seviyesi, ilçe sayısı ve sandık gösterilmeli.
- Apple silme ekranındaki eski açıklama oturum kapatmayı çağrıştırıyordu. Artık kalıcı bulut silme ve yerel seferin kalması açıklanıyor. Apple oturumuyla aktif komutan eşleşmezse silme isteği gönderilmiyor.

## 4. Reklamlar ve oyun ekonomisi

| Destek | İncelenen davranış | Öneri |
|---|---|---|
| Altın | 500 × 10, en çok 5.000/gün | Bu sınırı koru. Başlangıçta 194/saat varsayılırsa tek video 2 saat 35 dakikalık, on video 25,8 saatlik üretim eder. |
| Buğday, odun, taş | Her birine ayrıca 500 × 10 | Dört kaynakta toplam 40 hak ve 20.000 birim teorik tavan var. Toplam 10 istenirse dört düğmeyi ortak sayaca bağla. Depo ve harcama gerçek kazanımı sınırlar. |
| Sandık | Video başına 1 garantili sandık. Ücretsiz video yolunda günlük sayaç yok. Reklamsız pakette günde 3. | Ücretsiz oyuncu daha çok sandık alabilir. İki yol için de 3 garantili hak önerilir. Satın alma açıklamasını aynı tut. |
| İnşaat | İş başına 10 defa, ilk sürenin %10’u | Son saniyelerde video önermeyi bırak. Bitişten sonra gelen başarıya tek kullanımlık hızlandırma hakkı ver. |
| Sefer | İlk orduyu hedefe ulaştırıyor. Deniz savaşı atlanmıyor. | İkinci ordu için hedef seçimi ve aynı sefer için tek ödül kaydı ekle. |
| İşçi | Eşzamanlı geçici işçi sayısı iç kale düzeyi kadar. İnşaat başlarken tüketiliyor. | Açıklamadaki inşaat bitince gider metnini tek işte kullanılır olarak değiştir. |
| Ek ganimet | Kazanılan saldırıda bir kez ek ödeme hesaplanıyor, depo sınırı uygulanıyor. | Gerçek ödenecek miktarı önceden göster. Yalnızca ödül gelmeyecek kaynaklarda yer varsa video başlatma. |

**Eksik ödeme riski** — Reklam başında 500 boş yer kontrol ediliyor. Sonuç geldiğinde önce hak harcanıyor, sonra depoya sığan miktar veriliyor. Örneğin boş yer 500’den 470’e düşerse 470 ödenebilir. Önerim 500 yer ayırmak veya kalan 30 birimi teslim bekliyor olarak saklamak. Ödül yalnızca bir kez kayda geçmeli. İptal, bağlantı hatası ve reklam bulunamaması başarı sayılmamalı.

**Sayaçlar** — Gün değişimi Türkiye saatiyle 00.00. Aynı cihazda hesap değiştirilince cihaz ve sefer sayacından yüksek olan kullanılıyor. Yeni komutan önceki oyuncunun tükettiği haklardan etkilenebilir. İki çevrimdışı cihaz da aynı kalan hakkı kullanabilir. Bağlı hesaplarda sunucuda komutan, gün, ödül türü ve işlem kimliğiyle tekil ödeme tutulmalı. Misafirlerde yerel sınır sürmeli.

**Gelir ölçümü** — Reklamsız destekler de s.ads sayacını artırıyor. Bunu gelir hesabında reklam gösterimi saymayın. Video isteği, gerçekten gösterilen video, tamamlanan video, teslim edilen ödül ve paketten videosuz alınan destek ayrı ölçülmeli.

**Cihazlar** — Android tarafında ödül kazanma geri bildirimi ve izin kontrolü var. Canlı kimlikler derlemede verilmezse test birimi seçiliyor. iOS köprüsünde eşdeğer ödüllü video uygulaması bulunamadı. Mağaza paketinde gerçek reklam sunumu, doluluk ve gelir doğrulanmadı.

Kaynaklar — resources/js/Offline.vue (408, 679–756, 776, 2861–2998), resources/js/game/rewards91.ts, android/phone/build.gradle, SoloRewards.java, ios-bridge.

## 5. Satın alma, kışla ve savaş

Dört ürün kodu Android ve iOS’ta eşleşiyor. Kaynakta baz fiyat 0,99 USD. Gerçek mağaza fiyatı ve ödeme sonucu cihazda ayrıca doğrulanmalı. Paketlerin etkinliği için sadece arayüz olayına güvenilmemeli. Mağaza işlem doğrulaması ile hesaba bağlı sahiplik ayrı tutulmalı.

- **Reklamsız sürüm** — Videoyu atlıyor. Videosuz ödül mesajı hâlâ bazı yerlerde reklam izlendi izlenimi veriyor. Günlük limitleri satın alma öncesinde gösterin.
- **İkinci ordu** — Kapasite artıyor, iki yürüyüş yapılabiliyor, savaşlar sırayla yönetiliyor. Kışla görünümünde yürüyen ordular çıkarılıyor ancak aktif savaş sayısı kapasite hesabıyla aynı kaynaktan gelmiyor. Tek bir boş kapasite hesabı kullanılmalı.
- **Yıldırım sefer** — Kara ve deniz koşulları farklı. Satın alma anında ilk kara yürüyüşü kısalıyor. İkinci yürüyüş için aynı işlem görünmüyor. Ürün açıklamasında deniz istisnasını belirtin.
- **Hızlı eğitim** — Eğitim süresi kalkar, kaynak ve kapasite gereksinimi sürer. Kuyrukta eğitim varken satın alma, iade sonrası kapasite ve yeniden kurulumda geri yükleme fiziksel cihazda sınanmalı.
- **Harita ve sunucu** — Yerel atlas 973 ilçe içeriyor ve sunucu sınırı 973. Yeni ilçe eklenirse sunucu doğrulaması da güncellenmeli.

## 6. Sefer ekranı için önerilen yapı

Mevcut sıra isyan, seçili hedef, özel hedef ve zorluk. Elçi durumu sıralamada yok. Sayfa üç kart gösterdiği için hazır kale sonraki sayfada kalabiliyor. Aşağıdaki öneri henüz oyun sıralamasına uygulanmadı.

**İlk açılış** — “Elçi ulaşanlar (4)” seçili, yanında “Yolda (1)” ve “Tüm hedefler”. Üç kart gösterilir. Dördüncü ve beşinci hazır kale ikinci sayfadadır. Hazır kale yoksa “Tüm hedefler” açılır. O anda yolda bir elçi varsa üstte varış sayacı görünür.

| Örnek kart | Bilgi | İşlem |
|---|---|---|
| A kalesi | Elçi süresi 8 dk kaldı · yürüyüş 2 dk | Kuşat |
| B kalesi | Elçi süresi 44 dk kaldı · deniz yolu | Filo seç |
| C kalesi | Elçi ulaştı · asker eksik | Kışlaya git |

1. Önce açık cephe, il kilidi ve seçilen il filtresini uygula. Fethedilmiş, başka ordunun yürüdüğü veya savaşta olan kaleleri yeni saldırı seçeneklerinden çıkar.
2. Elçisi ulaşmış ve geçerlilik süresi devam edenleri ayır. Yoldaki elçiyi hazır göstermeden varış süresini yaz. İsyanları ayrı uyarı şeridinde tut.
3. Saldırılabilir olanları öne al. Sonra elçi süresi en erken bitecek olanı, eşitlikte kısa yolu, ardından sabit ilçe numarasını kullan. Her saniye kartların yerini değiştirme.
4. Hazır hedef yoksa il filtresini sessizce kaldırma. “Bu ilde hazır kale yok” ve “Tüm illeri göster” sun. Sekme değişince ilk sayfaya dön.
5. Kuşat düğmesine basıldığında süre, hedef, ordu ve deniz koşullarını yeniden kontrol et. Elçi süresi yürüyüşte doldu diye başlamış seferi iptal etme.

Uygulama noktaları — Offline.vue içindeki activeEnvoyIds, envoyExpiry, envoyTrip, options ve choices. Testler 0, 1, 3 ve 5 hazır kale, süre bitişi, elçi varışı, ada hedefi, il kilidi, isyan ve iki ordunun aynı hedefe yönelmesi durumlarını kapsamalı.

## 7. Kontrol sonuçları ve sürüm kararı

Yerel benzetimlerde 401 sonrası isteklerin durması, kurtarma öncesi kopya, bekleyen kayıt yokken gönderim yapılmaması, 30 değişikliğin toplu gönderimi, çift gönderim engeli, 409 çakışması, hesap silme hatası, farklı Apple anahtarıyla silmenin engellenmesi, Apple geçişinde eski seferin korunması, dört kaynak sınırı ve gece yarısı yenilemesi geçti. Test dosyası tests/cloud-rewards-audit.cjs.

Canlı sunucunun sağlık isteği olumlu döndü. Bu sonuç bir oyuncunun hesabının mevcut olduğunu kanıtlamaz. Gerçek reklam, ücretli işlem, cihazlar arası aynı hesap, uygulama zorla kapatıldığında kayıt ve zayıf ağ altındaki savaş dönüşü fiziksel cihazlarda sınanmadan tam sürüm onayı verilmemeli. Canlı dağıtım veya mağaza işlemi yapılmadı.
