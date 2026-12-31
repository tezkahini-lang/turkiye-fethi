<script setup lang="ts">
import { computed, ref } from 'vue'
import { Castle, Crown, Flag, MapPin, Search, ShieldCheck, Sparkles } from 'lucide-vue-next'
import { all, distance, groups, istanbulId, provinceCenterSet } from '../game/realm20'
import { playSfx } from '../game/fx'
import { lang, setLang, L } from '../game/i18n'

const emit = defineEmits<{ finish: [payload: { hanlik: string; districtId: number }] }>()

// Exact-word terms won't falsely block normal Turkish/historical names like "Bozkurt", "Kurtuluş", "Erzurum", "Çorum", "Malazgirt".
const BLOCKED_WORDS = ['amk','aq','oc','sik','got','pic','pust','bok','mal','hell','damn','sex','porn','pkk','ypg','feto','isid','deas','admin','yonetici','moderator','support','destek','kurt','kurd','cerkez','cerkes','laz','arap','ermeni','rum','nazi','hitler']
const BLOCKED_PHRASES = ['orospu','yarrak','yarak','siktir','siker','sikis','amcik','amina','gotveren','ibne','kahpe','kaltak','pezevenk','gavat','fahise','surtuk','yavsak','dangalak','serefsiz','fuck','shit','bitch','asshole','bastard','nigger','nigga','faggot','retard']

const rawName = ref('')
const query = ref('')
const selectedProvince = ref(58)
const error = ref('')

const featuredProvinces = [58, 38, 44, 46, 28, 1]

function difficultyMeta(count: number) {
  if (count <= 6) return { key: 'easy', dot: '🟢', label: L('Kolay', 'Easy'), bonus: L('Standart başlangıç (9 Azap)', 'Standard start (9 Azap)') }
  if (count <= 12) return { key: 'normal', dot: '🟡', label: L('Normal', 'Normal'), bonus: L('+1 Sandık · +30 Altın/Erzak · +20 Odun/Taş', '+1 Chest · +30 Gold/Food · +20 Wood/Stone') }
  if (count <= 19) return { key: 'hard', dot: '🟠', label: L('Zor', 'Hard'), bonus: L('+2 Azap · +2 Sandık · +70 Altın · +60 Erzak', '+2 Azap · +2 Chests · +70 Gold · +60 Food') }
  return { key: 'extreme', dot: '🔴', label: L('Çok zor', 'Very Hard'), bonus: L('+4 Azap · +3 Sandık · +120 Altın · 15 dk Talim', '+4 Azap · +3 Chests · +120 Gold · 15m Drill') }
}

const availableProvinces = computed(() =>
  groups
    .filter((g) => g.id !== 34 && g.ids.length > 0)
    .map((g) => {
      const startId = g.ids.find((id) => !provinceCenterSet.has(id)) || g.ids[0]
      const capDistrict = all.find((d) => d.id === startId)!
      const count = g.ids.length
      return {
        id: g.id,
        name: g.name,
        districtId: capDistrict.id,
        districtName: capDistrict.name,
        districtCount: count,
        diff: difficultyMeta(count),
        km: distance(capDistrict.id, istanbulId),
      }
    })
)

const filtered = computed(() => {
  const q = query.value.trim().toLocaleLowerCase('tr')
  if (!q) {
    const feat = availableProvinces.value.filter((p) => featuredProvinces.includes(p.id))
    const rest = availableProvinces.value.filter((p) => !featuredProvinces.includes(p.id))
    return [...feat, ...rest]
  }
  return availableProvinces.value.filter(
    (p) => p.name.toLocaleLowerCase('tr').includes(q) || p.districtName.toLocaleLowerCase('tr').includes(q)
  )
})

const chosen = computed(() => availableProvinces.value.find((p) => p.id === selectedProvince.value) || availableProvinces.value[0])

const previewName = computed(() => {
  const clean = rawName.value.trim().replace(/\s+(hanl[ıi][ğg][ıi]|khanate)$/i, '').trim()
  return clean ? clean + ' ' + L('Hanlığı', 'Khanate') : ''
})

