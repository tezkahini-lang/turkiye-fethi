# Codemagic & App Store Connect Yayın Rehberi (Türkiye Fethi · iOS)

## 1. "Unable to Add for Review" — 3 Engelin Hızlı Çözümü

1. **You must enter a Privacy Policy URL in App Privacy**
   - App Store Connect → **App Privacy** sayfasına gidin.
   - **Privacy Policy URL** alanına yapıştırın:
     `https://comforting-florentine-d5a583.netlify.app/privacy.html`

2. **An Admin must provide information about the app's privacy practices in App Privacy**
   - **Get Started → Yes, we collect data from this app** seçin.
   - İşaretlenecek başlıklar (yayınlanan gizlilik politikasıyla birebir uyumlu):
     - **Identifiers → User ID** *(App Functionality — isteğe bağlı bulut kayıt & Apple ile Giriş için)*
     - **Identifiers → Device ID** *(Third-Party Advertising — AdMob için)*
     - **Usage Data → Advertising Data** *(Third-Party Advertising — AdMob için)*
     - **Usage Data → Product Interaction** *(App Functionality — oyun ilerlemesi/sıralama)*
     - **Contact Info → Name / Email Address** *(yalnızca Sign in with Apple ile kullanıcı paylaşırsa — App Functionality, **Not linked to tracking**)*
   - Sağ üstteki **Publish** düğmesine basın!

3. **You must choose a build**
   - Bu proje klasöründeki **`codemagic.yaml`** ile Codemagic üzerinden imzalı `.ipa` derlenip otomatik olarak TestFlight / App Store Connect (`6851871167`) içine yüklenir.

---

## 2. Apple Developer & Sign in with Apple Ön Ayarı (1 Kere)

1. [Apple Developer Identifiers](https://developer.apple.com/account/resources/identifiers/list) sayfasını açın.
2. **`tr.fetih.akin`** App ID'sine tıklayın.
3. **`Sign in with Apple`** kutusunu işaretleyin (`Enable as a primary App ID`) → **Save**.
4. Aynı ekranda **`In-App Purchase`** kutusunun da işaretli olduğundan emin olun.

---

## 3. Codemagic Kurulumu (Mac Gerektirmez!)

1. Proje klasörünü **GitHub / GitLab / Bitbucket** üzerindeki özel (private) bir depoya yükleyin (`.local/` ve `node_modules/` zaten `.gitignore` içindedir).
2. [Codemagic](https://codemagic.io/) hesabınıza giriş yapın:
   - **Teams → Integrations → App Store Connect** bölümünden Apple App Store Connect API Key (`.p8`, **Issuer ID**, **Key ID**) ekleyin ve adına **`codemagic`** verin.
   - Repoyu Codemagic'e bağlayın — **`codemagic.yaml`** otomatik algılanacaktır.
   - **`ios-appstore-release`** workflow'unu seçip **Start new build** deyin.
3. Yaklaşık **6–10 dakika** içinde Codemagic:
   - `v0.87` oyun paketini derler (`dist-app`),
   - Capacitor iOS projesini oluşturur,
   - `ios-bridge/` içindeki **Sign in with Apple**, **Keychain**, **StoreKit 2 (4 IAP)** ve **Cloud Save Proxy** Swift dosyalarını ekler,
   - `1024×1024` simgeyi ve `Info.plist` ayarlarını (`ITSAppUsesNonExemptEncryption=false`, yatay ekran) işler,
   - İmzalı **`.ipa`** paketini doğrudan App Store Connect **`6851871167`** hesabınıza yükler!
4. Yükleme bittikten 5–10 dk sonra App Store Connect → **1.0 Prepare for Submission → Build** bölümünde **Build 85** görünecek; seçip **Add for Review** diyebilirsiniz.

---

## 4. Eklenen Yerel iOS Özellikleri (`ios-bridge/`)

- **`AppleAuthBridge.swift`:** Gerçek **Sign in with Apple** (`ASAuthorizationAppleIDProvider`), iOS **Keychain** oturum/kurtarma anahtarı saklama, oturum kontrolü, çıkış ve **Apple Kuralı 5.1.1(v) Hesap Silme** (`deleteAccount`).
- **`StoreKit2Bridge.swift`:** 4 kalıcı paketin tamamı (`tf_no_ads`, `tf_instant_attack`, `tf_instant_train`, `tf_second_army`), canlı işlem dinleyici ve **Satın Alımları Geri Yükle**.
- **`CloudBridge.swift`:** iOS `WKWebView` için CORS sorunsuz `URLSession` bulut kayıt, ittifak ve sıralama köprüsü.
- **`MainViewController.swift`:** Yatay ekran kilidi, çentik (`safe-area`) aktarımı, tam ekran gizli durum çubuğu ve tüm köprü kayıtları.
