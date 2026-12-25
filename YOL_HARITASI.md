# Türkiye Fethi | Ürün ve geliştirme yol haritası

14 Aralık 2026 · [Şehir Fetih Oyunu konuşması](https://chatgpt.com/c/6b20375e-c494-83eb-a45c-f0e0c19957c3)

**İlk başarı ölçütü** — Oyuncu izinli bir ilçede başlar, komşusunu öğrenir, sınavı geçer, tur bazlı mücadeleyi kazanır ve yeniden giriş yaptığında iki ilçesini de haritada görür.

## 1. Konuşmanın gelişimi

| Adım | Plana yansıması |
|---|---|
| İlk fikir | Fethedilen yerin coğrafyası, tarihi, ekonomisi ve kültürü öğretilir. |
| Oyun ve platform tercihi | Hibrit strateji, Türkiye'nin 81 ili ve ilçeleri, web ve mobil. |
| Oyun biçimi | Gerçekçi harita ve arayüz, tur bazlı savaş, kalıcı dünya ve ayrı sezonlar. |
| Genişleme kuralları | Belirli illerde bir ilçeden başlama, komşuluk, öğrenme, tekrar denenebilir sınav, bilgi çarpanı, önemli illerin sırayla açılması ve üç ölçekte sıralama. |
| Kesinleştirilen üç kural | İl merkezi ve stratejik ilçeler il fethinin ön koşuludur. Diğer ilçeler ayrı fethedilir. İl ve ilçe yönetimleri tamamen bağımsızdır. Vali bilgi, fetih, ekonomi ve askerî başarıdan oluşan karma puanla seçilir. |
| Belge talebi | Word derlemesinde eksik kalabilecek erken tasarım fikirleri için sohbetin kendisi esas alındı. |

### Eski taslaklardaki çelişkiler için öneriler

- **Öğrenme zamanı** — Sınav için gereken bilgiler fetih öncesinde erişilir. Fetih sonrasında ayrıntılı ansiklopedi, tekrar soruları ve ustalık görevleri açılır.
- **İller arası geçiş** — Sahip olunan ilçenin başka ildeki sınır komşusu hedeflenebilir. İllerin komşu olması tek başına uzaktaki ilçeyi açmaz. Önemli illerde ek ilerleme koşulu aranır. Harita kilidin nedenini açıklar.
- **Valilik** — İl hâkimiyeti ve valilik ayrı kaydedilir. İl mücadelesini kazanan hâkimiyeti alır. Uygun adaylar arasında en yüksek karma puan valiyi belirler. Aynı kişi iki rolü de üstlenebilir. Vali başkasının ilçe bütçesine, birliklerine ve sahipliğine müdahale edemez.

## 2. Teslim sırası

Proje klasöründe henüz kod yok. Takvim tek tam zamanlı geliştirici, kullanılabilir sınır verileri ve paralel içerik desteği varsayar. Süreler tahminidir. İlk pilot sonrası yeniden hesaplanır.

| Dönem | Çalışma | Aşamayı kapatan gösterim |
|---|---|---|
| 1. hafta | Kurulum, veri kaynağı ve lisans incelemesi, gerçekçi harita örneği, oyuncu ve yönetici rolleri | Kayıt ve giriş çalışır. Pilot sınırlar görüntülenir. Kaynak, tarih ve kullanım koşulları kayıtlıdır. |
| 2–3. hafta | 81 il ve ilçeler için veri aktarımı, komşuluk, harita katmanları, başlangıç seçimi | Yakınlaşınca ilçeler görünür. Yönetici bir başlangıcı kapatınca yeni oyuncu onu seçemez. Yeniden girişte sahiplik korunur. |
| 4. hafta | Kaynaklı dersler, soru editörü, sınav ve tekrar | Başarısız deneme kaynak tüketmez. Yeni sorularla tekrar yapılır. Başarı yalnızca ilgili hedef için geçerlidir. |
| 5–6. hafta | Basit kaynak bütçesi, tur bazlı oyun, sonuç raporu, sahiplik geçmişi | İlk komşu fethedilebilir. Sınav tek başına sahipliği değiştirmez. Aynı istek iki kez sonuç üretmez. |
| 7–8. hafta | Merkez ve stratejik ilçeler, il mücadelesi, önemli illerin açılması, ilçe ekonomisi | Gereken bölgeler eksikken il mücadelesi açılmaz. Kazanınca başka oyuncunun ilçesi onda kalır. Üretim ve harcama tutarlıdır. |
| 9–10. hafta | İlçe, il ve Türkiye sıralamaları, karma puan, vali yetkileri ve dönem değişimi | İki ayrı oyuncu il hâkimi ve vali olabilir. Puan dökümü görünür. Vali başka oyuncunun ilçesinde işlem yapamaz. |
| 11–12. hafta | Kalıcı dünyada kapalı çok oyunculu deneme, eşzamanlı işlemler, çevrimdışı savunma, yedekleme | Aynı hedefte tek geçerli sahip vardır. Bağlantı kesilince tur geri yüklenir. Yedekten dönüş denenir. |
| Pilot sonrası | Sezonlar, ülke çapında içerik, Android ve iOS testleri | Sezon bitince kalıcı dünya değişmez. Aynı hesapla web ve mobilde aynı ilerleme görünür. |

Ülke haritası ve veri modeli ilk teknik teslimde hedeflenir. Oynanabilir içerik önce bir bölgede sınanır. 12. hafta hedefi kapalı denemedir. Ülke çapında içerik hazırlama, yük testleri ve mağaza incelemeleri ayrıca planlanır.

## 3. İlk pilot

Önceki konuşmadaki örnekten hareketle Giresun / Dereli öneriliyor. Bölge, başlangıç ilçesini, doğrulanmış komşularını ve il merkezine uzanan bir rotayı içermeli. İl aşamasında stratejik ilçeler ve başka oyuncuda kalacak bağımsız bir ilçe eklenir. Rota gerçek sınırlar doğrulandıktan sonra belirlenir.

**Ekran sırası** — Dünya ve başlangıç seçimi → harita → ilçe kartı → öğrenme → sınav → tur ekranı → sonuç raporu → güncellenmiş harita. İl ve ilçe yönetimi ayrı ekranlardan yapılır.

### Kabul senaryosu

1. Yönetici izinli başlangıçları açar. A oyuncusu Dereli'de başlar. İl hâkimiyeti henüz boştur.
2. A komşu olmayan bir ilçeyi seçer. Kilit nedeni gösterilir. Sunucu doğrudan gönderilen isteği de reddeder.
3. A komşu ilçe için 7 doğru yapar. Kaynaklar ve sahiplik değişmez. Yanlışların açıklamasını görür.
4. A yeni denemede 9 doğru yapar. Önerilen ayarla %20 bonus alır. Bu bonus başka hedefe taşınmaz.
5. A mücadeleyi kazanır. Yeni komşular açılır. Sonuç tekrar gönderilirse ikinci kez puan verilmez.
6. A merkez ve stratejik ilçeleri aldıktan sonra ayrı il mücadelesini kazanır. B'nin diğer ilçesi B'de kalır.
7. B uygun adaylar arasında daha yüksek karma puana sahipse vali olur. A'nın ilçesini yönetemez. Sezon kapandığında kalıcı dünya etkilenmez.

## 4. Denge ve açık kararlar

Önceki yanıtlarda önerilen başlangıç değerleri yönetici panelinden düzenlenebilir. Bunlar oyuncu tarafından kesinleştirilmiş sayılar değildir.

| Ayar | İlk deneme değeri |
|---|---|
| İlçe sınavı | 10 sorudan en az 8 doğru. Başarısızlıkta kayıp yok. |
| Bilgi etkisi | 8 doğru için %10, 9 için %20, 10 için %30 |
| Vali puanı | Aynı il ve dönem için 0–100 ölçeğinde bilgi × 0,25 + fetih × 0,30 + ekonomi × 0,20 + askerî başarı × 0,25 |
| Stratejik zorluk | Yerel, bölgesel, stratejik, büyük merkez |
| Dönemler | Valilik için 7 gün, sezon için 60 gün. Testte kısa dönemlerle yenileme sınanır. |

| Karar zamanı | Açık konu | Önerilen yaklaşım |
|---|---|---|
| Harita aktarımı | Birden çok merkez ilçesi olan iller | Her il için gerekli merkez ilçelerini ayrı küme olarak tanımla. |
| Başlangıç | Aynı ilçeyi iki kişi seçerse | Dünya başına tek sahip. Dolu yerleri kapat, alternatif göster. |
| İlk mücadele | Başarılı sınavın geçerliliği | Tek hedefte tek mücadele. Bağlantı kesilirse aynı mücadeleyi sürdür. |
| İl aşaması | Stratejik ilçe kaybı | Hâkimiyeti yeniden değerlendir, şartlar eksikse il yetkilerini askıya al. Diğer ilçeleri koru. |
| Valilik | Adaylık ve eşitlik | İlde ilçesi bulunan aktif oyuncular. Eşitlikte bilgi puanı, ardından puana önce ulaşma. |
| Çok oyunculu deneme | Çevrimdışı oyuncu ve son ilçesini kaybeden oyuncu | Süre aşımında varsayılan savunma, son ilçe kaybında izinli bir noktadan yeniden başlama. |

## 5. İlk teknik teslimin iş listesi

Önceki teknik öneri Laravel/PHP, MySQL, Vue 3, TypeScript, MapLibre GL ve GeoJSON üzerine kuruluydu. İlk sürüm için tek uygulama içinde bağımsız modüller önerilir. İhtiyaca göre Redis, mobil paketlemede Capacitor, bildirimlerde Firebase değerlendirilebilir.

- [ ] Sunucu, web arayüzü, örnek ortam ayarları ve otomatik testleri kur.
- [ ] Kayıt, giriş, çıkış, oyuncu ve yönetici yetkilerini doğrula.
- [ ] İl, ilçe ve harita sürümü tablolarını oluştur. Verinin tarihini, lisansını ve atıf koşullarını kaydet.
- [ ] Sabit kimliklerle aktarım yap. Eksik, yinelenen ve geçersiz geometrileri raporla. İlçe sayısını kaynak sürümüyle karşılaştır.
- [ ] Komşuluğu ortak sınır uzunluğuna göre hesapla. Yalnız köşede değen bölgeleri ayır. İller arası sınırları ve özel geçişleri kontrol et.
- [ ] Ülke görünümünde illeri, yakınlaştırmada ilçeleri göster. Mobilde dokunma, arama ve geri dönüşü dene.
- [ ] Dünya, oyuncu, başlangıç, ilçe sahipliği, il hâkimiyeti ve valilik kayıtlarını ayır. Sahiplik geçmişini sakla.
- [ ] Yönetici başlangıç seçimini ve oyuncunun ilk ilçe kaydını tamamla. Eşzamanlı seçimde çift sahipliği engelle.
- [ ] Temiz kurulum, veri aktarımı, test sonuçları ve bilinen eksikleri belgele.

## 6. İçerik ve yayın ölçütleri

İçerik üretimi ilk haftada başlar. Her bölge için kısa ders, ayrıntılı ansiklopedi, kaynak, tarih, soru, seçenekler, doğru yanıt, açıklama ve editör onayı tutulur. Nüfus gibi değişken verilerde yıl belirtilir.

İlk öneri ilçe başına 30 onaylı sorudur. Altı ilçelik örnek pilot için 180 soru gerekir. Bu hacim 10 soruluk üç farklı denemeyi sınamaya yeter. Ülke genelindeki emek, pilotta ölçülen soru hazırlama süresiyle hesaplanır.

- Sunucu sınav, kaynak, tur, puan ve sahipliği doğrular. Doğru yanıtlar sınav tesliminden önce istemciye verilmez.
- Kalıcı dünya ve sezon kayıtları ayrıdır. Yönetici değişiklikleri ve puan hareketleri kaydedilir.
- Pilot sırasında ilk fethe kadar geçen süre, tekrar deneme oranı, kilitli hedeflerde oyunu bırakma ve ertesi gün bilgiyi hatırlama ölçülür.
- İlk kullanım testinde beş yeni oyuncudan en az dördünün yardım almadan komşusunu bulup sınava girmesi hedeflenir. Gerekirse önce harita ve yönlendirme düzeltilir.
- İttifaklar, loncalar, ticaret yolları, akademi, teknoloji ağacı, rütbeler, günlük görevler, tarihî senaryolar ve bağımsız eğitim modu pilot geri bildirimine göre sıralanır.
