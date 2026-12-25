// Screen-proportional linear UI scaling & cross-platform safe-area (Android Cutout/NavBar + iOS Notch/Dynamic Island + PC/Mac)

export interface SafeInsets {
  top: number
  right: number
  bottom: number
  left: number
}

const nativeInsets: SafeInsets = { top: 0, right: 0, bottom: 0, left: 0 }
let installed = false
let rafId = 0

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

function writeInsets() {
  if (typeof document === 'undefined') return
  const root = document.documentElement.style
  root.setProperty('--safe-top', `${Math.max(0, Math.round(nativeInsets.top))}px`)
  root.setProperty('--safe-right', `${Math.max(0, Math.round(nativeInsets.right))}px`)
  root.setProperty('--safe-bottom', `${Math.max(0, Math.round(nativeInsets.bottom))}px`)
  root.setProperty('--safe-left', `${Math.max(0, Math.round(nativeInsets.left))}px`)
}

export function applyNativeInsets(raw: unknown) {
  try {
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (!obj || typeof obj !== 'object') return
    const v = obj as Partial<SafeInsets>
    nativeInsets.top = Number.isFinite(v.top) ? Math.max(0, Number(v.top)) : 0
    nativeInsets.right = Number.isFinite(v.right) ? Math.max(0, Number(v.right)) : 0
    nativeInsets.bottom = Number.isFinite(v.bottom) ? Math.max(0, Number(v.bottom)) : 0
    nativeInsets.left = Number.isFinite(v.left) ? Math.max(0, Number(v.left)) : 0
    writeInsets()
    scheduleScaleUpdate()
  } catch {}
}

export function updateUiScale() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  const vv = window.visualViewport
  const vw = Math.max(280, Math.round(vv ? vv.width : window.innerWidth))
  const vh = Math.max(240, Math.round(vv ? vv.height : window.innerHeight))

  const usableW = Math.max(260, vw - nativeInsets.left - nativeInsets.right)
  const usableH = Math.max(220, vh - nativeInsets.top - nativeInsets.bottom)
  const aspect = usableW / usableH
  const isPortraitLike = aspect < 1.1

  // Purely linear screen-driven scale:
  // - Small phones (568x320 / 640x360) -> ~0.78 - 0.87
  // - Standard landscape phones (844x390 / 915x412) -> ~0.95 - 1.02
  // - Tablets & Desktop / Mac (1024x768 -> 1920x1080+) -> ~1.12 - 1.28 (capped so 4K monitors stay crisp)
  // - Portrait / Square Foldables (360x800 / 600x600) -> ~0.88 - 1.14
  const rawScale = isPortraitLike
    ? Math.min(usableW / 390, usableH / 680)
    : Math.min(usableW / 844, usableH / 412)

  const scale = Number(clamp(rawScale, 0.76, 1.28).toFixed(4))
  const root = document.documentElement
  root.style.setProperty('--vw', `${vw}px`)
  root.style.setProperty('--vh', `${vh}px`)
  root.style.setProperty('--ui-scale', String(scale))
  root.dataset.layout = isPortraitLike ? 'portrait' : 'landscape'
}

function scheduleScaleUpdate() {
  if (typeof window === 'undefined') return
  if (rafId) cancelAnimationFrame(rafId)
  rafId = requestAnimationFrame(() => {
    rafId = 0
    updateUiScale()
  })
}

export function initUiScale() {
  if (typeof window === 'undefined' || installed) return
  installed = true
  ;(window as any).applyNativeInsets = applyNativeInsets

  // Pull native Android cutout/navbar insets synchronously before first paint if running inside APK
  try {
    const raw = (window as any).Akin?.safeInsets?.()
    if (raw) applyNativeInsets(raw)
    else writeInsets()
  } catch {
    writeInsets()
  }

  updateUiScale()
  window.addEventListener('resize', scheduleScaleUpdate, { passive: true })
  window.addEventListener('orientationchange', scheduleScaleUpdate, { passive: true })
  window.visualViewport?.addEventListener('resize', scheduleScaleUpdate, { passive: true })
}
