<script setup lang="ts">
import { onMounted } from 'vue'
import { Crown, Trophy, Globe, Share2, Shield, Flame, Award, Sparkles } from 'lucide-vue-next'
import { playSfx } from '../game/fx'
import { formatMen } from '../game/armyScale70'
import { L, translateText } from '../game/i18n'

const props = defineProps<{
  dynastyName: string
  rankTitle: string
  completedRegions: { id: string; title: string; name: string }[]
  conqueredCastles: number
  conqueredProvinces: number
  uprisingsCrushed: number
  medalsCount: number
  maxMen: number
  keepLevel: number
}>()

const emit = defineEmits<{ close: []; share: [] }>()

const REGION_PRAISE: Record<string, [string, string]> = {
  marmara: ['Boğazların ve payitaht kapılarının mutlak hâkimi.', 'Supreme master of the Straits and the imperial gates.'],
  ege: ['Batı kıyılarının ve deniz kalelerinin yılmaz fatihi.', 'Unstoppable conqueror of the western shores and sea citadels.'],
  karadeniz: ['Hırçın dalgaların ve kuzey surlarının muzaffer komutanı.', 'Triumphant commander of the northern waves and mountain bastions.'],
  ic_anadolu: ['Anadolu bozkırının ve devlet kalbinin sarsılmaz direği.', 'Unshakable pillar of the Anatolian heartland.'],
  akdeniz: ['Torosların ve güney limanlarının şanlı hükümdarı.', 'Glorious sovereign of the Taurus peaks and southern harbors.'],
  dogu_anadolu: ['Yüce dağların ve serhat burçlarının yenilmez kartalı.', 'Undefeated eagle of the eastern peaks and frontier strongholds.'],
  guneydogu: ['Kadim şehirlerin ve kervan yollarının koruyucusu.', 'Guardian of the ancient cities and grand caravan routes.'],
}

const sparks = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  left: ((i * 37 + 11) % 96) + '%',
  delay: (-(i * 0.35)).toFixed(2) + 's',
  dur: (3.2 + (i % 5) * 0.65).toFixed(2) + 's',
  size: 5 + (i % 4) * 2,
}))

onMounted(() => {
  playSfx('victory')
  window.setTimeout(() => playSfx('horn'), 550)
})
</script>

