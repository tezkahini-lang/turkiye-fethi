<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { Gamepad2, CheckCircle2, RefreshCw, Smartphone, LogOut, Trash2, X } from 'lucide-vue-next'
import { isAppleDevice } from './game/platformStore'
import { cloud, deleteCloudAccount, linkAppleCloudAccount } from './game/cloud22'
import { L } from './game/i18n'

const props = defineProps<{ state?: any }>()

const native = (window as any).Akin
const appleBridge = (window as any).webkit?.messageHandlers?.appleAuth
const isAndroid = !!native?.playGamesSignIn
const isApple = !isAndroid && (isAppleDevice() || !!appleBridge)
const available = isAndroid || isApple

const status = ref('idle')
const name = ref('')
const email = ref('')
const userId = ref('')
const message = ref('')
const deleteConfirm = ref(false)
const deleting = ref(false)
let linking = false

let confirmedAppleKey=''
function persistAppleUser(u: { userId?: string; name?: string; email?: string; recoveryKey?: string }) {
  try {
    const payload = {
      userId: u.userId || userId.value || '',
      name: u.name || name.value || L('Apple Oyuncusu', 'Apple Player'),
      email: u.email || email.value || '',
      connectedAt: Date.now(),
    }
    localStorage.setItem('tf-apple-user', JSON.stringify(payload))
    if (u.recoveryKey && /^[a-f0-9]{48}$/i.test(u.recoveryKey)) {
      localStorage.setItem('tf22-apple-key', u.recoveryKey.toLowerCase())
    }
  } catch {}
}

function update(raw: unknown) {
  try {
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw
    if (!value || typeof value !== 'object') return
    const v = value as any
    if (!['idle', 'busy', 'connected', 'error', 'unavailable', 'signedOut', 'deleted'].includes(v.status)) return
    if (v.status === 'signedOut' || v.status === 'deleted') {
      status.value = 'idle'
      name.value = ''
      email.value = ''
      userId.value = ''
      try { localStorage.removeItem('tf-apple-user') } catch {}
      if (v.status === 'deleted') {
        message.value = L('Hesap silme tamamlandı. Yerel seferin korunuyor.', 'Account deletion completed. Your offline campaign is retained.')
        deleteConfirm.value = false
        deleting.value = false
      } else {
        message.value = L('Apple oturumu kapatıldı.', 'Signed out of Apple ID.')
      }
      return
    }
    status.value = v.status
    if (typeof v.name === 'string' && v.name) name.value = v.name
    if (typeof v.email === 'string') email.value = v.email
    if (typeof v.userId === 'string') userId.value = v.userId
    if (typeof v.message === 'string') message.value = v.message
    if(isApple)confirmedAppleKey=v.status==='connected'&&typeof v.recoveryKey==='string'?v.recoveryKey.toLowerCase():''
    if (isApple && v.status === 'connected') {
      persistAppleUser({ userId: v.userId, name: v.name, email: v.email, recoveryKey: v.recoveryKey })
      window.dispatchEvent(new CustomEvent('akin-apple-connected', { detail: { userId: userId.value, name: name.value, email: email.value } }))
      if (v.recoveryKey && !cloud.user && props.state && !linking && !cloud.deleting) {
        linking = true
        linkAppleCloudAccount(name.value, v.recoveryKey, props.state).then((res) => {
          if (res.ok) {
            message.value = res.created
              ? L('Apple kimliğinle bulut hesabın oluşturuldu ve eşitlendi!', 'Cloud account created with Apple ID & synced!')
              : L('Apple kimliğinle bulut kaydın geri yüklendi ve eşitlendi!', 'Cloud save restored with Apple ID & synced!')
          }
          else message.value = res.error || L('Bulut bağlantısı kurulamadı. Kaydın korunuyor.', 'Cloud connection failed. Your save is retained.')
        }).finally(() => { linking = false })
      }
    }
  } catch {}
}

function receive(event: Event) {
  update((event as CustomEvent).detail)
}

function refresh() {
  if (isAndroid) {
    try { update(native.playGamesStatus()) } catch {}
    return
  }
  if (isApple) {
    try {
      const saved = localStorage.getItem('tf-apple-user')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed && (parsed.userId || parsed.name)) {
          status.value = 'connected'
          name.value = parsed.name || L('Apple Oyuncusu', 'Apple Player')
          email.value = parsed.email || ''
          userId.value = parsed.userId || ''
        }
      }
    } catch {}
    if (appleBridge) {
      try { appleBridge.postMessage({ action: 'check' }) } catch {}
    }
  }
}

