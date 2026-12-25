# Türkiye Fethi · Kalıcı Cloudflare Workers + D1 Sunucusu

Geçici `chatgpt.site` adresini kendi kalıcı **`workers.dev`** veya özel alan adınıza (`api.turkiyefethi.com`) taşımak için 3 komut:

```powershell
cd "C:\Users\ERHAN\source\turkiye-fethi\cloud-worker"
npm install
npx wrangler login
npx wrangler d1 create turkiye-fethi-db
```

1. Çıkan **`database_id`** değerini `wrangler.toml` dosyasındaki `REPLACE_WITH_YOUR_D1_DATABASE_ID` yerine yapıştırın.
2. Şemayı oluşturun ve Worker'ı yayınlayın:

```powershell
npm run db:init
npm run deploy
```

3. Çıkan kalıcı adresi (ör. `https://turkiye-fethi-cloud.<hesabiniz>.workers.dev`) bana iletin; şu 3 noktayı tek seferde güncelleyeyim:
   - `resources/js/game/cloud22.ts` (`HOST`)
   - `ios-bridge/CloudBridge.swift` (`allowedHost`)
   - `phone/index.html` (`connect-src`)

## Özellikler
- Tüm ittifak, bulut kayıt, davet kodu, haftalık Kızılhisar kuşatması ve çevrim içi sıralama (`/api/akin/rankings`) işlemleri
- Apple Kuralı `5.1.1(v)` sunucu tarafı hesap silme (`op: "deleteAccount"`)
- `/health` durum kontrolü ve CORS desteği
- Ücretsiz Cloudflare kotası: günde **100.000 istek**, D1 **5 GB depolama**
