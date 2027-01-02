// Cross-Platform Store & In-App Purchase Layer (Google Play Billing v8, Apple StoreKit 2, Steam/Epic, Web)
// 4 separate $0.99 USD permanent packages + ad-blocking & restore flow.

import { L } from './i18n'

export type StoreSku = 'tf_no_ads' | 'tf_instant_attack' | 'tf_instant_train' | 'tf_second_army'

export interface Entitlements {
  noAds: boolean
  instantAttack: boolean
  instantTrain: boolean
  secondArmy: boolean
}

export interface StorePackage {
  sku: StoreSku
  key: keyof Entitlements
  title: string
  subtitle: string
  desc: string
  priceUsd: string
  badge: string
}

export const STORE_PACKAGES: StorePackage[] = [
  {
    sku: 'tf_no_ads',
    key: 'noAds',
    title: 'Reklamsız Sürüm',
    subtitle: 'Kesintisiz Fetih Deneyimi',
    desc: 'Reklam gösterilmez; destekleri videosuz alırsın. Günde dört kaynak için toplam 10 hak ve 3 sandık. Her hak İç Kale seviyesine göre 150–1.500 kaynak verir. İnşaat ve sefer desteklerinin kendi koşulları korunur.',
    priceUsd: '$0.99',
    badge: 'REKLAMSIZ',
  },
  {
    sku: 'tf_instant_attack',
    key: 'instantAttack',
    title: 'Yıldırım Sefer Paketi',
    subtitle: 'Anında Kuşatma (0 sn Yürüyüş)',
    desc: 'Deniz seferleri hariç, elçi ulaşmış sınır kalelerine yol süresi beklemeden anında saldırı başlatır. Reklamla hızlandırma butonunu kaldırır.',
    priceUsd: '$0.99',
    badge: 'ANINDA SALDIRI',
  },
  {
    sku: 'tf_instant_train',
    key: 'instantTrain',
    title: 'Hızlı Kışla Paketi',
    subtitle: 'Asker Eğitim Süresi = 0 sn',
    desc: 'Altın, erzak ve ordu kapasiten olduğu sürece bekleme süresi olmadan anında birlik yetiştirirsin.',
    priceUsd: '$0.99',
    badge: 'ANINDA EĞİTİM',
  },
  {
    sku: 'tf_second_army',
    key: 'secondArmy',
    title: '2. Ordu & Çift Kuşatma',
    subtitle: 'İki Bağımsız Sefer Kolu',
    desc: 'İkinci ordu için ayrı asker kapasitesi açar. İki hedefe birlik gönderebilirsin; varan orduların kuşatmalarını sırayla yönetirsin.',
    priceUsd: '$0.99',
    badge: '2. ORDU',
  },
]

export function defaultEntitlements(): Entitlements {
  return { noAds: false, instantAttack: false, instantTrain: false, secondArmy: false }
}

export type PlatformKind = 'android' | 'ios' | 'macos' | 'desktop' | 'web'

export function detectPlatform(): PlatformKind {
  if (typeof window === 'undefined') return 'web'
  const w = window as any
  if (w.Akin?.buyProduct || w.Akin?.playGamesSignIn) return 'android'
  if (w.AkinDesktop?.billing) return 'desktop'
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : ''
  const plat = typeof navigator !== 'undefined' ? navigator.platform || '' : ''
  const maxTouch = typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0
  if (/iPhone|iPad|iPod/i.test(ua) || (plat === 'MacIntel' && maxTouch > 1)) return 'ios'
  if (/Macintosh|Mac OS X/i.test(ua)) return 'macos'
  return 'web'
}

export function isAppleDevice(): boolean {
  const p = detectPlatform()
  return p === 'ios' || p === 'macos'
}

export function platformStoreLabel(): string {
  const p = detectPlatform()
  if (p === 'android') return L('Google Play Mağazası', 'Google Play Store')
  if (p === 'ios' || p === 'macos') return 'Apple App Store'
  if (p === 'desktop') return L('PC / Steam / Epic Mağazası', 'PC / Steam / Epic Store')
  return L('Çoklu Platform Mağaza', 'Multi-Platform Store')
}

export interface PurchaseResult {
  ok: boolean
  sku?: StoreSku
  skus?: StoreSku[]
  message: string
}