async function signIn() {
  if (status.value === 'busy') return
  status.value = 'busy'
  message.value = ''
  if (isAndroid) {
    try {
      native.playGamesSignIn()
    } catch {
      status.value = 'error'
      message.value = L('Bağlantı kurulamadı. Seferine devam edebilirsin.', 'Could not connect. You can continue your campaign.')
    }
    return
  }
  if (isApple) {
    if (appleBridge) {
      try {
        appleBridge.postMessage({ action: 'signIn' })
        return
      } catch {}
    }
    const appleJs = (window as any).AppleID
    if (appleJs?.auth?.signIn) {
      try {
        const res = await appleJs.auth.signIn()
        const nm = res?.user?.name?.firstName || L('Apple Oyuncusu', 'Apple Player')
        const em = res?.user?.email || ''
        status.value = 'connected'
        name.value = nm
        email.value = em
        message.value = L('Apple kimliğin bağlandı ve hesabın hazır.', 'Apple ID connected and account ready.')
        persistAppleUser({ name: nm, email: em })
        return
      } catch {
        status.value = 'idle'
        message.value = L('Apple girişi iptal edildi.', 'Apple Sign-In canceled.')
        return
      }
    }
    status.value = 'idle'
    message.value = L(
      'Apple ile Giriş (Sign in with Apple) iOS/macOS App Store sürümünde aktiftir; mevcut kaydın cihazda güvenle saklanır.',
      'Sign in with Apple is active in the iOS/macOS App Store build; your progress is safely saved locally.'
    )
  }
}

function signOutApple() {
  if (appleBridge) {
    try { appleBridge.postMessage({ action: 'signOut' }); return } catch {}
  }
  update({ status: 'signedOut' })
}

async function confirmDeleteApple() {
  if(deleting.value)return
  deleting.value=true
  const res = await deleteCloudAccount(confirmedAppleKey)
  if(!res.ok){
    deleting.value=false
    message.value=res.error||L('Hesap silinemedi. Bağlantını kontrol edip tekrar dene; anahtarın korundu.', 'Could not delete account. Check your connection and retry; your key is retained.')
    return
  }
  if (appleBridge) {
    try { appleBridge.postMessage({ action: 'deleteAccount', cloudDeletionConfirmed: true }); return } catch {}
  }
  status.value = 'idle'
  name.value = ''
  email.value = ''
  userId.value = ''
  deleteConfirm.value = false
  deleting.value=false
  message.value=L('Hesap silme tamamlandı. Yerel seferin korunuyor.', 'Account deletion completed. Your offline campaign is retained.')
}

onMounted(() => {
  if (!available) return
  window.addEventListener('akin-play-games', receive)
  window.addEventListener('akin-apple-auth', receive)
  document.addEventListener('visibilitychange', refresh)
  refresh()
  if (isAndroid) {
    try { native.playGamesCheck() } catch {}
  }
})
onUnmounted(() => {
  window.removeEventListener('akin-play-games', receive)
  window.removeEventListener('akin-apple-auth', receive)
  document.removeEventListener('visibilitychange', refresh)
})
</script>

