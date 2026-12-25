<script setup lang="ts">
import Stronghold from './Stronghold.vue'
import Dock46 from './Dock46.vue'
import GpuFxCanvas, { type GpuFxMode } from './components/GpuFxCanvas.vue'
import { inject, computed, onBeforeUnmount, onMounted, ref, watch, shallowRef, triggerRef } from 'vue'
import { daylight } from './game/daylight'
import { Sun, Sunset, Moon, Users } from 'lucide-vue-next'
import {
  createSheep,
  createVillagers,
  stepSheep,
  stepVillagers,
  workerLimit,
  type Sheep,
  type Villager,
} from './game/villagers'
import { motionPaused, playSfx } from './game/fx'
import { L } from './game/i18n'

const props = withDefaults(
  defineProps<{
    port46?:number
    ship46?:number
    flag43?:number
    level: number
    levels?: Record<string, number>
    population?: number
    workers?: number
    occupied?: number
    jobs?: Record<string,string>
    job?: string
    jobLeft?: string
    ready?: boolean
    selected?: string
    interactive?: boolean
    upgradeable?: Record<string, boolean>
    locked?: Record<string, boolean>
    stock?: Record<string, number>
    fairReady?: boolean
    cacheReady?: boolean
    occluded?: boolean
  }>(),
  {
    levels: () => ({}),
    population: 18,
    jobLeft: '',
    ready: false,
    selected: '',
    interactive: false,
    upgradeable: () => ({}),
    locked: () => ({}),
    stock: () => ({}),
    fairReady: false,
    occluded: false,
  }
)

const weatherSky = inject('sky15', ref(0))
const weatherFxMode = computed<GpuFxMode>(() => {
  const k = weatherSky.value
  if (k === 1) return 'rain'
  if (k === 2) return 'snow'
  if (k === 3) return 'mist'
  if (k === 4) return 'storm'
  return 'sun'
})

const emit = defineEmits<{ select: [id: string]; collect: []; discover: [] }>()
const locations21 = [{left:'26%',top:'79%'},{left:'70%',top:'87%'},{left:'85%',top:'35%'}]
const cacheSpot = ref(0)
watch(()=>props.cacheReady, ready=>{
  if(ready)cacheSpot.value=Math.floor(Math.random()*locations21.length)
},{ immediate:true })

const HARVEST_SITES: { id: string; key: 'food' | 'gold' | 'wood' | 'stone'; color: string; stroke: string; x: number; y: number }[] = [
  { id: 'farm', key: 'food', color: '#ffd666', stroke: '#7a5210', x: 205, y: 268 },
  { id: 'mint', key: 'gold', color: '#ffe169', stroke: '#8c5a08', x: 715, y: 178 },
  { id: 'mill', key: 'wood', color: '#d89b58', stroke: '#5c3412', x: 145, y: 422 },
  { id: 'quarry', key: 'stone', color: '#e6dfd0', stroke: '#554f44', x: 835, y: 290 },
]

function onCollectClick(e: Event) {
  e.stopPropagation()
  emit('collect')
}

type TimeMode = 'day' | 'sunset' | 'night'
const regalia=inject('wear18',ref('classic'))
const automatic=ref(true)
const timeMode = ref<TimeMode>(daylight(Date.now()/1000))
let sunTimer:number
function syncSun(){if(automatic.value)timeMode.value=daylight(Date.now()/1000)}

const villagers = shallowRef<Villager[]>([])
const sheep = shallowRef<Sheep[]>(createSheep())

const SITES: Record<string, { x: number; y: number; r: number }> = {
  keep: { x: 500, y: 255, r: 108 },
  wind: { x: 225, y: 165, r: 52 },
  farm: { x: 205, y: 315, r: 68 },
  mill: { x: 145, y: 470, r: 58 },
  market: { x: 360, y: 420, r: 66 },
  house: { x: 485, y: 515, r: 72 },
  barn: { x: 645, y: 445, r: 58 },
  mint: { x: 715, y: 225, r: 56 },
  quarry: { x: 835, y: 340, r: 64 },
  mine: { x: 845, y: 495, r: 62 },
  fence: { x: 335, y: 560, r: 48 },
}

const sortedVillagers = computed(() => [...villagers.value].sort((a, b) => a.y - b.y))
const activeWorkers = computed(() => workerLimit(props.population || 18))
const houseCount = computed(() => Math.min(5, Math.max(1, (props.levels.house || 0) + 1)))

const workSites=computed<Record<string,string>>(()=>{
  if(props.jobs)return props.jobs
  if(props.job)return {[props.job]:props.jobLeft}
  return {}
})
const workKeys=computed(()=>Object.keys(workSites.value).filter(id=>!!SITES[id]))
const occupiedCount=computed(()=>props.occupied ?? workKeys.value.length)
const primaryJob=computed(()=>workKeys.value[0]==='fence'?'southGate':workKeys.value[0])

function rebuildCast() {
  villagers.value = createVillagers(props.population || 18, props.levels || {}, primaryJob.value)
}

function pickBuilding(id: string) {
  if (!props.interactive) return
  playSfx('click')
  emit('select', id)
}

function setAtmosphere(mode: TimeMode) {
  automatic.value=false
  timeMode.value = mode
  playSfx('click')
}

// Keep hidden scenes entirely idle. One low-frequency clock moves all inhabitants.
const scene=ref<HTMLDivElement>()
const paused=ref(true)
let visible=true
let observer: IntersectionObserver | undefined
let animationTimer=0
let lastTime=0
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)')

function step() {
  const now=performance.now()
  const dt=Math.min(.2,(now-lastTime)/1000)
  lastTime=now
  stepVillagers(villagers.value,dt,primaryJob.value)
  stepSheep(sheep.value,dt)
  triggerRef(villagers)
  triggerRef(sheep)
}

function updateActivity(){
  const hidden=!visible||document.hidden||!!props.occluded
  paused.value=hidden||motionPaused.value||reducedMotion.matches
  clearInterval(animationTimer)
  clearInterval(sunTimer)
  if(!hidden){
    syncSun()
    sunTimer=window.setInterval(syncSun,60000)
  }
  if(!paused.value){
    lastTime=performance.now()
    const coarse=window.matchMedia('(pointer:coarse)').matches
    animationTimer=window.setInterval(step,coarse?180:(props.workers!==undefined?120:80))
  }
}
watch(
  () => [props.population, primaryJob.value, props.levels?.house, props.levels?.barn, props.levels?.mine, props.levels?.wind],
  rebuildCast, { immediate:true }
)
watch([motionPaused, () => props.occluded], updateActivity)
onMounted(()=>{
  if(scene.value&&'IntersectionObserver' in window){
    observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting
      updateActivity()
    })
    observer.observe(scene.value)
  }
  document.addEventListener('visibilitychange',updateActivity)
  reducedMotion.addEventListener?.('change',updateActivity)
  updateActivity()
})
onBeforeUnmount(()=>{
  clearInterval(sunTimer)
  clearInterval(animationTimer)
  observer?.disconnect()
  document.removeEventListener('visibilitychange',updateActivity)
  reducedMotion.removeEventListener?.('change',updateActivity)
})

const PINE_SPOTS = [
  [58, 72, 0.95], [102, 54, 1.1], [148, 86, 0.85], [76, 132, 1.0], [116, 162, 0.8],
  [54, 376, 0.95], [88, 412, 1.05], [64, 466, 0.9], [72, 534, 1.05], [124, 560, 0.9],
  [212, 558, 0.85], [312, 82, 0.9], [362, 64, 1.05], [428, 56, 0.85], [568, 62, 0.95],
  [892, 74, 1.0], [936, 118, 0.9], [944, 272, 0.95], [938, 424, 1.0], [928, 554, 0.95],
  [738, 568, 0.9], [662, 574, 0.85],
]

const LANTERN_GLOWS = [
  [500, 255, 115],
  [500, 392, 72],
  [360, 420, 78],
  [485, 515, 76],
  [715, 225, 68],
  [645, 445, 58],
]
</script>