export function triggerNativePurchase(sku: StoreSku): PurchaseResult {
  const w = window as any
  if (w.Akin?.buyProduct) {
    try {
      w.Akin.buyProduct(sku)
      return { ok: true, sku, message: L('Google Play ödeme penceresi açılıyor…', 'Opening Google Play checkout…') }
    } catch {
      return { ok: false, message: L('Google Play Faturalandırma başlatılamadı.', 'Failed to launch Google Play Billing.') }
    }
  }
  if (w.webkit?.messageHandlers?.akinBilling) {
    try {
      w.webkit.messageHandlers.akinBilling.postMessage({ action: 'buy', sku })
      return { ok: true, sku, message: L('App Store ödeme penceresi açılıyor…', 'Opening App Store checkout…') }
    } catch {
      return { ok: false, message: L('App Store ödemesi başlatılamadı.', 'Failed to launch App Store checkout.') }
    }
  }
  if (w.AkinDesktop?.billing?.buy) {
    try {
      w.AkinDesktop.billing.buy(sku)
      return { ok: true, sku, message: L('Mağaza ödeme penceresi açılıyor…', 'Opening store checkout…') }
    } catch {
      return { ok: false, message: L('Masaüstü mağaza bağlantısı kurulamadı.', 'Could not connect to the desktop store.') }
    }
  }
  return {
    ok: false,
    message: L(
      'Satın alma Google Play, App Store veya Steam/Epic uygulamasında aktiftir. Ürün kodu hazır: ' + sku,
      'Purchases are active inside the Google Play, App Store, or Steam/Epic app. Product SKU ready: ' + sku
    ),
  }
}

export function triggerNativeRestore(): PurchaseResult {
  const w = window as any
  if (w.Akin?.restorePurchases) {
    try {
      w.Akin.restorePurchases()
      return { ok: true, message: L('Google Play satın alımları kontrol ediliyor…', 'Checking Google Play purchases…') }
    } catch {
      return { ok: false, message: L('Geri yükleme başlatılamadı.', 'Failed to start purchase restore.') }
    }
  }
  if (w.webkit?.messageHandlers?.akinBilling) {
    try {
      w.webkit.messageHandlers.akinBilling.postMessage({ action: 'restore' })
      return { ok: true, message: L('App Store satın alımları geri yükleniyor…', 'Restoring App Store purchases…') }
    } catch {
      return { ok: false, message: L('App Store geri yükleme başlatılamadı.', 'Failed to restore App Store purchases.') }
    }
  }
  if (w.AkinDesktop?.billing?.restore) {
    try {
      w.AkinDesktop.billing.restore()
      return { ok: true, message: L('Satın alımlar kontrol ediliyor…', 'Checking purchases…') }
    } catch {
      return { ok: false, message: L('Masaüstü mağaza geri yükleme başarısız.', 'Desktop store restore failed.') }
    }
  }
  return {
    ok: false,
    message: L(
      'Geri yükleme yüklü mağaza uygulamasında (Google Play / App Store / Steam) çalışır.',
      'Restore works inside the installed store app (Google Play / App Store / Steam).'
    ),
  }
}

export function triggerNativeLoadPrices() {
  try {
    const w = window as any
    if (w.Akin?.loadStorePrices) w.Akin.loadStorePrices()
    if (w.webkit?.messageHandlers?.akinBilling) {
      w.webkit.messageHandlers.akinBilling.postMessage({ action: 'prices' })
    }
  } catch {}
}

// Query ownership only after the game listener exists; failed/offline queries never revoke access.
export function checkNativePurchases(){
 const w=window as any
 try{
  const cached=w.Akin?.purchaseStatus?.()
  if(cached)window.dispatchEvent(new CustomEvent('akin-purchase',{detail:cached}))
  w.Akin?.checkPurchases?.()
  w.webkit?.messageHandlers?.akinBilling?.postMessage({action:'check'})
 }catch{}
}

export function syncNoAdsToNative(noAds: boolean) {
  try {
    const w = window as any
    if (w.Akin?.setNoAds) w.Akin.setNoAds(!!noAds)
    if (w.webkit?.messageHandlers?.akinAds) w.webkit.messageHandlers.akinAds.postMessage({ noAds: !!noAds })
  } catch {}
}

export function maybeShowInterstitial(noAds: boolean) {
  if (noAds) return
  try {
    const w = window as any
    if (w.Akin?.showInterstitial) w.Akin.showInterstitial()
  } catch {}
}