function validateName(v: string): string | null {
  const clean = v.trim().replace(/\s+/g, ' ')
  if (clean.length < 2 || clean.length > 24) return L('Hanlık adı 2–24 harf olmalıdır.', 'Khanate name must be 2–24 letters.')
  if (/[0-9]/.test(clean)) return L('Hanlık adında sayı kullanılamaz.', 'Numbers are not allowed in the Khanate name.')
  if (lang.value === 'tr' && /[qwxQWX]/.test(clean)) return 'Yalnızca Türkçe harfler kullanılabilir (Q, W, X yasaktır).'
  if (!/^[a-zA-ZçÇğĞıİöÖşŞüÜ ]+$/.test(clean)) return L('Yalnızca harfler ve boşluk kullanılabilir.', 'Only letters and spaces are allowed.')
  const low = clean.toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c')
  const words = low.split(' ').filter(Boolean)
  const collapsed = words.join('')
  const badWord = BLOCKED_WORDS.some((b) => words.includes(b) || collapsed === b)
  const badPhrase = BLOCKED_PHRASES.some((b) => low.includes(b) || collapsed.includes(b))
  if (badWord || badPhrase) return L('Bu ad uygunsuz veya yasaklı ifade içeriyor.', 'This name contains restricted words.')
  return null
}

function submit() {
  const err = validateName(rawName.value)
  if (err) {
    error.value = err
    playSfx('error')
    return
  }
  if (!chosen.value) return
  error.value = ''
  playSfx('victory')
  emit('finish', { hanlik: previewName.value, districtId: chosen.value.districtId })
}
</script>