<template>
  <div class="fatih-backdrop" role="dialog" aria-modal="true" aria-label="Fatih Büyük Zafer Kutlaması">
    <div class="fatih-rays" aria-hidden="true" />
    <div class="fatih-sparks" aria-hidden="true">
      <span
        v-for="sp in sparks"
        :key="sp.id"
        class="spark-bit"
        :style="{ left: sp.left, animationDelay: sp.delay, animationDuration: sp.dur, width: sp.size + 'px', height: sp.size + 'px' }"
      />
    </div>

    <div class="fatih-card">
      <!-- TOP IMPERIAL CREST & GRAND HEADING -->
      <div class="fatih-hero">
        <div class="imperial-seal" aria-hidden="true">
          <svg viewBox="0 0 120 82" width="96" height="66">
            <defs>
              <linearGradient id="ffGold" x1="0" y1="0" x2="1" y2="1">
                <stop stop-color="#fff7c2" />
                <stop offset=".5" stop-color="#f2b84b" />
                <stop offset="1" stop-color="#a65f19" />
              </linearGradient>
            </defs>
            <!-- Istanbul Imperial Dome & Twin Minarets Silhouette -->
            <path d="M18 70V34L22 22 26 34V70Z M94 70V34L98 22 102 34V70Z" fill="url(#ffGold)" opacity=".92" />
            <path d="M30 70V46Q60 12 90 46V70Z" fill="url(#ffGold)" stroke="#4f2213" stroke-width="2" />
            <path d="M60 22V6" stroke="#fff4b3" stroke-width="3" />
            <path d="M55 11a7 7 0 1 0 10 0a5 5 0 0 1-10 0" fill="#fff7c8" />
            <rect x="14" y="68" width="92" height="7" rx="3" fill="#ffe294" />
          </svg>
        </div>
        <span class="fatih-kicker">{{ L('★ ÇAĞ AÇIP ÇAĞ KAPATAN BÜYÜK ZAFER ★', '★ A GRAND VICTORY THAT CHANGED AN ERA ★') }}</span>
        <h1>{{ L('TEBRİKLER HÜNKÂRIM!', 'CONGRATULATIONS, MY SOVEREIGN!') }}</h1>
        <p class="fatih-sub">
          <b>{{ dynastyName || L('Şanlı Hanlık', 'Glorious Khanate') }}</b>{{ L(', Kostantiniyye’yi fethederek tarihe adını ', ' has conquered Constantinople and inscribed its name in history as ') }}<strong>FATİH</strong>{{ L(' olarak yazdırdı!', ' (THE CONQUEROR)!') }}
        </p>
      </div>

      <!-- EPIC CONGRATULATORY MESSAGE -->
      <div class="fatih-speech">
        <p v-if="L('tr','en')==='tr'">
          Aşılmaz denilen üç katlı Theodosius surlarını Şahi toplarınızla yerle bir ettiniz, gemileri karadan Haliç’e indirdiniz
          ve Anadolu’daki tüm iç isyanları ezerek <strong>81 ili tek sancak altında</strong> birleştirdiniz!
          Ordularınız destan yazdı, adınız çağlar boyu unutulmayacak büyük hükümdarların arasına girdi Hünkârım!
        </p>
        <p v-else>
          You shattered the mighty Theodosian walls with your Great Shahi cannons, hauled your fleet overland into the Golden Horn,
          and crushed every uprising across Anatolia to unite <strong>all 81 provinces under one banner</strong>!
          Your armies forged an eternal legend — your name now stands among history’s greatest sovereigns!
        </p>
      </div>

      <!-- EARNED TITLES SHOWCASE -->
      <div class="fatih-titles">
        <h3><Crown :size="16" /> {{ L('Kazandığınız Şanlı Unvanlar', 'Your Glorious Titles Earned') }}</h3>
        <div class="supreme-title">
          <Trophy :size="20" />
          <div>
            <b>{{ L(`FATİH · 81 İl ve Kostantiniyye Hükümdarı (${rankTitle})`, `FATİH · Sovereign of 81 Provinces & Constantinople (${translateText(rankTitle)})`) }}</b>
            <small>{{ L('Çağ açıp çağ kapatan büyük fethin tek sahibi, tüm Anadolu ve Rumeli’nin muzaffer sultanı.', 'The sole conqueror of the grand epoch, triumphant Sultan of all Anatolia and Rumelia.') }}</small>
          </div>
        </div>
        <div v-if="completedRegions.length" class="region-titles-grid">
          <div v-for="reg in completedRegions" :key="reg.id" class="reg-badge">
            <Award :size="14" />
            <div>
              <b>{{ translateText(reg.title) }}</b>
              <small>{{ REGION_PRAISE[reg.id] ? L(REGION_PRAISE[reg.id][0], REGION_PRAISE[reg.id][1]) : L(reg.name + ' bölgesinin muzaffer fatihi.', 'Triumphant conqueror of ' + translateText(reg.name) + '.') }}</small>
            </div>
          </div>
        </div>
      </div>

      <!-- CAMPAIGN STATS -->
      <div class="fatih-stats">
        <div><Crown :size="14" /><span><b>{{ conqueredProvinces }}/81 {{ L('İl', 'Prov.') }}</b><small>{{ conqueredCastles }} {{ L('kale', 'castles') }}</small></span></div>
        <div><Flame :size="14" /><span><b>{{ uprisingsCrushed }}/10 {{ L('İsyan', 'Uprisings') }}</b><small>{{ L('Tamamen bastırıldı', 'Completely crushed') }}</small></span></div>
        <div><Shield :size="14" /><span><b>{{ L('İç Kale Sv.', 'Inner Keep Lv.') }}{{ keepLevel }}</b><small>{{ medalsCount }} {{ L('şeref madalyası', 'medals of honor') }}</small></span></div>
        <div><Sparkles :size="14" /><span><b>{{ formatMen(maxMen) }}</b><small>{{ L('Ulaşılan en büyük ordu', 'Largest army raised') }}</small></span></div>
      </div>

      <!-- NEXT GRAND TARGET: OTHER COUNTRIES / WORLD CONQUESTS -->
      <div class="next-world-box">
        <div class="next-world-head">
          <Globe :size="22" />
          <div>
            <strong>{{ L('YENİ HEDEF: DİĞER ÜLKELER VE CİHAN FETİHLERİ!', 'NEXT GOAL: OTHER NATIONS & WORLD CONQUESTS!') }}</strong>
            <span>{{ L('Türkiye Fethi şanla tamamlandı — sıradaki sefer diğer ülkelere!', 'Conquest of Türkiye completed in glory — the next march leads beyond the borders!') }}</span>
          </div>
        </div>
        <p v-if="L('tr','en')==='tr'">
          Anadolu ve Kostantiniyye artık sancağınızın altında birleşti Hünkârım. Fakat büyük yürüyüşünüz burada bitmiyor:
          Sıradaki büyük hedefiniz <b>Balkanlar, Avrupa, Orta Doğu ve dünyanın diğer ülkeleri</b>!
          Yeni kıtalar, yeni imparatorluk seferleri ve cihan haritası çok yakında sizlerle olacak!
        </p>
        <p v-else>
          Anatolia and Constantinople now stand united beneath your banner, my Sovereign. Yet your grand march does not end here:
          Your next frontier awaits across <b>the Balkans, Europe, the Middle East, and the realms beyond</b>!
          New continents, imperial campaigns, and the world map are coming soon!
        </p>
      </div>

      <!-- ACTION FOOTER -->
      <div class="fatih-actions">
        <button type="button" class="fatih-btn share" @click="emit('share')">
          <Share2 :size="16" /> {{ L('Zafer Fermanını Paylaş', 'Share Victory Decree') }}
        </button>
        <button type="button" class="fatih-btn gold" @click="emit('close')">
          <Crown :size="16" /> {{ L('Hanlığı Yönetmeye Devam Et', 'Continue Ruling Your Khanate') }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.fatih-backdrop {
  position: fixed;
  inset: 0;
  z-index: 120;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(12px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left));
  background: radial-gradient(ellipse at 50% 22%, rgba(128, 36, 42, 0.94), rgba(14, 18, 30, 0.97) 72%);
  overflow-y: auto;
  user-select: none;
  -webkit-user-select: none;
}