<template>
  <div ref="scene" class="diorama" :data-time="timeMode" :class="{ interactive,paused,portable:workers!==undefined }">
    <div v-if="interactive" class="scene-bar">
      <span v-if="workers!==undefined" class="pop-badge" :title="L(occupiedCount+' işçi çalışıyor', occupiedCount+' worker(s) busy')">
        <Users :size="15"/> {{Math.max(0,workers-occupiedCount)}} / {{workers}} {{L('işçi boşta','workers idle')}}
      </span>
      <span v-else class="pop-badge" :title="activeWorkers < 3 ? L('Yeni işçi için nüfusu ' + (activeWorkers === 1 ? 40 : 75) + ' yap', 'Reach population ' + (activeWorkers === 1 ? 40 : 75) + ' for a new worker') : L('Maksimum işçi sayısına ulaşıldı', 'Maximum workers reached')">
        <Users :size="14" /> {{ activeWorkers }} / 3 {{L('işçi','workers')}}
      </span>
      <div class="time-switch" role="group" :aria-label="L('Günün saati','Time of day')">
        <button type="button" :aria-pressed="automatic" @click="automatic=true;syncSun()" :title="L('Dünya saatini takip et','Follow real-time clock')">{{L('Oto','Auto')}}</button>
        <button type="button" :aria-pressed="!automatic && timeMode === 'day'" @click="setAtmosphere('day')" :title="L('Gündüz','Daylight')">
          <Sun :size="14" /><span>{{L('Gündüz','Day')}}</span>
        </button>
        <button type="button" :aria-pressed="!automatic && timeMode === 'sunset'" @click="setAtmosphere('sunset')" :title="L('Gün batımı','Sunset')">
          <Sunset :size="14" /><span>{{L('Akşam','Dusk')}}</span>
        </button>
        <button type="button" :aria-pressed="!automatic && timeMode === 'night'" @click="setAtmosphere('night')" :title="L('Gece fenerleri','Night lanterns')">
          <Moon :size="14" /><span>{{L('Gece','Night')}}</span>
        </button>
      </div>
    </div>

    <svg viewBox="0 0 1000 620" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" :aria-hidden="!interactive" role="img" aria-label="Üstten görünümlü kale yerleşkesi">
      <defs>
        <radialGradient id="meadowGrad" cx="48%" cy="46%" r="65%">
          <stop offset="0%" stop-color="#88a85c" />
          <stop offset="55%" stop-color="#698b4d" />
          <stop offset="100%" stop-color="#48683e" />
        </radialGradient>
        <radialGradient id="hillGrad" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stop-color="#9cb56b" />
          <stop offset="75%" stop-color="#7c9955" />
          <stop offset="100%" stop-color="#5e7c44" />
        </radialGradient>
        <linearGradient id="riverGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#3c8d9c" />
          <stop offset="50%" stop-color="#4ea8b5" />
          <stop offset="100%" stop-color="#2c6f7e" />
        </linearGradient>
        <linearGradient id="roofTerracotta" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#df7a48" />
          <stop offset="55%" stop-color="#b84a32" />
          <stop offset="100%" stop-color="#7c2d27" />
        </linearGradient>
        <linearGradient id="roofCopper" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#6cc2ae" />
          <stop offset="60%" stop-color="#3a8679" />
          <stop offset="100%" stop-color="#225550" />
        </linearGradient>
        <linearGradient id="stoneTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#efe0be" />
          <stop offset="55%" stop-color="#cfb489" />
          <stop offset="100%" stop-color="#9d7f5b" />
        </linearGradient>
        <radialGradient id="lanternGlow">
          <stop offset="0%" stop-color="#ffcf6e" stop-opacity="0.62" />
          <stop offset="55%" stop-color="#ff9f43" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#ff9f43" stop-opacity="0" />
        </radialGradient>
        <pattern id="cobble" width="16" height="16" patternUnits="userSpaceOnUse">
          <rect width="16" height="16" fill="#c9b080" />
          <rect x="1" y="1" width="6" height="6" rx="2" fill="#d8c194" opacity=".65" />
          <rect x="9" y="8" width="6" height="6" rx="2" fill="#b49869" opacity=".6" />
        </pattern>
        <linearGradient id="slate21" x1="0" x2="1" y1=".15" y2=".8">
          <stop stop-color="#b1ebda"/><stop offset=".25" stop-color="#529d98"/>
          <stop offset=".67" stop-color="#296577"/><stop offset="1" stop-color="#183348"/>
        </linearGradient>
        <g id="dome21">
          <path d="M-26 0Q-27-21 0-32Q27-21 26 0Z" fill="url(#slate21)" stroke="#193b46" stroke-width="2"/>
          <path d="M-23-5Q-17-22 0-32Q21-20 22-4M-11 0Q-9-20 0-32Q9-20 11 0" stroke="#fdd77f" opacity=".7" stroke-width="1.5" fill="none"/>
          <path d="M0-30V-39M-29 1H29" stroke="#f7bb54" stroke-width="3"/>
          <circle cy="-38" r="3.5" fill="#ffe39a" stroke="#8a5633"/>
        </g>
        <g id="han21">
          <ellipse cy="1" cx="4" rx="27" ry="8" fill="#12291f" opacity=".38"/>
          <path d="M-18 0H19V-25H-18Z" fill="#e8b675" stroke="#6a3d30" stroke-width="2"/>
          <path d="M-6 0V-9Q0-16 6-9V0Z" fill="#4d302a"/>
          <path d="M-23-14V-32H23V-14Z" fill="#f7deac" stroke="#78422b" stroke-width="2"/>
          <path d="M-17-28V-18M-8-28V-18M8-28V-18M17-28V-18" stroke="#2c4444" stroke-width="5"/>
          <path d="M0-32V-14M-23-14H23M-22-13L-14-5M22-13L14-5" stroke="#693429" stroke-width="2"/>
          <path d="M-28-31L-12-44H12L28-31Z" fill="url(#roofTerracotta)" stroke="#6d3125" stroke-width="2"/>
          <path d="M-13-44H13M-27-31H27" stroke="#ffbd73" stroke-width="2"/>
          <path d="M9-41V-48H14V-38Z" fill="#924934" stroke="#6d3125" stroke-width="1.8"/>
        </g>
        <g id="pear21">
          <ellipse cx="5" cy="3" rx="18" ry="6" fill="#173630" opacity=".4"/>
          <path d="M0 1L-4-20M0-6L8-15" stroke="#5c3924" stroke-width="5"/>
          <path d="M0-10Q-26-3-20-24Q-16-34-10-34Q0-56 14-35Q31-28 17-12Q10-8 0-10Z" fill="#24503d"/>
          <circle cx="-9" cy="-24" r="11" fill="#62943f"/>
          <circle cx="6" cy="-23" r="10" fill="#407738"/>
          <circle cy="-33" r="11" fill="#7da94e"/>
          <path d="M-14-22L-10-30-6-22Z M6-17L8-26 12-17Z M-5-32L-1-40 2-32Z" fill="#f7bd4f"/>
        </g>
        <g id="cypress21">
          <ellipse cy="1" cx="6" rx="13" ry="5" fill="#1e3626" opacity=".34"/>
          <path d="M0 0V-17" stroke="#6e4421" stroke-width="5"/>
          <path d="M0-6Q-22-11 0-76Q22-10 0-6Z" fill="#143c37"/>
          <path d="M-4-12Q-15-18 0-76L-1-25Z" fill="#3e7945"/>
          <path d="M-6-29L-3-53-2-40Z" fill="#96aa4d"/>
        </g>
        <g id="trader21">
          <ellipse cy="1" rx="12" ry="4" fill="#12342d" opacity=".45"/>
          <path d="M-4-9L-5 1M4-9L5 1" stroke="#382b2b" stroke-width="5"/>
          <path d="M-6-23H6L10-4H-10Z" fill="currentColor" stroke="#4b3020" stroke-width="2"/>
          <path d="M-7-13H8M0-20V-13" stroke="#ebbb64" stroke-width="3"/>
          <circle cy="-26" r="6.5" fill="#c88759" stroke="#714528"/>
          <path d="M-7-27Q-9-38 0-37Q10-36 7-28Z" fill="#fff1c6" stroke="#875528" stroke-width="1.5"/>
          <path d="M-6-30H7" stroke="currentColor" stroke-width="3"/>
          <path d="M-5-25Q1-21 5-24Q4-17 0-18Q-5-20-5-25Z" fill="#4e3427"/>
          <path d="M4-16L12-19" stroke="#da9d67" stroke-width="4"/>
        </g>
        <g id="stall21">
          <path d="M-22-13V16H22V-13Z" fill="#4b3024" stroke="#342625" stroke-width="2"/>
          <path d="M-22-9V16M22-9V16" stroke="#e8b576" stroke-width="3"/>
          <path d="M-28-9L-19-24H19L28-9V-5Q21 3 14-5Q7 3 0-5Q-7 3-14-5Q-21 3-28-5Z" fill="currentColor" stroke="#623325" stroke-width="1.5"/>
          <path d="M-12-23H-4L-6-6Q-13 1-18-6Z M4-23H12L18-6Q13 1 6-6Z" fill="#fff1bf"/>
          <path d="M-26 7H26V18H-26Z" fill="#ac6839" stroke="#673821" stroke-width="2"/>
          <path d="M-26 9H26" stroke="#f0b561" stroke-width="3"/>
          <circle cx="-13" cy="5" r="4" fill="#e64631"/><circle cy="4" r="5" fill="#ffce57"/><circle cx="13" cy="4" r="4" fill="#a4cc5d"/>
        </g>
        <pattern id="grass21" width="128" height="79" patternUnits="userSpaceOnUse">
          <path d="M12 19L7 12 13 15 16 8 17 15 24 13 18 20Z M99 73L94 66 100 69 102 61 104 70 112 65 107 74Z" fill="#30563a" opacity=".33"/>
          <path d="M65 49L58 39 66 44 74 35 70 49Z" fill="#bbcc6c" opacity=".51"/>
          <circle cx="13" cy="13" r="2" fill="#fed890"/>
          <path d="M65 17L76 20 69 22 55 18Z" fill="#cddc97" opacity=".26"/>
        </pattern>
        <g id="pine20">
          <ellipse rx="15" ry="7" cx="6" cy="2" fill="#193521" opacity=".4"/>
          <path d="M-3 1H3L4-18H-4Z" fill="#734431"/>
          <path d="M0-57L-12-35-7-36-16-19-9-21-20-6Q0 1 20-8L10-21 17-20 8-37 13-35Z" fill="#123f39"/>
          <path d="M0-57L-12-35-7-36-16-19-9-21-20-6 -2-10 2-27-4-25 2-41Z" fill="#357053"/>
          <path d="M0-56L-12-35-4-40-1-45Z M-7-34L-16-20-4-25Z M-10-18L-20-6-7-11Z" fill="#76a652"/>
        </g>
        <g id="roof20">
          <ellipse rx="27" ry="9" cx="5" cy="3" fill="#382721" opacity=".4"/>
          <path d="M-20-23H20V2H-20Z" fill="#ffdcaa" stroke="#714535" stroke-width="2"/>
          <path d="M-20-22H20M-18-22V1M6-22V1" stroke="#945135" stroke-width="3"/>
          <path d="M-12 1V-12Q-7-18-2-12V1Z M10-15H15V-8H10Z" fill="#4c3034"/>
          <path d="M-26-20L-17-36H16L26-20Z" fill="url(#roofTerracotta)" stroke="#764132" stroke-width="2"/>
          <path d="M-17-36H16M-24-21H24" stroke="#ffc778" stroke-width="2"/>
        </g>
        <g id="topPine">
          <ellipse cx="4" cy="6" rx="17" ry="13" fill="#172d1e" opacity=".32" />
          <circle r="16" fill="#214d3b" />
          <circle cx="-3" cy="-3" r="12" fill="#2f694e" />
          <circle cx="-5" cy="-5" r="7" fill="#468964" />
          <circle cx="-6" cy="-6" r="2.5" fill="#77b384" />
        </g>
        <g id="topTower">
          <ellipse cx="5" cy="7" rx="22" ry="18" fill="#1b2620" opacity=".36" />
          <circle r="19" fill="#8b7152" stroke="#5b4633" stroke-width="2" />
          <circle cy="-2" r="16" fill="url(#stoneTop)" stroke="#6f573d" stroke-width="1.5" />
          <path d="M-18 0V13Q0 28 18 13V0Z" fill="#a78359" stroke="#684937"/>
          <path d="M-12 7v7M-1 9v8M10 7v7" stroke="#47312c" stroke-width="3"/>
          <ellipse cy="-5" rx="17" ry="13" fill="#eed198" stroke="#6c4c34" stroke-width="2"/>
          <circle cy="-4" r="11" fill="url(#roofTerracotta)" stroke="#6a2722" stroke-width="1.4" />
          <circle cy="-4" r="3" fill="#ffd97d" />
        </g>
      </defs>

      <!-- Base Terrain & Topographic Contours -->
      <rect width="1000" height="620" fill="url(#meadowGrad)" />
      <ellipse cx="220" cy="300" rx="190" ry="135" fill="#7fa157" opacity=".45" />
      <ellipse cx="830" cy="400" rx="150" ry="155" fill="#6b7454" opacity=".42" />
      <g pointer-events="none">
        <path d="M0 105L81 14 123 53 192 0H252L332 88 415 8 438 57 488 26 593 117 386 87 243 114 126 85 0 135Z" fill="#50754a"/>
        <path d="M0 133L81 14 51 82 99 55 79 92 192 0 138 83 193 64 224 22 271 97 175 86 138 112Z" fill="#37594b"/>
        <path d="M169 23L192 0H252L274 24 245 14 229 33 211 12 191 29Z" fill="#bac590" opacity=".7"/>
        <use v-for="n in 26" :key="'fir20'+n" href="#pine20" :transform="'translate('+(n<=13?12+(n*31)%78:910+(n*29)%88)+' '+(n<=13?50+n*41:208+(n-14)*32)+') scale('+(.67+n%4*.19)+')'"/>
        <use v-for="n in 12" :key="'hill20'+n" href="#pine20" :transform="'translate('+(70+n*41)+' '+(91+n%3*9)+') scale(.72)'"/>
      </g>
      <g pointer-events="none">
        <rect y="95" width="1000" height="525" fill="url(#grass21)"/>
        <use v-for="(pt,i) in [[122,236],[99,270],[125,398],[92,362],[258,405],[234,420],[268,558],[713,515],[747,495],[749,540],[774,438],[910,244],[863,246],[810,227]]"
          :key="'garden'+i" href="#pear21" :x="pt[0]" :y="pt[1]"/>
        <use v-for="(pt,i) in [[310,331],[326,341],[667,344],[684,336],[439,449],[557,454],[403,542],[583,542],[161,242],[784,286],[895,407],[88,551],[927,580],[613,604],[390,599]]"
          :key="'cypress'+i" href="#cypress21" :x="pt[0]" :y="pt[1]"/>
        <g transform="translate(232 595)">
          <use href="#han21" x="-26" y="-12"/>
          <use href="#han21" x="25" y="-16"/>
          <use href="#han21" y="6"/>
        </g>
        <g transform="translate(795 585)">
          <use href="#han21" x="-26"/>
          <use href="#han21" x="25" y="-11"/>
          <use href="#dome21" x="25" y="-41"/>
        </g>
      </g>
      <!-- Elevated Central Citadel Hill -->
      <ellipse cx="504" cy="264" rx="162" ry="118" fill="#3a5233" opacity=".35" />
      <ellipse cx="500" cy="256" rx="154" ry="112" fill="url(#hillGrad)" stroke="#5b7742" stroke-width="2" />

      <g pointer-events="none">
        <ellipse cx="501" cy="266" rx="147" ry="106" fill="none" stroke="#3a382b" stroke-width="16" opacity=".32"/>
        <ellipse cx="500" cy="261" rx="146" ry="105" fill="none" stroke="#bc9d6d" stroke-width="16"/>
        <ellipse cx="500" cy="261" rx="146" ry="105" fill="none" stroke="#236877" stroke-width="11"/>
        <ellipse cx="500" cy="259" rx="146" ry="105" fill="none" stroke="#62adab" stroke-width="6"/>
        <ellipse class="river-flow" cx="500" cy="259" rx="146" ry="105" fill="none" stroke="#92e2df" stroke-dasharray="6 24" stroke-width="2"/>
      </g>
      <!-- Winding Anatolian River (North-East) -->
      <path d="M 605 -15 Q 690 88, 805 112 T 1020 205" fill="none" stroke="#c8b482" stroke-width="58" stroke-linecap="round" opacity=".55" />
      <path d="M 605 -15 Q 690 88, 805 112 T 1020 205" fill="none" stroke="url(#riverGrad)" stroke-width="44" stroke-linecap="round" />
      <path class="river-flow" d="M 615 -8 Q 695 86, 808 111 T 1015 202" fill="none" stroke="#9ce2ea" stroke-width="4" stroke-dasharray="14 22" stroke-linecap="round" opacity=".6" />
      <!-- Wooden Arched Bridge -->
      <g transform="translate(744 98) rotate(22)">
        <rect x="-18" y="-26" width="36" height="52" rx="4" fill="#8b5a34" stroke="#4d301c" stroke-width="2" />
        <path d="M-16 -18H16 M-16 -9H16 M-16 0H16 M-16 9H16 M-16 18H16" stroke="#5f3b20" stroke-width="2" />
        <rect x="-19" y="-26" width="4" height="52" fill="#b77e4b" />
        <rect x="15" y="-26" width="4" height="52" fill="#b77e4b" />
      </g>
      <!-- Bobbing River Boat -->
      <g class="boat" transform="translate(868 134) rotate(18)">
        <path d="M-18 0 Q0 -11 18 0 Q0 11 -18 0 Z" fill="#8e5832" stroke="#4c2c18" stroke-width="1.5" />
        <path d="M-11 0 Q0 -6 11 0 Q0 6 -11 0 Z" fill="#c58f56" />
        <line x1="-2" y1="-5" x2="-2" y2="5" stroke="#5c361e" stroke-width="2.2" />
      </g>

      <!-- Cobblestone Road Network Radiating from Central Plaza -->
      <g stroke="url(#cobble)" stroke-linecap="round" stroke-linejoin="round" fill="none">
        <path d="M500 326 L500 578" stroke-width="24" />
        <path d="M210 318 Q350 358 500 392 Q665 405 818 348" stroke-width="20" />
        <path d="M230 175 Q340 230 430 278" stroke-width="16" />
        <path d="M165 466 Q290 442 365 420" stroke-width="16" />
        <path d="M500 392 Q645 438 825 492" stroke-width="17" />
        <path d="M575 266 Q650 248 712 228" stroke-width="16" />
      </g>
      <g fill="#835132" stroke="#4b3127" stroke-width="2" pointer-events="none">
        <path d="M481 331H519V371H481Z"/>
        <path d="M483 336H517M483 343H517M483 350H517M483 357H517M483 364H517"/>
        <path d="M484 330V371M516 330V371" stroke="#ecbd77" stroke-width="4"/>
      </g>
      <g pointer-events="none" v-if="regalia!=='classic'">
       <path d="M500 333V371M500 419V556" :stroke="regalia==='palace'?'#7a295a':'#20566e'" stroke-width="17"/>
       <path d="M493 333V371M507 333V371M493 419V556M507 419V556" stroke="#ffd678" stroke-width="1.6"/>
       <path v-for="n in 10" :key="'carpet'+n" :transform="'translate(500 '+(n<3?328+n*14:385+n*16)+')'" d="M0-5L4 0 0 5-4 0Z" fill="#f3c67a"/>
       <g v-for="x in [469,531]" :key="'flag'+x">
        <g v-for="y in [361,434,505,553]" :key="y" :transform="'translate('+x+' '+y+') scale('+(x===469?-1:1)+' 1)'">
         <ellipse rx="8" ry="3" fill="#271824" opacity=".4"/>
         <path d="M0 0V-43" stroke="#593626" stroke-width="3"/>
         <path class="banner" d="M0-39Q13-44 26-36L20-28 26-21Q14-28 0-23Z" :fill="regalia==='palace'?'#742663':'#156281'" stroke="#ffd679" stroke-width="1.5"/>
         <circle cy="-44" r="3.3" fill="#ffe29d"/>
         <path d="M11-37L16-31 11-26 7-31Z" fill="#ffe2a3"/>
        </g>
       </g>
      </g>
      <!-- Central Plaza & Ornate Fountain -->
      <circle cx="500" cy="392" r="34" fill="url(#cobble)" stroke="#a0885c" stroke-width="2.5" />
      <circle cx="500" cy="392" r="24" fill="#d9c499" stroke="#9e8459" stroke-width="1.5" />
      <circle cx="500" cy="392" r="14" fill="#46a3b0" stroke="#7c6848" stroke-width="3" />
      <circle class="fountain-ripple" cx="500" cy="392" r="9" fill="none" stroke="#c8f6fa" stroke-width="1.6" />
      <circle cx="500" cy="392" r="3.5" fill="#e6d6b3" />

      <g transform="translate(500 392)" pointer-events="none">
        <path d="M-5 0L-2-13H2L5 0Z" fill="#c58b54"/>
        <ellipse cy="-13" rx="8" ry="4" fill="#8ce4ef" stroke="#ffe5ad" stroke-width="2"/>
        <path class="spray19" d="M0-14Q-15-38-12 2M0-14Q15-38 12 2M0-16V-32" fill="none" stroke="#d2ffff" stroke-width="3" stroke-dasharray="7 3"/>
      </g>
      <!-- Perimeter Palisade / Fence (wraps settlement when built!) -->
      <g
        v-if="levels.fence"
        class="bldg-hit"
        :class="{ 'is-selected': selected === 'fence' }"
        @click="pickBuilding('fence')"
      >
        <path
          d="M 105 210 Q 100 548 468 576 M 532 576 Q 905 552 908 250"
          fill="none"
          stroke="#5b3b22"
          stroke-width="11"
          stroke-linecap="round"
        />
        <path
          d="M 105 210 Q 100 548 468 576 M 532 576 Q 905 552 908 250"
          fill="none"
          stroke="#c28d53"
          stroke-width="6"
          stroke-dasharray="7 5"
          stroke-linecap="round"
        />
        <path d="M105 212Q130 66 347 109Q470 130 608 93M668 118Q901 121 908 250" fill="none" stroke="#563f28" stroke-width="12"/>
        <path d="M105 212Q130 66 347 109Q470 130 608 93M668 118Q901 121 908 250" fill="none" stroke="#d7a961" stroke-width="8" stroke-dasharray="6 5"/>
        <g v-if="levels.fence>=2">
          <use v-for="(pt,j) in [[105,210],[151,391],[315,544],[694,540],[908,250],[886,396]]" :key="'turret20'+j" href="#topTower"
            :transform="'translate('+pt.join(' ')+') scale('+Math.min(1.19,.6+levels.fence*.065)+')'"/>
        </g>
        <!-- Fortified South Gate -->
        <g transform="translate(500 572)">
          <rect x="-38" y="-12" width="16" height="24" rx="3" fill="#8b5a34" stroke="#472c18" stroke-width="2" />
          <rect x="22" y="-12" width="16" height="24" rx="3" fill="#8b5a34" stroke="#472c18" stroke-width="2" />
          <path d="M-24 -6 H24" stroke="#d9a462" stroke-width="5" />
        </g>
      </g>
      <!-- Empty Fence Plot Marker when not built -->
      <g
        v-else
        class="bldg-hit"
        :class="{ 'is-selected': selected === 'fence' }"
        transform="translate(335 560)"
        @click="pickBuilding('fence')"
      >
        <rect x="-34" y="-12" width="68" height="24" rx="8" fill="#5e4d3355" stroke="#ffe6a8" stroke-dasharray="5 4" stroke-width="2" />
      </g>

      <g v-if="level>=2" pointer-events="none">
        <path d="M321 243V168Q494 72 677 166V217" fill="none" stroke="#79634a" stroke-width="12"/>
        <path d="M321 243V168Q494 72 677 166V217" fill="none" stroke="#f8d993" stroke-width="7" stroke-dasharray="8 6"/>
        <use href="#topTower" transform="translate(321 163) scale(.73)"/>
        <use href="#topTower" transform="translate(675 161) scale(.73)"/>
        <use v-for="n in Math.min(8,level-2)" :key="'court20'+n" href="#roof20"
          :transform="'translate('+(n%2?266+Math.floor(n/2)*35:734-Math.floor((n-1)/2)*34)+' '+(n%2?262+(n%3)*17:316-(n%3)*11)+') scale(.78)'"/>
      </g>
      <!-- Selected Building Ground Halo -->
      <circle
        v-if="selected && SITES[selected]"
        class="select-ring"
        :cx="SITES[selected].x"
        :cy="SITES[selected].y"
        :r="SITES[selected].r"
        fill="rgba(255, 224, 130, 0.14)"
        stroke="#ffe082"
        stroke-width="3"
        stroke-dasharray="10 6"
      />

      <!-- 1. CENTRAL CITADEL / KEEP (İç Kale) -->
      <g class="bldg-hit" transform="translate(500 255)" @click="pickBuilding('keep')">
        <!-- Outer Stone Curtain Wall -->
        <rect x="-92" y="-70" width="184" height="140" rx="14" fill="#1d2b22" opacity=".32" transform="translate(7 9)" />
        <rect x="-92" y="-70" width="184" height="140" rx="14" fill="url(#stoneTop)" stroke="#6d563c" stroke-width="3" />
        <!-- Inner Courtyard -->
        <rect x="-74" y="-52" width="148" height="104" rx="8" fill="#bda378" stroke="#856b49" stroke-width="2" />
        <rect x="-62" y="-42" width="124" height="84" rx="5" fill="#ccb58c" opacity=".6" />
        <!-- Crenellations along top/bottom wall -->
        <path d="M-76 -70 H76 M-76 70 H76" stroke="#f4e6c6" stroke-width="5" stroke-dasharray="10 8" />
        <path d="M-91 48H91V77H-91Z" fill="#836042" stroke="#503b32" stroke-width="3"/>
        <path d="M-90 49H90M-89 68H89" stroke="#e2b47b" stroke-width="9" stroke-dasharray="8 5"/>
        <ellipse cy="31" rx="82" ry="21" fill="#352633" opacity=".45"/>
        <path d="M-19 34L-31 70H31L19 34Z" fill="#be9361" stroke="#745339" stroke-width="2"/>
        <path d="M-22 46H22M-24 52H24M-27 59H27M-29 66H29M-14 46L-16 52M8 52L9 59M-6 59L-7 66" stroke="#805a3e" fill="none"/>
        <Stronghold :flag43="flag43" :transform="'translate(0 40) scale('+(.42+Math.min(level,5)*.018)+')'" :health="1" :left="true" :right="true" :level="level"/>
        <g pointer-events="none">
         <path d="M-78 61L-68 66-60 63-70 58ZM62 61L72 66 80 63 70 58Z" fill="#332c36" opacity=".5"/>
         <g v-for="side in [-1,1]" :key="'watch44'+side" :transform="'translate('+side*73+' 54)'">
          <ellipse cy="8" rx="8" ry="4" fill="#382835" opacity=".4"/>
          <path d="M-4 3V-9H4V3Z" fill="#b0443c" stroke="#452b36" stroke-width="1.4"/>
          <path d="M-4-7H4M-3 4L-5 9M3 4L5 9M-5-7L-8 2M5-7L8 2" stroke="#493341" stroke-width="2"/>
          <circle cy="-14" r="4" fill="#e5ba8e"/><path d="M-5-16H5L3-22H-3Z" fill="#f0d0a0"/>
          <path d="M9 4V-23" stroke="#c59f6b" stroke-width="1.7"/>
         </g>
        </g>
        <!-- Four Corner Watchtowers -->
        <use href="#topTower" x="-90" y="-68" />
        <use href="#topTower" x="90" y="-68" />
        <use href="#topTower" x="-90" y="68" />
        <use href="#topTower" x="90" y="68" />
        <!-- Extra Inner Towers at Level 3+ -->
        <use v-if="level >= 3" href="#topTower" transform="translate(-96 0) scale(.76)" />
        <use v-if="level >= 3" href="#topTower" transform="translate(96 0) scale(.76)" />
        <g v-if="level>=4">
          <path d="M-85 63H85" stroke="#f6cb77" stroke-width="4"/>
          <path v-for="j in 2" :key="'pavilion20'+j" :transform="'translate('+(j===1?-90:90)+' 54)'"
            d="M-21 5L0-29 21 5Z" :fill="level>=6?'#126c72':'#b84531'" stroke="#ffe39a" stroke-width="2"/>
        </g>
        <!-- South Gatehouse & Braziers -->
        <rect x="-22" y="54" width="44" height="26" rx="4" fill="#8b704f" stroke="#533f2b" stroke-width="2" />
        <path d="M-24 80V55L0 40 24 55V80Z" fill="#e7bc7b" stroke="#573927" stroke-width="3"/>
        <path d="M-30 57Q-6 50 0 31Q6 50 30 57Z" fill="#17535b" stroke="#ffce7a" stroke-width="3"/>
        <path d="M-13 80V67Q0 48 13 67V80" fill="#281b23" stroke="#895239" stroke-width="3"/>
        <path d="M-11 80H11L16 103H-16Z" fill="#743628" stroke="#efc87a" stroke-width="2"/>
        <g v-for="x in [-1,1]" :key="'silk'+x" :transform="'translate('+x*52+' 47)'">
          <path d="M0 0V62" stroke="#49272a" stroke-width="4"/>
          <path d="M-14 1H14V35L0 48-14 35Z" :fill="regalia==='voyager'?'#136b84':regalia==='palace'?'#743975':'#a82a38'" stroke="#ffcf7b" stroke-width="2"/>
          <path d="M4 9A11 11 0 1 0 9 26A10 10 0 0 1 4 9" fill="#fff2bf"/>
          <circle cy="60" r="7" fill="#ffda80" stroke="#7b4c2e" stroke-width="3"/>
        </g>
        <circle class="brazier" cx="-26" cy="74" r="4.5" fill="#ff9f43" />
        <circle class="brazier" cx="26" cy="74" r="4.5" fill="#ff9f43" />
      </g>

      <g pointer-events="none">
       <g v-for="i in 2" :key="'guard'+i" :transform="i===1?'translate(387 330)':'translate(613 330) scale(-1 1)'">
        <g class="watch16" :style="{animationDelay:i===1?'0s':'-5s'}">
         <ellipse cy="2" rx="11" ry="4" fill="#213128" opacity=".55"/>
         <path d="M-3-7L-5 0M3-7L5 0" stroke="#242636" stroke-width="4"/>
         <path d="M-5-17H5L8-4H-8Z" fill="#92243c" stroke="#452636"/>
         <path d="M-6-9H6M0-16V-9" stroke="#ffd074" stroke-width="1.8"/>
         <circle cy="-20" r="4.6" fill="#cf8b5c"/>
         <path d="M-6-21Q-7-31 1-30Q7-29 6-21Z" fill="#fff4c8" stroke="#8c5939"/>
         <path d="M-5-22H5" stroke="#bc363c" stroke-width="2"/>
         <path d="M8-2V-32" stroke="#5c3726" stroke-width="2"/>
         <path d="M8-32L21-29 16-25 21-20 8-23Z" fill="#c42c40"/>
        </g>
       </g>
      </g>
      <!-- 2. WINDMILL (Değirmen) -->
      <g class="bldg-hit" transform="translate(225 165)" @click="pickBuilding('wind')">
        <template v-if="levels.wind">
          <ellipse cx="6" cy="8" rx="34" ry="28" fill="#1b2c1d" opacity=".32" />
          <circle r="27" fill="url(#stoneTop)" stroke="#6d563c" stroke-width="2.2" />
          <circle cy="-3" r="19" fill="url(#roofTerracotta)" stroke="#632620" stroke-width="1.8" />
          <circle cy="-3" r="4" fill="#ffe194" />
          <g class="rotor" transform="translate(0 -3)">
            <g v-for="i in 4" :key="i" :transform="'rotate(' + i * 90 + ')'">
              <line x1="0" y1="0" x2="0" y2="-46" stroke="#6d4528" stroke-width="3.5" />
              <rect x="2" y="-44" width="11" height="32" rx="2" fill="#f7e3b2" stroke="#a67948" stroke-width="1.3" />
            </g>
            <circle r="5.5" fill="#5e3a22" />
          </g>
        </template>
        <g v-else>
          <circle r="30" fill="#a88c5844" stroke="#ffebae" stroke-dasharray="6 5" stroke-width="2" />
          <text y="5" text-anchor="middle" fill="#fff2c9" font-size="18" font-weight="700">+</text>
        </g>
      </g>

      <!-- 3. FARM / WHEAT FIELDS (Ekinlik) -->
      <g class="bldg-hit" transform="translate(205 315)" @click="pickBuilding('farm')">
        <rect x="-66" y="-46" width="132" height="92" rx="12" fill="#6f4f32" stroke="#4f3722" stroke-width="2" />
        <g v-for="r in 5" :key="'row' + r" :transform="'translate(-56 ' + (-36 + (r - 1) * 18) + ')'">
          <rect width="112" height="12" rx="4" fill="#d9a13b" />
          <path class="wheat-sway" d="M4 6 H108" stroke="#ffe184" stroke-width="4" stroke-dasharray="6 5" />
        </g>
        <!-- Haystacks & Farmhouse Shed -->
        <circle cx="-48" cy="-32" r="10" fill="#e6b952" stroke="#996e27" stroke-width="1.5" />
        <circle cx="-34" cy="-36" r="8" fill="#f0c865" stroke="#996e27" stroke-width="1.5" />
        <g transform="translate(46 -26)">
          <rect x="-15" y="-12" width="30" height="24" rx="3" fill="url(#roofTerracotta)" stroke="#5e251d" stroke-width="1.6" />
          <line x1="-15" y1="0" x2="15" y2="0" stroke="#f09d65" stroke-width="2" />
        </g>
      </g>

      <!-- 4. LUMBER MILL (Kereste) -->
      <g class="bldg-hit" transform="translate(145 470)" @click="pickBuilding('mill')">
        <ellipse cx="4" cy="8" rx="48" ry="34" fill="#182b1d" opacity=".28" />
        <rect x="-42" y="-26" width="46" height="36" rx="4" fill="url(#roofTerracotta)" stroke="#5e2a20" stroke-width="2" />
        <line x1="-42" y1="-8" x2="4" y2="-8" stroke="#f0a26a" stroke-width="2.5" />
        <!-- Stacked Timber Logs -->
        <g transform="translate(22 10)" stroke="#4c2d19" stroke-width="1.4">
          <rect x="-16" y="-22" width="34" height="8" rx="3" fill="#b77e45" />
          <rect x="-14" y="-12" width="34" height="8" rx="3" fill="#9c6533" />
          <rect x="-18" y="-2" width="34" height="8" rx="3" fill="#c48c4f" />
        </g>
        <use href="#han21" x="-19" y="13"/>
        <path d="M16-2L20-46H26L30-2M16-42L0-48 4-55 47-39 44-34Z" stroke="#563722" stroke-width="2" fill="#bc8244"/>
        <path d="M40-38V-5" stroke="#4e382c" stroke-width="2"/>
        <!-- Tree Stump & Sawhorse -->
        <circle cx="-26" cy="24" r="8" fill="#d9b27a" stroke="#6b4528" stroke-width="2" />
      </g>

      <!-- 5. BAZAAR / MARKET (Pazar) -->
      <g class="bldg-hit" transform="translate(360 420)" @click="pickBuilding('market')">
        <rect x="-56" y="-40" width="112" height="80" rx="14" fill="#c9b385" stroke="#8a7249" stroke-width="2" />
        <path d="M-58 39H58V48H-58Z" fill="#835337"/>
        <use href="#stall21" x="-28" y="-21" color="#c93639"/>
        <use href="#stall21" x="28" y="-21" color="#276c76"/>
        <use href="#stall21" x="-28" y="19" color="#ed9a29"/>
        <use href="#stall21" x="28" y="19" color="#803058"/>
        <use href="#trader21" x="4" y="49" color="#41689a"/>
        <use href="#trader21" x="-61" y="32" color="#a7313e"/>
        <use href="#trader21" x="60" y="29" color="#875638"/>
      </g>

      <!-- 6. RESIDENTIAL QUARTER (Konut) -->
      <g class="bldg-hit" transform="translate(485 515)" @click="pickBuilding('house')">
        <template v-if="levels.house">
          <g
            v-for="(pos, idx) in [[-44, -12], [6, -18], [52, -8], [-22, 22], [32, 22]].slice(0, houseCount)"
            :key="'h' + idx"
            :transform="'translate(' + pos[0] + ' ' + pos[1] + ')'"
          >
            <use href="#han21" y="14"/>
            <circle v-if="idx===0" class="chimney-smoke" cx="11" cy="-36" r="4.5" fill="#fff6d6"/>
          </g>
        </template>
        <g v-else>
          <rect x="-46" y="-24" width="92" height="48" rx="10" fill="#a88c5844" stroke="#ffebae" stroke-dasharray="6 5" stroke-width="2" />
          <text y="6" text-anchor="middle" fill="#fff2c9" font-size="18" font-weight="700">+</text>
        </g>
      </g>

      <!-- 7. GRANARY / BARN (Ambar) -->
      <g class="bldg-hit" transform="translate(645 445)" @click="pickBuilding('barn')">
        <template v-if="levels.barn">
          <rect x="-38" y="-26" width="76" height="52" rx="6" fill="#1b2b1e" opacity=".32" transform="translate(5 6)" />
          <rect x="-38" y="-26" width="76" height="52" rx="6" fill="#8f452c" stroke="#4d2417" stroke-width="2.2" />
          <path d="M-38 0 H38" stroke="#e6a66a" stroke-width="3" />
          <path d="M-24 -26 V26 M24 -26 V26" stroke="#612c1b" stroke-width="2" />
          <path d="M-45-10L0-44 45-10Z" fill="url(#roofTerracotta)" stroke="#713523" stroke-width="3"/>
          <path d="M-43-9H43M-18 24V-9H18V24M-14-6L14 21M14-6L-14 21" fill="none" stroke="#f5bc6a" stroke-width="4"/>
          <!-- Grain Sacks & Barrels -->
          <circle cx="-46" cy="8" r="7" fill="#e6be6c" stroke="#7d5c25" stroke-width="1.4" />
          <circle cx="-46" cy="-5" r="6" fill="#f0ca78" stroke="#7d5c25" stroke-width="1.4" />
          <circle cx="46" cy="10" r="6.5" fill="#9e6234" stroke="#4a2b14" stroke-width="1.4" />
        </template>
        <g v-else>
          <rect x="-36" y="-24" width="72" height="48" rx="10" fill="#a88c5844" stroke="#ffebae" stroke-dasharray="6 5" stroke-width="2" />
          <text y="6" text-anchor="middle" fill="#fff2c9" font-size="18" font-weight="700">+</text>
        </g>
      </g>

      <!-- 8. IMPERIAL MINT (Darphane) -->
      <g class="bldg-hit" transform="translate(715 225)" @click="pickBuilding('mint')">
        <rect x="-38" y="-28" width="76" height="56" rx="8" fill="#1b2b20" opacity=".34" transform="translate(5 6)" />
        <rect x="-38" y="-28" width="76" height="56" rx="8" fill="url(#stoneTop)" stroke="#685038" stroke-width="2.2" />
        <use href="#dome21" transform="translate(-33 -16) scale(.69)"/>
        <use href="#dome21" transform="translate(32 -16) scale(.69)"/>
        <use href="#dome21" transform="translate(0 -23) scale(1.1)"/>
        <path d="M-38-13H38M-34-14V17M34-14V17" fill="none" stroke="#80563e" stroke-width="4"/>
        <path d="M-11 27V4Q0-13 11 4V27Z" fill="#446269" stroke="#68462b" stroke-width="2"/>
        <path d="M-22-5V9M22-5V9" stroke="#584132" stroke-width="8"/>
        <circle cy="-8" r="9" fill="#ffcf5d" stroke="#995328" stroke-width="2"/>
        <path d="M0-14L4-8 0-2-4-8Z" fill="#a75925"/>
        <use href="#trader21" x="47" y="34" color="#487e75"/>
        <!-- Gold Bullion Crates -->
        <rect x="-32" y="16" width="14" height="9" rx="2" fill="#f5c64c" stroke="#8c6216" stroke-width="1.3" />
        <rect x="18" y="16" width="14" height="9" rx="2" fill="#f5c64c" stroke="#8c6216" stroke-width="1.3" />
        <circle class="chimney-smoke" cx="28" cy="-20" r="5" fill="#ffe19c" />
      </g>

      <!-- 9. LIMESTONE QUARRY (Taş Ocağı) -->
      <g class="bldg-hit" transform="translate(835 340)" @click="pickBuilding('quarry')">
        <path d="M-54 -14 L-26 -42 L34 -36 L56 4 L32 42 L-34 38 Z" fill="#8b8374" stroke="#575146" stroke-width="2.2" />
        <path d="M-36 -8 L-16 -26 L24 -22 L38 4 L18 26 L-22 24 Z" fill="#b4aa96" />
        <path d="M-18 -2 L-4 -14 L16 -10 L22 6 L4 14 L-12 10 Z" fill="#d8cfbc" />
        <!-- Cut Stone Blocks -->
        <rect x="-46" y="18" width="16" height="12" rx="2" fill="#e8e0cf" stroke="#7d7463" stroke-width="1.4" />
        <rect x="-26" y="24" width="16" height="12" rx="2" fill="#ddd4c0" stroke="#7d7463" stroke-width="1.4" />
        <!-- Swinging Wooden Crane -->
        <g class="crane-arm" transform="translate(18 -14)">
          <line x1="0" y1="0" x2="-32" y2="18" stroke="#6b4426" stroke-width="4" stroke-linecap="round" />
          <circle r="5" fill="#4f311b" />
          <rect x="-37" y="14" width="10" height="10" fill="#efe6d5" stroke="#7d7463" stroke-width="1.2" />
        </g>
      </g>

      <!-- 10. MOUNTAIN MINE (Maden) -->
      <g class="bldg-hit" transform="translate(845 495)" @click="pickBuilding('mine')">
        <template v-if="levels.mine">
          <path d="M-52 24 L-34 -38 L8 -48 L48 -24 L56 26 Z" fill="#5e5a54" stroke="#3c3935" stroke-width="2.2" />
          <path d="M-34 -38 L8 -48 L22 -6 L-20 4 Z" fill="#888175" />
          <!-- Gold Ore Veins -->
          <path d="M-24 -16 L-12 -22 L-14 -10 Z M26 -14 L38 -18 L34 -6 Z" fill="#ffda66" />
          <!-- Mine Portal -->
          <rect x="-18" y="-8" width="36" height="28" rx="6" fill="#232024" stroke="#b88446" stroke-width="4" />
          <!-- Iron Track & Animated Ore Cart -->
          <path d="M-12 20 Q-34 32 -56 36 M10 20 Q-16 36 -48 44" stroke="#473c34" stroke-width="2.5" fill="none" />
          <g class="ore-cart" transform="translate(-8 22)">
            <rect x="-10" y="-7" width="20" height="14" rx="3" fill="#8c542b" stroke="#362418" stroke-width="1.6" />
            <circle cx="-3" cy="0" r="3" fill="#ffdb6b" />
            <circle cx="4" cy="-1" r="2.5" fill="#d4d0c5" />
          </g>
        </template>
        <g v-else>
          <path d="M-42 20 L-22 -24 L26 -24 L42 20 Z" fill="#7c756655" stroke="#ffebae" stroke-dasharray="6 5" stroke-width="2" />
          <text y="6" text-anchor="middle" fill="#fff2c9" font-size="18" font-weight="700">+</text>
        </g>
      </g>

      <!-- Pine Groves Around the Valley -->
      <use
        v-for="(p, idx) in PINE_SPOTS"
        :key="'pine' + idx"
        href="#topPine"
        :transform="'translate(' + p[0] + ' ' + p[1] + ') scale(' + p[2] + ')'"
      />

      <g pointer-events="none">
        <use href="#trader21" x="477" y="428" color="#1f7584"/>
        <use href="#trader21" x="514" y="453" color="#aa3338"/>
        <use href="#trader21" x="615" y="394" color="#67446a"/>
        <use href="#trader21" x="183" y="377" color="#b85834"/>
      </g>
      <!-- Grazing Sheep in Western Meadow -->
      <g v-for="s in sheep" :key="'sh' + s.id" :transform="'translate(' + s.x.toFixed(1) + ' ' + s.y.toFixed(1) + ')'">
        <ellipse cx="0" cy="4" rx="7" ry="3.5" fill="#182b18" opacity=".28" />
        <g :transform="'scale(' + s.facing + ' 1) translate(0 ' + (s.grazing ? 0 : Math.abs(Math.sin(s.phase)) * -2) + ')'">
          <ellipse rx="6.5" ry="4.5" fill="#f7f4e8" stroke="#c7bfa8" stroke-width="1" />
          <circle :cx="s.grazing ? 7 : 6" :cy="s.grazing ? 2 : -1" r="2.6" fill="#3b3430" />
        </g>
      </g>

      <!-- Autonomous Living Villagers (Depth-Sorted!) -->
      <g v-for="v in sortedVillagers" :key="'v' + v.id" :transform="'translate(' + v.x.toFixed(1) + ' ' + v.y.toFixed(1) + ')'">
        <!-- Soft Ground Shadow -->
        <ellipse cx="0" cy="3" rx="7.5" ry="3.6" fill="#101f18" opacity=".36" />
        <!-- Character Body with Stride Bob & Facing Flip -->
        <g :transform="'scale(' + v.facing + ' 1) translate(0 ' + (v.state === 'walk' ? -Math.abs(Math.sin(v.phase)) * 2.8 : 0) + ')'">
          <!-- Animated Striding Legs -->
          <line
            x1="-2"
            y1="-5"
            :x2="-2 + (v.state === 'walk' ? Math.sin(v.phase) * 3.8 : 0)"
            y2="2"
            stroke="#2a242b"
            stroke-width="2.4"
            stroke-linecap="round"
          />
          <line
            x1="2"
            y1="-5"
            :x2="2 - (v.state === 'walk' ? Math.sin(v.phase) * 3.8 : 0)"
            y2="2"
            stroke="#2a242b"
            stroke-width="2.4"
            stroke-linecap="round"
          />
          <!-- Tunic / Cape -->
          <path d="M-5 -14 H5 L6.5 -4 H-6.5 Z" :fill="v.tunic" stroke="#261c1d" stroke-width="1" />
          <line x1="-4.5" y1="-8" x2="4.5" y2="-8" :stroke="v.trim" stroke-width="1.6" />
          <!-- Head & Hat (Turban / Helmet / Cap) -->
          <circle cy="-18" r="4.2" fill="#e0a97c" />
          <path v-if="v.hat === 'turban'" d="M-5 -19 Q0 -26 5 -19 Q0 -17 -5 -19 Z" fill="#fff3cf" stroke="#c89e5a" stroke-width=".9" />
          <path v-else-if="v.hat === 'helmet'" d="M-4.6 -19 Q0 -25 4.6 -19 Z" fill="#c7cfd4" stroke="#4f5a61" stroke-width="1" />
          <path v-else d="M-4.5 -19 Q0 -24 4.5 -19 Z" fill="#f2d699" />
          <!-- Tool / Weapon Arm -->
          <g :transform="'rotate(' + (v.state === 'work' ? Math.sin(v.phase) * 42 : v.state === 'walk' ? Math.sin(v.phase) * 14 : 0) + ' 4 -11)'">
            <line x1="3" y1="-11" x2="8" y2="-9" stroke="#e0a97c" stroke-width="2.2" stroke-linecap="round" />
            <!-- Guard Spear -->
            <line v-if="v.role === 'guard'" x1="7" y1="2" x2="9" y2="-24" stroke="#614228" stroke-width="1.8" />
            <path v-if="v.role === 'guard'" d="M7.5 -24 L9 -29 L10.5 -24 Z" fill="#e5edf0" />
            <!-- Working Tool (Scythe / Axe / Pickaxe / Hammer) -->
            <template v-else-if="v.state === 'work'">
              <line x1="7" y1="-9" x2="12" y2="-17" stroke="#5e3d24" stroke-width="1.8" />
              <path v-if="v.role === 'farmer'" d="M11 -17 Q16 -18 16 -11" fill="none" stroke="#dbe3e6" stroke-width="1.8" />
              <rect v-else-if="v.role === 'builder'" x="9" y="-19" width="6" height="3.5" fill="#ffd26a" />
              <path v-else d="M9 -18 L15 -15 L12 -12 Z" fill="#cfd8dc" />
            </template>
          </g>
          <!-- Carried Resource Bundle -->
          <g v-if="v.carrying !== 'none'" transform="translate(-5 -11)">
            <ellipse v-if="v.carrying === 'wheat'" rx="4.5" ry="3.2" fill="#f7cb5c" stroke="#9e721e" stroke-width="1" />
            <rect v-else-if="v.carrying === 'wood'" x="-5" y="-2.5" width="10" height="5" rx="1.5" fill="#b3773e" stroke="#543218" stroke-width="1" />
            <rect v-else-if="v.carrying === 'stone'" x="-4" y="-3.5" width="8" height="7" rx="1.5" fill="#dcd5c5" stroke="#6e685c" stroke-width="1" />
            <circle v-else-if="v.carrying === 'gold'" r="3.8" fill="#ffd75e" stroke="#9e6d12" stroke-width="1" />
          </g>
        </g>

        <!-- Expressive Micro-Bubble on Task Completion / Plaza Chat -->
        <g v-if="v.bubble" class="micro-bubble" transform="translate(0 -30)">
          <rect x="-8" y="-8" width="16" height="14" rx="5" fill="#132e33ee" stroke="#f5ce7f" stroke-width="1.1" />
          <circle v-if="v.bubble === 'coin'" cy="-1" r="3.4" fill="#ffd863" />
          <path v-else-if="v.bubble === 'wheat'" d="M-3 2 L3 -4 M-1 -4 L3 2" stroke="#ffd863" stroke-width="1.5" />
          <rect v-else-if="v.bubble === 'wood'" x="-4" y="-3" width="8" height="4" rx="1" fill="#d49557" />
          <rect v-else-if="v.bubble === 'stone'" x="-3.5" y="-3.5" width="7" height="5.5" rx="1" fill="#e6dfd0" />
          <path v-else-if="v.bubble === 'hammer'" d="M-3 2 L2 -3 M0 -4 L4 0" stroke="#ffd26e" stroke-width="1.6" />
          <path v-else-if="v.bubble === 'heart'" d="M0 2.5 C-4 0 -4 -4 0 -2 C4 -4 4 0 0 2.5 Z" fill="#ff7b7b" />
          <path v-else-if="v.bubble === 'shield'" d="M-3 -4 H3 V0 L0 3 L-3 0 Z" fill="#82e6c0" />
        </g>
      </g>

      <!-- Each building under construction has a scaffold, a working smith and a countdown. -->
      <g v-for="id in workKeys" :key="'work-'+id"
         :transform="'translate('+SITES[id].x+' '+(SITES[id].y+(id==='keep'?52:0))+')'"
         class="bldg-hit" @click.stop="pickBuilding(id)">
        <path d="M-47 35V-26M47 35V-26M-45 28L45-15M-45-15L45 28" stroke="#4c3020" stroke-width="7"/>
        <path d="M-47 35V-26M47 35V-26M-45 28L45-15M-45-15L45 28" stroke="#df9d50" stroke-width="3"/>
        <path d="M-55-20H55V-12H-55Z" fill="#a97040" stroke="#40251e" stroke-width="2"/>
        <g transform="translate(27 -21)">
          <path d="M-6-16H5L9 0H-10Z" fill="#d38324" stroke="#642c1c" stroke-width="2"/>
          <circle cy="-21" r="7" fill="#e6ac76" stroke="#813d23"/>
          <path d="M-9-22Q0-37 9-22Z" fill="#ffda77" stroke="#613417" stroke-width="1.5"/>
          <g class="hammer20">
            <path d="M0-9L-14-26" stroke="#5e3724" stroke-width="5"/>
            <path d="M-21-21L-10-31" stroke="#d6eff8" stroke-width="7"/>
          </g>
        </g>
        <circle class="build-spark" cx="0" cy="-27" r="5" fill="#ffe68a"/>
        <g v-if="workSites[id]" transform="translate(0 22)">
          <rect x="-63" y="-18" width="126" height="36" rx="16" fill="#0a2128" stroke="#ffcc66" stroke-width="3"/>
          <text y="8" text-anchor="middle" fill="#ffe6a0" :font-size="workSites[id].length>7?20:24" font-weight="800">{{workSites[id]}}</text>
        </g>
      </g>

      <!-- In-World Floating Action Badges (Upgrade Arrows, Build +, Lock, Daily Gift) -->
      <g v-if="interactive">
        <g
          v-for="(site, id) in SITES"
          :key="'badge-' + id"
          :transform="'translate(' + (site.x + 28) + ' ' + (site.y - 34) + ')'"
          class="world-badge"
          @click.stop="pickBuilding(id)"
        >
          <!-- Ready to Upgrade (Green-Gold Up Arrow) or Build New Plot (+) -->
          <g v-if="upgradeable[id] && !(id in workSites)" class="badge-bob">
            <circle r="15" :fill="levels[id] ? '#22a36b' : '#e5a43b'" stroke="#fff4cc" stroke-width="2.2" />
            <path
              v-if="levels[id]"
              d="M0 -7 L6 1 H2.5 V7 H-2.5 V1 H-6 Z"
              fill="#ffffff"
            />
            <path
              v-else
              d="M-6 0 H6 M0 -6 V6"
              stroke="#1b180e"
              stroke-width="3"
              stroke-linecap="round"
            />
          </g>
          <!-- Locked behind Keep level -->
          <g v-else-if="locked[id] && !(id in workSites)" opacity=".88">
            <circle r="12" fill="#2b383cdd" stroke="#9eb3b8" stroke-width="1.4" />
            <rect x="-4.5" y="-1" width="9" height="7" rx="1.5" fill="#d9e5e8" />
            <path d="M-2.8 -1 V-3.5 A2.8 2.8 0 0 1 2.8 -3.5 V-1" fill="none" stroke="#d9e5e8" stroke-width="1.6" />
          </g>
        </g>

        <!-- Daily Village Fair Gift Badge on Keep -->
        <g
          v-if="fairReady"
          class="world-badge badge-bob"
          transform="translate(458 198)"
          @click.stop="pickBuilding('keep')"
        >
          <circle r="16" fill="#d94e3b" stroke="#ffe599" stroke-width="2.2" />
          <rect x="-6" y="-4" width="12" height="9" rx="1.5" fill="#ffe69e" />
          <line x1="0" y1="-4" x2="0" y2="5" stroke="#d94e3b" stroke-width="2" />
          <line x1="-6" y1="0" x2="6" y2="0" stroke="#d94e3b" stroke-width="2" />
        </g>

        <!-- Automatic production runs directly into storage; no manual harvest tap needed -->
      </g>

      <!-- Harvest Ready Sparkles -->
      <g v-if="ready" pointer-events="none">
        <g
          v-for="(pt, idx) in [[205, 290], [715, 200], [145, 445], [835, 315]]"
          :key="'hg' + idx"
          :transform="'translate(' + pt[0] + ' ' + pt[1] + ')'"
        >
          <path class="harvest-glint" :style="{ animationDelay: -idx * 0.55 + 's' }" d="M0-11L2.8-2.8L11 0L2.8 2.8L0 11L-2.8 2.8L-11 0L-2.8-2.8Z" fill="#ffe894" />
        </g>
      </g>

      <g pointer-events="none">
       <g v-for="x in [353,647]" :key="'post'+x" :transform="'translate('+x+' 264)'">
        <ellipse cy="10" rx="20" ry="8" fill="#302533" opacity=".32"/>
        <path d="M-11 8V-20H11V8Z" fill="url(#stoneTop)" stroke="#5a4234" stroke-width="2"/>
        <path d="M-14-17L0-37 14-17Z" fill="url(#roofCopper)" stroke="#413c34" stroke-width="2"/>
        <path d="M0-42V-33M-15-17H15" stroke="#fdcf6e" stroke-width="2.5"/>
        <path d="M-3 6V-6Q0-12 3-6V6Z" fill="#42332c"/>
        <circle v-if="timeMode!=='day'" cy="-6" r="15" fill="url(#lanternGlow)" class="brazier"/>
       </g>
      </g>
      <!-- Soaring Birds Across the Valley -->
      <g class="soaring-birds" pointer-events="none">
        <g transform="translate(260 110)" opacity=".52">
          <path d="M-8 0 Q-4 -6 0 0 Q4 -6 8 0" fill="none" stroke="#24383b" stroke-width="2" />
          <path d="M18 -14 Q21 -19 25 -14 Q29 -19 32 -14" fill="none" stroke="#24383b" stroke-width="1.8" />
        </g>
      </g>

      <!-- Atmosphere Lighting Overlay (Sunset / Night Lanterns & Fireflies) -->
      <rect
        v-if="timeMode === 'sunset'"
        width="1000"
        height="620"
        fill="#d97136"
        opacity=".22"
        style="mix-blend-mode: multiply"
        pointer-events="none"
      />
      <g v-if="timeMode === 'night'" pointer-events="none">
        <rect width="1000" height="620" fill="#071a2b" opacity=".52" />
        <circle
          v-for="(g, i) in LANTERN_GLOWS"
          :key="'lg' + i"
          :cx="g[0]"
          :cy="g[1]"
          :r="g[2]"
          fill="url(#lanternGlow)"
        />
        <circle
          v-for="f in 12"
          :key="'ff' + f"
          class="firefly"
          :cx="90 + ((f * 79) % 820)"
          :cy="80 + ((f * 53) % 470)"
          r="2.4"
          fill="#ffe98a"
          :style="{ animationDelay: -f * 0.6 + 's' }"
        />
      </g>
      <g v-if="timeMode!=='day'" pointer-events="none">
        <g v-for="(pos,n) in [[481,365],[519,365],[410,302],[590,302],[475,453],[525,453],[476,565],[524,565]]" :key="n" :transform="'translate('+pos.join(' ')+')'">
         <circle r="32" fill="url(#lanternGlow)" class="brazier"/>
         <path d="M0 5V-10" stroke="#4d2d25" stroke-width="3"/>
         <path d="M-4-12H4L3-4H-3Z" fill="#fff2a6" stroke="#cb7332"/>
         <path d="M-6-12L0-17 6-12Z" fill="#492936"/>
        </g>
      </g>
      <Dock46 v-if="port46" :level="port46" :kind="ship46" transform="translate(137 474) scale(.88)"/>
    </svg>
    <GpuFxCanvas :mode="weatherFxMode" :paused="paused" />
    <Transition name="cache21">
      <button v-if="cacheReady" class="cache21" type="button" aria-label="Gizli hazine sandığını aç"
              :style="locations21[cacheSpot]" @click.stop="emit('discover')">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="49" fill="#ffc956" opacity=".2"/>
          <circle cx="50" cy="50" r="40" fill="#ffe97c" opacity=".55"/>
          <ellipse cx="50" cy="80" rx="38" ry="7" fill="#242524" opacity=".5"/>
          <path d="M16 47Q16 29 31 29H69Q84 29 84 47V53H80V78H20V53H16Z" fill="#72212a" stroke="#3b1c22" stroke-width="6"/>
          <path d="M17 45Q17 30 32 30H68Q83 30 83 45Z" fill="#e14c2b"/>
          <path d="M19 51H81M32 30V78M68 30V78M20 77H80" stroke="#ffcc47" stroke-width="6"/>
          <path d="M24 37H76M17 50H83" stroke="#fff5a0" stroke-width="2"/>
          <path d="M40 45H60V59L50 67 40 59Z" fill="#fdb641" stroke="#fff09d" stroke-width="2"/>
          <circle cx="50" cy="52" r="4" fill="#46252a"/><path d="M50 52V60" stroke="#46252a" stroke-width="4"/>
          <path class="glint21" d="M72 4L76 18 89 21 76 25 72 38 68 25 55 21 68 18Z M19 11L22 20 31 23 22 26 19 35 16 26 7 23 16 20Z" fill="#fffde0"/>
        </svg>
      </button>
    </Transition>
  </div>