<template>
  <div class="setup-screen">
    <div class="setup-card">
      <div class="setup-left">
        <div class="setup-top-row">
          <div class="setup-badge"><Crown :size="14" /> {{ L('YENİ HANLIK KURULUŞU', 'FOUND YOUR KHANATE') }}</div>
          <div class="lang-mini">
            <button type="button" :class="{ on: lang === 'tr' }" @click="setLang('tr')">TR</button>
            <button type="button" :class="{ on: lang === 'en' }" @click="setLang('en')">EN</button>
          </div>
        </div>
        <h1>{{ L('Türkiye Fethi', 'Conquest of Türkiye') }}</h1>
        <p class="setup-sub">{{ L('Sen dursan da rakip beylikler İstanbul için mücadele ediyor! Birliğin başına geç, başlangıç şehrini seç ve kutlu müjdeyi tamamla.', 'Even when you pause, rival beyliks march for İstanbul! Take command, choose your starting city, and fulfill the grand conquest.') }}</p>

        <label class="setup-field">
          <span>{{ L('Hanlık Adı', 'Khanate Name') }} <small>{{ L('Yalnızca Türkçe harfler', 'Letters only') }}</small></span>
          <input
            v-model="rawName"
            type="text"
            maxlength="24"
            :placeholder="L('Örn: Alparslan', 'e.g. Ertugrul')"
            @keydown.enter="submit"
          />
          <em v-if="previewName" class="setup-preview"><ShieldCheck :size="13" /> {{ previewName }}</em>
        </label>

        <div v-if="chosen" class="setup-diff-card" :class="'diff-' + chosen.diff.key">
          <b>{{ chosen.diff.dot }} {{ chosen.name }} — {{ chosen.diff.label }} ({{ chosen.districtCount }} {{ L('ilçe', 'districts') }})</b>
          <span>{{ chosen.diff.bonus }}</span>
        </div>

        <div class="setup-info">
          <span><Sparkles :size="13" /> {{ L('Kayıt cihazında saklanır; dilediğinde Bulut / Play / Apple hesabına bağlayabilirsin.', 'Saved on your device; optionally link Cloud, Google Play, or Apple anytime.') }}</span>
        </div>

        <p v-if="error" class="setup-err">{{ error }}</p>

        <button type="button" class="setup-go" @click="submit">
          <Flag :size="16" /> {{ L(chosen.name + '’da Sancağı Dik!', 'Raise Your Banner in ' + chosen.name + '!') }}
        </button>
      </div>

      <div class="setup-right">
        <div class="sr-head">
          <b><MapPin :size="14" /> {{ L('Başlangıç Şehrini Seç', 'Choose Starting Province') }}</b>
          <div class="sr-search">
            <Search :size="13" />
            <input v-model="query" type="search" :placeholder="L('Şehir ara…', 'Search province…')" />
          </div>
        </div>
        <div class="city-grid" data-no-i18n>
          <button
            v-for="p in filtered"
            :key="p.id"
            type="button"
            class="city-btn"
            :class="{ active: selectedProvince === p.id, feat: featuredProvinces.includes(p.id) }"
            @click="selectedProvince = p.id; playSfx('click')"
          >
            <span class="city-title"><Castle :size="12" /> <b>{{ p.name }}</b></span>
            <small>{{ p.districtName }} · {{ p.districtCount }} {{ L('ilçe', 'dist.') }} · {{ p.km }} km</small>
            <em class="diff-pill" :class="'diff-' + p.diff.key">{{ p.diff.dot }} {{ p.diff.label }}</em>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.setup-screen {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: grid;
  place-items: center;
  padding: max(8px, var(--inset-top)) max(10px, var(--inset-right)) max(8px, var(--inset-bottom)) max(10px, var(--inset-left));
  background: radial-gradient(ellipse at top, #1d4a50, #06161c 74%);
  color: #fff2d6;
  box-sizing: border-box;
}
.setup-card {
  width: min(calc(920px * var(--ui-scale)), 100%);
  height: min(calc(470px * var(--ui-scale)), calc(var(--vh, 100vh) - var(--inset-top) - var(--inset-bottom) - 16px));
  display: grid;
  grid-template-columns: minmax(220px, 0.92fr) minmax(260px, 1.2fr);
  gap: calc(12px * var(--ui-scale));
  padding: calc(13px * var(--ui-scale)) calc(15px * var(--ui-scale));
  border-radius: calc(16px * var(--ui-scale));
  background: linear-gradient(160deg, rgba(16, 48, 55, 0.96), rgba(7, 24, 30, 0.98));
  border: 1px solid rgba(244, 200, 117, 0.58);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.72);
  overflow: hidden;
  box-sizing: border-box;
}
.setup-left {
  display: flex;
  flex-direction: column;
  gap: clamp(5px, 1.2vh, 9px);
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
  padding-right: 2px;
}
.setup-top-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.lang-mini {
  display: inline-flex;
  gap: 3px;
  padding: 2px;
  border-radius: 999px;
  background: rgba(8, 25, 33, 0.85);
  border: 1px solid rgba(244, 200, 117, 0.42);
}
.lang-mini button {
  padding: 2px 8px;
  min-height: 22px;
  border-radius: 999px;
  border: 0;
  background: transparent;
  color: #b7d6cf;
  font-size: 10.5px;
  font-weight: 800;
  cursor: pointer;
}
.lang-mini button.on {
  background: linear-gradient(135deg, #ffe296, #d69236);
  color: #261405;
}
.setup-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(244, 200, 117, 0.16);
  border: 1px solid rgba(244, 200, 117, 0.45);
  color: #ffe49c;
  font-size: var(--fs-2xs);
  font-weight: 800;
  width: max-content;
  flex-shrink: 0;
}
.setup-left h1 {
  margin: 0;
  font: 700 clamp(18px, 3vw, 25px)/1.12 var(--font-display);
  color: #fff4da;
}
.setup-sub {
  margin: 0;
  font-size: var(--fs-xs);
  line-height: 1.35;
  color: #c2ddd6;
}
.setup-field {
  display: grid;
  gap: 4px;
  font-size: var(--fs-xs);
  font-weight: 700;
  color: #ffe3a0;
}
.setup-field span {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.setup-field small {
  font-weight: 500;
  color: #9dc2ba;
  font-size: var(--fs-2xs);
}
.setup-field input {
  width: 100%;
  box-sizing: border-box;
  padding: 7px 10px;
  border-radius: var(--btn-r);
  border: 1px solid #4c7578;
  background: #082027;
  color: #fff4dc;
  font: 600 var(--fs-sm) var(--font-ui);
  user-select: text;
  -webkit-user-select: text;
}
.setup-preview {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-style: normal;
  font-size: var(--fs-xs);
  color: #8bf0c4;
}
.setup-info {
  padding: 6px 9px;
  border-radius: 9px;
  background: rgba(10, 32, 38, 0.85);
  border: 1px solid #305559;
  font-size: var(--fs-2xs);
  line-height: 1.3;
  color: #b7d6ce;
}
.setup-info span { display: flex; align-items: flex-start; gap: 6px; }
.setup-diff-card {
  display: grid;
  gap: 2px;
  padding: 6px 9px;
  border-radius: 9px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(10, 32, 38, 0.88);
  font-size: var(--fs-2xs);
  line-height: 1.3;
}
.setup-diff-card b { font-size: var(--fs-xs); }
.setup-diff-card.diff-easy { border-color: rgba(84, 224, 152, 0.45); color: #bff7da; }
.setup-diff-card.diff-normal { border-color: rgba(246, 210, 96, 0.48); color: #ffefb8; }
.setup-diff-card.diff-hard { border-color: rgba(255, 160, 86, 0.5); color: #ffdbb8; }
.setup-diff-card.diff-extreme { border-color: rgba(255, 108, 108, 0.55); color: #ffd1d1; }
.diff-pill {
  font-style: normal;
  font-size: 9.5px;
  font-weight: 800;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.35);
  margin-top: 1px;
}
.diff-pill.diff-easy { color: #7ef0b5; }
.diff-pill.diff-normal { color: #ffe07e; }
.diff-pill.diff-hard { color: #ffb36e; }
.diff-pill.diff-extreme { color: #ff8e8e; }
.setup-err { margin: 0; font-size: var(--fs-xs); font-weight: 700; color: #ff9c86; line-height: 1.3; }
.setup-go {
  width: 100%;
  min-height: var(--btn-h-md);
  padding: 8px 12px;
  border-radius: var(--btn-r);
  background: linear-gradient(135deg, #ffe092, #d89639);
  border: 1px solid #fff0bb;
  color: #261607;
  font-size: var(--fs-sm);
  font-weight: 900;
  margin-top: auto;
  flex-shrink: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.setup-right {
  display: flex;
  flex-direction: column;
  gap: 7px;
  min-width: 0;
  min-height: 0;
  border-left: 1px solid rgba(255, 255, 255, 0.1);
  padding-left: calc(12px * var(--ui-scale));
}
.sr-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  flex-shrink: 0;
}
.sr-head b {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: var(--fs-sm);
  color: #ffe299;
  white-space: nowrap;
}
.sr-search {
  position: relative;
  flex: 1;
  min-width: 110px;
  max-width: 185px;
}
.sr-search svg { position: absolute; left: 8px; top: 50%; transform: translateY(-50%); color: #9fc2ba; pointer-events: none; }
.sr-search input {
  width: 100%;
  box-sizing: border-box;
  padding: 5px 8px 5px 26px;
  border-radius: 8px;
  border: 1px solid #42686b;
  background: #082026;
  color: #fff2d6;
  font-size: var(--fs-xs);
  user-select: text;
  -webkit-user-select: text;
}
.city-grid {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(126px, 1fr));
  align-content: start;
  gap: 6px;
  padding-right: 3px;
}
.city-btn {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 3px;
  min-height: 46px;
  padding: 6px 8px;
  border-radius: 10px;
  background: #0b272f;
  border: 1px solid #355a5e;
  color: #e4f2ed;
  text-align: left;
  min-width: 0;
  overflow: hidden;
  box-sizing: border-box;
}
.city-btn.feat { border-color: rgba(244, 200, 117, 0.45); }
.city-btn.active {
  background: linear-gradient(135deg, #276661, #154245);
  border-color: #ffd97d;
  box-shadow: 0 0 0 1px rgba(255, 217, 125, 0.5);
}
.city-title {
  display: flex;
  align-items: center;
  gap: 4px;
  width: 100%;
  min-width: 0;
  line-height: 1.2;
}
.city-title svg { flex-shrink: 0; color: #ffd982; }
.city-title b {
  font-size: var(--fs-xs);
  color: #ffe6aa;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.city-btn small {
  display: block;
  width: 100%;
  font-size: var(--fs-2xs);
  line-height: 1.2;
  color: #a4c8c0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
@media (max-height: 410px) {
  .setup-info { display: none; }
  .city-btn { min-height: 40px; padding: 5px 7px; }
}
@media (max-width: 640px), (orientation: portrait) {
  .setup-card {
    grid-template-columns: 1fr;
    height: auto;
    max-height: calc(var(--vh, 100vh) - var(--inset-top) - var(--inset-bottom) - 16px);
    overflow-y: auto;
  }
  .setup-right {
    border-left: 0;
    padding-left: 0;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    padding-top: 8px;
    max-height: 250px;
  }
}
</style>
