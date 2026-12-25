<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import {
  Castle,
  ArrowRight,
  LogOut,
  ShieldCheck,
  Eye,
  EyeOff,
  Volume2,
  VolumeX,
  Sparkles,
  Pause,
  HelpCircle,
  Swords,
  GraduationCap,
  X,
  Film,
} from 'lucide-vue-next'
import Atlas from './Atlas.vue'
import GameHud from './components/GameHud.vue'
import OnboardingTour from './components/OnboardingTour.vue'
import IntroCinematic from './components/IntroCinematic.vue'
import { soundEnabled, motionPaused, toggleSound, toggleMotion, playSfx } from './game/fx'

type Player = { name: string; email: string; is_admin: boolean }
const player = ref<Player | null>(null)
const count = ref<number>()
const busy = ref(true)
const signup = ref(false)
const show = ref(false)
const error = ref('')
const introOpen = ref(false)
const tourOpen = ref(false)
const accountOpen = ref(false)
const form = ref({ name: '', email: '', password: '', password_confirmation: '' })

function openIntro() {
  playSfx('select')
  introOpen.value = true
}

function onIntroClose() {
  introOpen.value = false
  try {
    if (!localStorage.getItem('tf-tour-done')) {
      tourTimer = window.setTimeout(() => {
        tourOpen.value = true
      }, 450)
    }
  } catch {}
}

const bridge=(window as any).AkinSync
const mobileRealm=/FetihAd(Test)?\/18/.test(navigator.userAgent)
const cloud=ref<{revision:number,payload?:string,saved_at?:string}>()
const syncing=ref(false),syncText=ref('')
async function sync(action='view'){
 if(syncing.value)return
 syncing.value=true
 syncText.value=''
 try{
  if(action==='save'){
   if(!cloud.value||!confirm('Bu telefondaki Akın seferi hesap yedeğinin yerini alsın mı?'))return
   const payload=await new Promise<string>((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('Telefon kaydı okunamadı.')),4000)
    bridge.onmessage=(e:MessageEvent)=>{clearTimeout(timer);resolve(e.data)}
    bridge.postMessage('read')
   })
   cloud.value=await api('akin',{revision:cloud.value.revision,payload})
   syncText.value='Akın seferin yedeklendi.'
  }else if(action==='restore'){
   if(cloud.value?.payload&&confirm('Telefondaki Akın seferi seçilen yedekle değiştirilsin mi?'))bridge.postMessage('restore:'+cloud.value.payload)
  }else cloud.value=await api('akin')
 }catch(e){syncText.value=(e as Error).message}
 finally{syncing.value=false}
}
function toggleAccount() {
  if(!accountOpen.value&&bridge)sync()
  playSfx('click')
  accountOpen.value = !accountOpen.value
}

const guideCards = [
  { icon: Castle, title: 'Kale', text: 'Yapılara dokun, yükselt ve üretimi topla.' },
  { icon: Swords, title: 'Ordu', text: 'Birlik eğit, sınır kalesine kuşatma başlat.' },
  { icon: GraduationCap, title: 'Bilgi', text: 'Sınavı geç, orduna +%30’a kadar güç kat.' },
]

let tourTimer = 0

function openTour() {
  playSfx('select')
  tourOpen.value = true
}