<template>
  <section
    v-if="available"
    class="play-games-account"
    :class="{ apple: isApple }"
    :aria-label="isApple ? L('Apple ile Giriş', 'Sign in with Apple') : L('Google Play Oyunlar', 'Google Play Games')"
  >
    <component :is="isApple ? Smartphone : Gamepad2" :size="22" class="play-icon" />
    <div class="play-profile">
      <b>{{ isApple ? L('Apple ile Giriş', 'Sign in with Apple') : L('Google Play Oyunlar', 'Google Play Games') }}</b>
      <small v-if="status === 'connected'">
        <CheckCircle2 :size="13" />
        {{ name || L('Oyuncu profili', 'Player profile') }} · {{ L('Bağlı', 'Connected') }}
        <template v-if="email"> · {{ email }}</template>
      </small>
      <small v-else>
        {{ isApple
          ? L('Hesabın ve seferin Apple kimliğinle güvenle eşlenir.', 'Your account and campaign are securely linked with your Apple ID.')
          : L('Seferin ve komutan hesabın Google Play hesabınla korunur.', 'Your campaign and profile are linked with Google Play.')
        }}
      </small>
    </div>

    <button
      v-if="status !== 'connected'"
      type="button"
      :class="{ 'apple-signin-btn': isApple }"
      :disabled="status === 'busy' || status === 'unavailable'"
      @click="signIn"
    >
      <RefreshCw v-if="status === 'busy'" :size="15" />
      {{ status === 'busy'
        ? L('Bağlanıyor…', 'Connecting…')
        : isApple
          ? L('Apple ile Giriş Yap', 'Sign in with Apple')
          : L('Giriş yap', 'Sign In')
      }}
    </button>

    <div v-else class="apple-actions">
      <span class="play-connected"><CheckCircle2 :size="20" /></span>
      <template v-if="isApple">
        <button type="button" class="mini-out" @click="signOutApple" :title="L('Çıkış Yap', 'Sign Out')">
          <LogOut :size="13" /> {{ L('Çıkış', 'Sign Out') }}
        </button>
        <button type="button" class="mini-del" @click="deleteConfirm = true" :title="L('Hesabı Sil', 'Delete Account')">
          <Trash2 :size="13" /> {{ L('Sil', 'Delete') }}
        </button>
      </template>
    </div>

    <div v-if="deleteConfirm" class="del-confirm" role="alertdialog" :aria-label="L('Hesap silme onayı', 'Delete account confirmation')">
      <p>{{ L('Apple ile bağlı bulut hesabını ve sunucudaki seferini kalıcı olarak silmek istiyor musun? Yerel seferin bu cihazda kalır.', 'Permanently delete the Apple-linked cloud account and its server save? Your local campaign will remain on this device.') }}</p>
      <div class="del-btns">
        <button type="button" class="mini-out" @click="deleteConfirm = false"><X :size="13" /> {{ L('Vazgeç', 'Cancel') }}</button>
        <button type="button" class="mini-del-solid" :disabled="deleting" @click="confirmDeleteApple"><Trash2 :size="13" /> {{ deleting ? L('Siliniyor…','Deleting…') : L('Kalıcı Sil', 'Delete Account') }}</button>
      </div>
    </div>

    <small class="play-note" role="status" v-if="message">{{ message }}</small>
    <small class="play-note" v-else-if="cloud.user">
      {{ L('Bulut profili aktif:', 'Cloud profile active:') }} <b>{{ cloud.user }}</b>
    </small>
    <small class="play-note" v-else>
      {{ L('İsteğe bağlı bulut yedeği İttifak → Bulut Kayıt & Hesap sekmesinden yönetilir.', 'Optional cloud backups are managed in Alliance → Cloud Save & Account.') }}
    </small>
  </section>
</template>

<style scoped>
.play-games-account{display:flex;align-items:center;gap:var(--gap-sm);flex-wrap:wrap;text-align:left;margin:4px 0 0;padding:calc(8px * var(--ui-scale)) calc(11px * var(--ui-scale));width:100%;box-sizing:border-box;border:1px solid #78b88255;border-radius:var(--btn-r);background:#102a23;color:#eaf4e6;font-family:var(--font-ui)}
.play-games-account.apple{background:#12151a;border-color:rgba(255,255,255,.32);color:#f4f6f9}
.play-games-account.apple .play-icon,.play-games-account.apple .play-connected{color:#ffffff}
.play-games-account.apple .apple-signin-btn{background:#ffffff;color:#000000;border:1px solid #ffffff;font-weight:700}
.play-icon,.play-connected{color:#a5d784;flex-shrink:0}
.play-profile{flex:1;min-width:120px}
.play-profile b{display:block;font-size:var(--fs-sm)}
.play-profile small{display:flex;align-items:center;gap:4px;font-size:var(--fs-xs);color:#c2d3c2;margin-top:2px;flex-wrap:wrap}
.play-games-account button{display:inline-flex;align-items:center;gap:5px;min-height:var(--btn-h-md);padding:var(--btn-py) var(--btn-px);border:1px solid #83b87b;background:#c5e4a6;color:#17331c;border-radius:var(--btn-r);font-family:var(--font-ui);font-weight:700;font-size:var(--fs-xs);cursor:pointer}
.play-games-account button:disabled{opacity:.6;cursor:default}
.apple-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.play-games-account .mini-out{min-height:30px;padding:4px 9px;background:#232a34;border-color:#536073;color:#e7edf5}
.play-games-account .mini-del{min-height:30px;padding:4px 9px;background:#3a191e;border-color:#9e424c;color:#ffc4ca}
.play-games-account .mini-del-solid{min-height:30px;padding:4px 10px;background:#b52b39;border-color:#ff8f99;color:#fff}
.del-confirm{flex-basis:100%;display:grid;gap:6px;padding:8px 10px;border-radius:9px;background:#231318;border:1px solid #a8404b;color:#ffe2e6}
.del-confirm p{margin:0;font-size:var(--fs-xs);line-height:1.35}
.del-btns{display:flex;gap:6px;justify-content:flex-end}
.play-note{flex-basis:100%;font-size:var(--fs-2xs);line-height:1.35;color:#b5c8b8}
</style>