</template>

<style scoped>
.diorama .cache21{position:absolute;z-index:3;width:clamp(44px,12%,78px);padding:0;margin:0;min-height:0;aspect-ratio:1;transform:translate(-50%,-50%);cursor:pointer;background:none;border:0;box-shadow:none}
.cache21 svg{width:100%;height:auto;display:block}
.cache21:focus-visible{outline:2px solid #ffefab;border-radius:50%}
@media(prefers-reduced-motion:no-preference){
  .glint21{animation:spark21 1.1s steps(8) infinite alternate}
  @keyframes spark21{to{opacity:.27}}
  .cache21-leave-active{transition:transform .25s ease,opacity .25s}
  .diorama .cache21-leave-to{opacity:0;transform:translate(-50%,-110%) scale(1.35)}
}

.diorama.paused :deep(*){animation-play-state:paused!important}
.diorama.portable .time-switch button{min-height:30px;padding:4px 7px}
.diorama.portable .scene-bar{top:5px;left:5px;right:5px;gap:2px}
.diorama.portable .pop-badge{padding:6px 8px;font-size:11px}
.diorama.portable .scene-bar>*{backdrop-filter:none;background:#0b232aef}
.diorama.portable .bldg-hit:hover,.diorama.portable .harvest-bubble:hover{filter:none}
.diorama.portable .firefly,.diorama.portable .river-flow,.diorama.portable .spray19,
.diorama.portable .bubble-float,.diorama.portable .select-ring,.diorama.portable .brazier,
.diorama.portable .banner,.diorama.portable .wheat-sway,.diorama.portable .soaring-birds,.diorama.portable .fountain-ripple,
.diorama.portable .badge-bob,.diorama.portable :deep(.lit15),.diorama.portable :deep(.rain),.diorama.portable :deep(.snow){animation:none!important}
@media(prefers-reduced-motion:no-preference){
  .hammer20{transform-origin:0 -9px;animation:hammer20 1.25s steps(10) infinite}
  @keyframes hammer20{0%,45%,100%{transform:rotate(-57deg)}79%{transform:rotate(61deg)}}
}

@media(prefers-reduced-motion:no-preference){.spray19{animation:spray19 .6s linear infinite}}
@keyframes spray19{to{stroke-dashoffset:-20}}
@media(prefers-reduced-motion:no-preference){
 .watch16{animation:watch16 12s linear infinite}
 @keyframes watch16{0%,100%{transform:translate(0,0)}12%{transform:translate(18px,10px)}22%{transform:translate(38px,17px)}35%,49%{transform:translate(67px,19px)}50%{transform:translate(67px,19px) scaleX(-1)}64%{transform:translate(38px,17px) scaleX(-1)}74%{transform:translate(18px,10px) scaleX(-1)}86%,99%{transform:translate(0,0) scaleX(-1)}}
}
.diorama {
  position: relative;
  width: 100%;
  background: #365233;
  overflow: hidden;
  contain: layout paint style;
}

.diorama > svg {
  display: block;
  width: 100%;
  height: auto;
}

.diorama.portable {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #223b2a;
}

.diorama.portable > svg {
  width: 100%;
  height: 100%;
  max-width: 100%;
  max-height: 100%;
}

.diorama.interactive .bldg-hit {
  cursor: pointer;
}

.diorama.interactive .bldg-hit:hover {
  opacity: 0.94;
}

.world-badge,
.harvest-bubble {
  cursor: pointer;
}

.world-badge:hover,
.harvest-bubble:hover {
  opacity: 0.94;
}

.scene-bar {
  position: absolute;
  top: 10px;
  left: 10px;
  right: 10px;
  z-index: 4;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  pointer-events: none;
}

.pop-badge,
.time-switch {
  pointer-events: auto;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(11, 35, 42, 0.94);
  border: 1px solid rgba(244, 200, 117, 0.42);
  color: #ffecc2;
  font-size: 12px;
  font-weight: 600;
}

.time-switch {
  padding: 3px;
  gap: 2px;
}

.time-switch button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 9px;
  border-radius: 999px;
  font-size: 12px;
  color: #cfe0da;
  background: transparent;
  border: 0;
}

.time-switch button[aria-pressed='true'] {
  background: linear-gradient(135deg, #f3ca7a, #dca247);
  color: #1c180f;
  font-weight: 700;
}

@media (max-width: 560px) {
  .time-switch button span {
    display: none;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .rotor {
    animation: spinRotor 14s linear infinite;
  }
  .banner {
    animation: bannerWave 1.9s ease-in-out infinite alternate;
  }
  .river-flow {
    animation: riverDash 3.6s linear infinite;
  }
  .boat {
    animation: boatBob 3.2s ease-in-out infinite alternate;
  }
  .fountain-ripple {
    animation: rippleOut 2.4s ease-out infinite;
    transform-origin: 500px 392px;
  }
  .wheat-sway {
    animation: wheatMove 2.8s ease-in-out infinite alternate;
  }
  .chimney-smoke {
    animation: smokeUp 3.2s ease-out infinite;
  }
  .crane-arm {
    animation: craneSwing 5.5s ease-in-out infinite alternate;
  }
  .ore-cart {
    animation: cartRoll 4.6s ease-in-out infinite alternate;
  }
  .brazier {
    animation: brazierGlow 0.55s ease-in-out infinite alternate;
  }
  .select-ring {
    animation: ringPulse 2.4s ease-in-out infinite;
  }
  .build-spark {
    animation: sparkPop 1.1s ease-out infinite;
  }
  .harvest-glint {
    animation: glintFloat 2.3s ease-in-out infinite;
  }
  .soaring-birds {
    animation: birdsGlide 28s linear infinite;
  }
  .firefly {
    animation: fireflyDrift 4.2s ease-in-out infinite alternate;
  }
  .micro-bubble {
    animation: bubblePop 0.25s ease-out;
  }
  .badge-bob {
    animation: badgeBob 1.7s ease-in-out infinite alternate;
  }
  .bubble-float {
    animation: harvestBob 1.9s ease-in-out infinite alternate;
  }

  @keyframes badgeBob {
    from { transform: translateY(0); }
    to { transform: translateY(-6px); }
  }
  @keyframes harvestBob {
    from { transform: translateY(0) scale(1); }
    to { transform: translateY(-7px) scale(1.06); }
  }

  @keyframes spinRotor {
    to { transform: rotate(360deg); }
  }
  @keyframes bannerWave {
    to { transform: skewY(10deg) scaleX(0.84); }
  }
  @keyframes riverDash {
    to { stroke-dashoffset: -72; }
  }
  @keyframes boatBob {
    to { transform: translate(872px, 137px) rotate(14deg); }
  }
  @keyframes rippleOut {
    0% { opacity: 0.9; transform: scale(0.45); }
    100% { opacity: 0; transform: scale(1.45); }
  }
  @keyframes wheatMove {
    to { transform: translateX(3px); }
  }
  @keyframes smokeUp {
    0% { opacity: 0.65; transform: translate(0, 0) scale(0.7); }
    100% { opacity: 0; transform: translate(10px, -28px) scale(1.7); }
  }
  @keyframes craneSwing {
    from { transform: translate(18px, -14px) rotate(-14deg); }
    to { transform: translate(18px, -14px) rotate(22deg); }
  }
  @keyframes cartRoll {
    from { transform: translate(-8px, 22px); }
    to { transform: translate(-44px, 37px); }
  }
  @keyframes brazierGlow {
    from { opacity: 0.72; transform: scale(0.9); }
    to { opacity: 1; transform: scale(1.18); }
  }
  @keyframes ringPulse {
    0%, 100% { stroke-opacity: 0.95; }
    50% { stroke-opacity: 0.42; }
  }
  @keyframes sparkPop {
    0% { opacity: 1; transform: translate(0, 0) scale(0.6); }
    100% { opacity: 0; transform: translate(12px, -22px) scale(1.3); }
  }
  @keyframes glintFloat {
    0%, 100% { opacity: 0; transform: translateY(6px) scale(0.5); }
    45% { opacity: 1; transform: translateY(-14px) scale(1.15); }
  }
  @keyframes birdsGlide {
    0% { transform: translate(-180px, 20px); }
    100% { transform: translate(860px, -45px); }
  }
  @keyframes fireflyDrift {
    0% { opacity: 0.2; transform: translate(-8px, 6px); }
    50% { opacity: 1; }
    100% { opacity: 0.25; transform: translate(12px, -12px); }
  }
  @keyframes bubblePop {
    from { opacity: 0; transform: translate(0, -24px) scale(0.7); }
    to { opacity: 1; transform: translate(0, -30px) scale(1); }
  }
}
</style>