async function api(path: string, body?: object) {
  const res = await fetch('/api/' + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-CSRF-TOKEN': document.querySelector<HTMLMetaElement>('meta[name=csrf-token]')!.content,
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (res.status === 401 && path === 'me') return null
  if (res.status === 204) return
  const data = await res.json().catch(() => null)
  if (!res.ok)
    throw Error(
      res.status === 429
        ? 'Çok fazla deneme. Bir dakika sonra tekrar dene.'
        : [409, 403].includes(res.status) && data?.message
          ? data.message
          : res.status === 419
            ? 'Oturum süresi doldu. Sayfayı yenile.'
            : data?.errors
              ? (Object.values(data.errors).flat()[0] as string)
              : 'İşlem tamamlanamadı. Yeniden dene.'
    )
  return data
}

async function session(action: string) {
  busy.value = true
  error.value = ''
  try {
    if (action === 'logout') {
      await api('logout', {})
      location.reload()
      return
    }
    const payload =
      action === 'register'
        ? form.value
        : action === 'login'
          ? { email: form.value.email, password: form.value.password }
          : undefined
    player.value = await api(action, payload)
    if (action !== 'me') {
      location.reload()
      return
    }
    if (player.value?.is_admin) count.value = (await api('admin/summary')).players
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Bağlantı kurulamadı.'
  } finally {
    busy.value = false
  }
}

function switchTab(value: boolean) {
  signup.value = value
  error.value = ''
  show.value = false
  form.value.password = form.value.password_confirmation = ''
}

onMounted(() => {
  session('me')
  if(mobileRealm)return
  try {
    if (!localStorage.getItem('tf-intro-seen')) {
      introOpen.value = true
    } else if (!localStorage.getItem('tf-tour-done')) {
      tourTimer = window.setTimeout(() => {
        tourOpen.value = true
      }, 950)
    }
  } catch {}
})

onBeforeUnmount(() => {
  clearTimeout(tourTimer)
})
</script>

<template>
  <GameHud />
  <IntroCinematic :open="introOpen" @close="onIntroClose" />
  <OnboardingTour :open="tourOpen" :signed="!!player" @close="tourOpen = false" />
  <header :class="{phone20:mobileRealm}">
    <div class="brand">
      <span class="crest"><Castle :size="20" /></span>
      <span>Türkiye Fethi <em class="tag">0.20</em></span>
    </div>
    <div class="header-tools">
      <a v-if="mobileRealm" class="secondary-btn" href="fetih://offline">Akın</a>
      <button type="button" class="pill-btn" @click="openIntro" title="Açılış jeneriğini izle" aria-label="Açılış jeneriğini izle">
        <Film :size="15" />
        <span>Jenerik</span>
      </button>
      <button type="button" class="pill-btn" @click="openTour" title="Oyun rehberini aç" aria-label="Oyun rehberini aç">
        <HelpCircle :size="16" />
        <span>Rehber</span>
      </button>
      <button
        type="button"
        class="pill-btn"
        @click="toggleSound"
        :title="soundEnabled ? 'Ses efektlerini kapat' : 'Ses efektlerini aç'"
        :aria-label="soundEnabled ? 'Ses efektlerini kapat' : 'Ses efektlerini aç'"
      >
        <component :is="soundEnabled ? Volume2 : VolumeX" :size="16" />
        <span>{{ soundEnabled ? 'Ses' : 'Sessiz' }}</span>
      </button>
      <button
        type="button"
        class="pill-btn"
        @click="toggleMotion"
        :title="motionPaused ? 'Ortam animasyonlarını oynat' : 'Ortam animasyonlarını duraklat'"
        :aria-label="motionPaused ? 'Ortam animasyonlarını oynat' : 'Ortam animasyonlarını duraklat'"
      >
        <component :is="motionPaused ? Sparkles : Pause" :size="15" />
        <span>{{ motionPaused ? 'Oynat' : 'Duraklat' }}</span>
      </button>
      <button v-if="player" type="button" class="user-pill" :aria-expanded="accountOpen" @click="toggleAccount" title="Komutan panelini aç / kapat">
        <ShieldCheck :size="15" />
        <span>{{ player.name }}</span>
      </button>
      <span v-else-if="!mobileRealm" class="version"><a href="#account">Giriş / Kayıt</a></span>
    </div>
  </header>
  <main :class="{ wide: !!player }">
    <Atlas v-if="!mobileRealm || player" :signed="!!player" :admin="!!player?.is_admin" :request="api" />

    <!-- Logged-out Login/Register Card -->
    <section v-if="!player" :class="{login20:mobileRealm}" class="card" id="account">
      <h2>{{ signup ? 'Hesap oluştur' : 'Oyuncu girişi' }}</h2>
      <div class="tabs">
        <button v-for="s in [false, true]" :key="String(s)" :aria-pressed="signup === s" @click="switchTab(s)" :disabled="busy">
          {{ s ? 'Kayıt ol' : 'Giriş yap' }}
        </button>
      </div>
      <form @submit.prevent="session(signup ? 'register' : 'login')">
        <label v-if="signup">
          Hanlık adı <small>Yalnızca Türkçe harfler · Sayı / Q, W, X yasak</small>
          <input v-model.trim="form.name" minlength="2" maxlength="28" required autocomplete="nickname" placeholder="Örn: Alparslan" />
          <span v-if="form.name" class="hanlik-preview">Oluşacak hesap: <b>{{ form.name.replace(/\s+hanl[ıi][ğg][ıi]$/i, '') }} Hanlığı</b></span>
        </label>
        <label>E-posta adresi<input type="email" v-model.trim="form.email" required autocomplete="email" placeholder="oyuncu@ornek.com" /></label>
        <label
          >Parola <small v-if="signup">En az 10 karakter</small>
          <span class="field"
            ><input v-model="form.password" :type="show ? 'text' : 'password'" :minlength="signup ? 10 : 1" required :autocomplete="signup ? 'new-password' : 'current-password'" />
            <button type="button" :aria-label="show ? 'Parolayı gizle' : 'Parolayı göster'" @click="show = !show">
              <component :is="show ? EyeOff : Eye" :size="18" /></button
          ></span>
        </label>
        <label v-if="signup">Parola tekrarı<input v-model="form.password_confirmation" :type="show ? 'text' : 'password'" required autocomplete="new-password" /></label>
        <button class="primary" :disabled="busy">{{ busy ? 'Bekle…' : signup ? 'Hesap oluştur' : 'Giriş yap' }} <ArrowRight :size="19" /></button>
      </form>
      <p v-if="error" role="alert">{{ error }}</p>
    </section>
  </main>

  <!-- Logged-in Collapsible Commander Panel (Toggles on Player Name Click!) -->
  <Transition name="panel-pop">
    <div v-if="player && accountOpen" class="account-backdrop" @click.self="accountOpen = false">
      <section class="card commander-drawer" id="account" role="dialog" aria-label="Komutan paneli">
        <div class="commander-bar">
          <span class="commander-crest"><ShieldCheck :size="22" /></span>
          <div class="commander-meta">
            <strong>{{ player.name }}</strong>
            <small v-if="player.is_admin">Yönetici · {{ count ?? '—' }} oyuncu</small>
            <small v-else>Kalıcı Dünya Komutanı</small>
          </div>
          <button type="button" class="drawer-close" aria-label="Paneli kapat" @click="accountOpen = false">
            <X :size="18" />
          </button>
        </div>

        <div class="info-deck">
          <article v-for="c in guideCards" :key="c.title" class="info-tile">
            <span class="tile-icon"><component :is="c.icon" :size="18" /></span>
            <div>
              <h3>{{ c.title }}</h3>
              <p>{{ c.text }}</p>
            </div>
          </article>
        </div>

        <div class="card-actions">
          <button type="button" class="secondary-btn" @click="accountOpen = false; openTour()">
            <HelpCircle :size="16" /> Oyun Rehberi
          </button>
          <button class="primary compact" :disabled="busy" @click="session('logout')">
            Çıkış yap <LogOut :size="17" />
          </button>
        </div>
        <div v-if="bridge" class="sync20">
          <strong>Akın · Tek oyunculu kayıt</strong>
          <p>İttifak dünyası otomatik kaydedilir. Akın seferini ayrıca yedekleyebilirsin.</p>
          <p v-if="cloud">{{cloud.revision?'Son yedek · '+cloud.saved_at:'Henüz yedek yok'}}</p>
          <button class="secondary-btn" :disabled="syncing||!cloud" @click="sync('save')">Yedekle</button>
          <button class="secondary-btn" :disabled="syncing||!cloud?.revision" @click="sync('restore')">Geri yükle</button>
          <button class="secondary-btn" :disabled="syncing" @click="sync()">Yenile</button>
          <p role="status">{{syncText}}</p>
        </div>
        <div class="drawer-legal">
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a> ·
          <a href="/atlas/veri.html" target="_blank" rel="noopener">ODbL 1.0 Veri</a>
        </div>
        <p v-if="error" role="alert">{{ error }}</p>
      </section>
    </div>
  </Transition>
</template>
<style scoped>
.phone20{display:flex;flex-wrap:wrap;height:auto;gap:6px;padding:8px 10px}
.phone20 .header-tools{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
.phone20 .header-tools .user-pill{display:flex;max-width:155px;min-height:38px}
.phone20 .header-tools .secondary-btn{padding:8px}
.phone20 .header-tools .pill-btn{display:inline-flex;min-width:32px;min-height:36px;padding:6px}
.phone20 .pill-btn span{display:none}
.login20{grid-column:1/-1;max-width:450px;width:100%;margin:auto;align-self:start}
.sync20{padding:12px;background:#103239;border:1px solid #987647;border-radius:14px;color:#ffda91}
.sync20 p{font-size:13px;color:#d5e6df;margin:6px 0}
.sync20 button{padding:9px;margin:2px;font-size:13px}
#account{max-height:87vh;overflow:auto}
</style>