.fatih-rays {
  position: fixed;
  inset: -40%;
  pointer-events: none;
  background: repeating-conic-gradient(from 0deg, rgba(255, 218, 120, 0.08) 0deg 12deg, transparent 12deg 24deg);
  animation: raysSpin 36s linear infinite;
}
@keyframes raysSpin {
  to { transform: rotate(360deg); }
}

.fatih-sparks {
  position: fixed;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}
.spark-bit {
  position: absolute;
  top: -14px;
  border-radius: 2px;
  background: linear-gradient(135deg, #fff8c9, #f3b544);
  box-shadow: 0 0 8px rgba(255, 214, 110, 0.85);
  animation: sparkFall linear infinite;
}
@keyframes sparkFall {
  0% { transform: translateY(-20px) rotate(0deg); opacity: 0; }
  12% { opacity: 0.95; }
  88% { opacity: 0.85; }
  100% { transform: translateY(105vh) rotate(360deg); opacity: 0; }
}

.fatih-card {
  position: relative;
  z-index: 2;
  width: min(760px, 100%);
  max-height: 94vh;
  overflow-y: auto;
  display: grid;
  gap: 10px;
  padding: 16px 20px;
  border-radius: 20px;
  background: linear-gradient(165deg, rgba(46, 17, 26, 0.96), rgba(14, 24, 34, 0.97) 58%, rgba(12, 34, 38, 0.97));
  border: 2px solid #f7ca6c;
  box-shadow: 0 0 60px rgba(255, 200, 92, 0.34), 0 24px 60px rgba(0, 0, 0, 0.65);
  color: #fff3d8;
}

.fatih-hero {
  text-align: center;
  display: grid;
  justify-items: center;
  gap: 4px;
}
.imperial-seal {
  will-change: auto;
}
.fatih-kicker {
  display: inline-block;
  padding: 3px 12px;
  border-radius: 999px;
  background: linear-gradient(135deg, #ffe28c, #d99330);
  color: #261205;
  font: 900 var(--fs-2xs, 11px) var(--font-ui, sans-serif);
  letter-spacing: 1.2px;
}
.fatih-hero h1 {
  margin: 2px 0 0;
  font: 900 clamp(22px, 3.6vw, 32px) var(--font-display, Georgia, serif);
  color: #ffe99e;
  text-shadow: 0 3px 16px rgba(255, 184, 70, 0.45);
  letter-spacing: 1px;
}
.fatih-sub {
  margin: 0;
  font-size: var(--fs-sm, 13.5px);
  color: #f6e0b8;
}
.fatih-sub strong {
  color: #ffd875;
}

.fatih-speech {
  padding: 10px 14px;
  border-radius: 12px;
  background: rgba(255, 224, 150, 0.08);
  border: 1px solid rgba(247, 202, 108, 0.34);
  font-size: var(--fs-xs, 12.5px);
  line-height: 1.5;
  color: #f9ebd0;
  text-align: center;
}
.fatih-speech p { margin: 0; }

.fatih-titles {
  display: grid;
  gap: 7px;
}
.fatih-titles h3 {
  margin: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: var(--fs-sm, 13.5px);
  color: #ffe08d;
}
.supreme-title {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(245, 198, 92, 0.24), rgba(154, 42, 52, 0.32));
  border: 1.5px solid #ffd878;
}
.supreme-title svg { color: #ffe388; flex-shrink: 0; }
.supreme-title b { display: block; font-size: var(--fs-sm, 13.5px); color: #fff4c6; }
.supreme-title small { display: block; font-size: var(--fs-2xs, 11.5px); color: #f1dab2; }

.region-titles-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 6px;
}
.reg-badge {
  display: flex;
  align-items: flex-start;
  gap: 7px;
  padding: 7px 9px;
  border-radius: 10px;
  background: rgba(11, 41, 48, 0.72);
  border: 1px solid rgba(240, 200, 118, 0.32);
}
.reg-badge svg { color: #ffd475; flex-shrink: 0; margin-top: 2px; }
.reg-badge b { display: block; font-size: var(--fs-xs, 12px); color: #ffe5a0; }
.reg-badge small { display: block; font-size: var(--fs-2xs, 10.5px); color: #c7dfd8; line-height: 1.3; }

.fatih-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
}
.fatih-stats > div {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 7px 9px;
  border-radius: 10px;
  background: rgba(8, 28, 36, 0.8);
  border: 1px solid rgba(128, 224, 194, 0.26);
}
.fatih-stats svg { color: #84f2c8; flex-shrink: 0; }
.fatih-stats b { display: block; font-size: var(--fs-xs, 12px); color: #fff4d6; }
.fatih-stats small { display: block; font-size: var(--fs-2xs, 10.5px); color: #aad2cb; }

.next-world-box {
  padding: 11px 14px;
  border-radius: 14px;
  background: linear-gradient(135deg, rgba(20, 88, 86, 0.56), rgba(14, 46, 66, 0.78));
  border: 1.5px solid #6ef0c8;
  display: grid;
  gap: 6px;
}
.next-world-head {
  display: flex;
  align-items: center;
  gap: 10px;
}
.next-world-head svg { color: #7ff7d0; flex-shrink: 0; }
.next-world-head strong { display: block; font-size: var(--fs-sm, 13.5px); color: #a7ffdf; letter-spacing: .4px; }
.next-world-head span { display: block; font-size: var(--fs-2xs, 11px); color: #d5f5eb; }
.next-world-box p {
  margin: 0;
  font-size: var(--fs-xs, 12px);
  line-height: 1.48;
  color: #e2faf2;
}
.next-world-box b { color: #ffe595; }

.fatih-actions {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  flex-wrap: wrap;
}
.fatih-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 10px 16px;
  min-height: 40px;
  border-radius: 12px;
  font-weight: 800;
  font-size: var(--fs-xs, 13px);
  cursor: pointer;
}
.fatih-btn.share {
  background: linear-gradient(145deg, #1b5660, #0f3640);
  border: 1px solid #6de2cb;
  color: #d6fff4;
}
.fatih-btn.gold {
  background: linear-gradient(145deg, #f3c460, #c47d24);
  border: 1px solid #fff0b4;
  color: #241205;
}

@media (max-width: 640px) {
  .fatih-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .fatih-card { padding: 12px 14px; }
}
@media (prefers-reduced-motion: reduce) {
  .fatih-rays, .spark-bit { animation: none; }
}
</style>
