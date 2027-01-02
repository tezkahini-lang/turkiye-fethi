<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import MarchRiders from './MarchRiders.vue'
import EnvoyRider from './EnvoyRider.vue'
import Ship45 from './Ship45.vue'
import { Plus, Minus, LocateFixed, Flag, HelpCircle } from 'lucide-vue-next'
import { district, groups, position, factions, home } from './game/realm20'
import { ships46, coast46 } from './game/ports46'
import { computeSeaRoute, halicOverlandRoute, polylineToSvgPath, samplePolyline, seaPortAnchor } from './game/seaRoutes'
import { computeRealmTitles } from './game/titles78'
import { TURKEY_LAKES, TURKEY_RIVERS } from './game/hydrology79'
import { L } from './game/i18n'
import boundaries from '../../public/atlas/il-sade.json'
import { feature } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'

interface MarchDraw {
  from: number
  target: number
  progress: number
  sea?: boolean
  shipKind?: number
  troopCount?: number
  unitLabel?: string
  ambushed?: boolean
  fleetCount?: number
  fleetHp?: number
  halic?: boolean
}

const props = defineProps<{
  paused?: boolean
  troopCount?: number
  unitLabel?: string
  ambushed?: boolean
  fleetCount?: number
  fleetHp?: number
  shipKind?: number
  harbors?: number[]
  sea?: boolean
  halicActive?: boolean
  march2?: MarchDraw | null
  owned: number[]
  front: number[]
  envoys?: number[]
  envoyTripId?: number
  envoyTripFrom?: number
  envoyTripProgress?: number
  envoyTripPhase?: 'out' | 'talk' | 'back'
  lands: number[][]
  uprisingIds?: number[]
  focus: number
  target: number
  selectedId?: number
  capital?: number
  from?: number
  progress?: number
  raid?: number
}>()
const emit = defineEmits<{ choose: [number]; pick: [number] }>()
const topo = boundaries as unknown as Topology
const paths = feature(topo, Object.values(topo.objects)[0] as GeometryCollection).features.map((f) => {
  const g = f.geometry
  const rings = g.type === 'Polygon' ? g.coordinates : g.type === 'MultiPolygon' ? g.coordinates.flat() : []
  return {
    id: Number((f.properties as { il_kodu: string }).il_kodu),
    d: rings
      .map((r) => 'M' + r.map(([x, y]) => [(34 * (x - 25.1)).toFixed(1), (44 * (42.6 - y)).toFixed(1)]).join('L') + 'Z')
      .join(''),
  }
})

const ownedSet = computed(() => new Set(props.owned))
const frontSet = computed(() => new Set(props.front))
const envoySet = computed(() => new Set(props.envoys || []))
const provinceMeta = computed(() =>
  groups.map((g) => {
    const pts = g.ids.map(position)
    const have = g.ids.filter((id) => ownedSet.value.has(id)).length
    const total = g.ids.length
    return {
      id: g.id,
      name: g.name,
      have,
      total,
      full: total > 0 && have === total,
      partial: have > 0 && have < total,
      x: pts.reduce((a, b) => a + b.x, 0) / Math.max(1, pts.length),
      y: pts.reduce((a, b) => a + b.y, 0) / Math.max(1, pts.length),
    }
  })
)

const fullProvs = computed(() => new Set(provinceMeta.value.filter((p) => p.full).map((p) => p.id)))
const partialProvs = computed(() => new Set(provinceMeta.value.filter((p) => p.partial).map((p) => p.id)))
const fullProvCount = computed(() => fullProvs.value.size)

const legendOpen = ref(false)
const paletteKey='akin.map-palette.v1'
const defaults=['#3ee4ba',...factions.map(f=>f.color)]
const swatches=[...defaults,'#f072af','#f6edcf','#92da46','#7688ff','#cb865e']
function readPalette():string[]{
 try{
  const saved=JSON.parse(localStorage.getItem(paletteKey)||'null')
  if(Array.isArray(saved)&&saved.length===defaults.length&&new Set(saved).size===saved.length&&saved.every(c=>swatches.includes(c)))return saved
 }catch{}
 return [...defaults]
}
const colors=ref(readPalette()),editing=ref(0)
function changePalette(c?:string){
 const next=c?[...colors.value]:[...defaults]
 if(c){
  const other=next.indexOf(c)
  if(other>=0)next[other]=next[editing.value]
  next[editing.value]=c
 }
 colors.value=next
 try{localStorage.setItem(paletteKey,JSON.stringify(next))}catch{}
}
function tint(hex:string,amount:number){
 return 'rgb('+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*amount)).join(',')+')'
}
const paint=computed(()=>colors.value.map((c,i)=>c===defaults[i]?(i?RIVAL_SOIL[i-1]:'#1a7d64'):tint(c,.55)))
const partialColor=computed(()=>colors.value[0]===defaults[0]?'#2c5c66':tint(colors.value[0],.34))
const z = ref(1)
const cx = ref(340)
const cy = ref(162.5)
const box = computed(() => [cx.value - 340 / z.value, cy.value - 162.5 / z.value, 680 / z.value, 325 / z.value].join(' '))
const uprisingSet = computed(() => new Set(props.uprisingIds || []))
const uprisingProvs = computed(() => new Set((props.uprisingIds || []).map((id) => district(id)?.province_id).filter(Boolean)))
const rivalOwnerById = computed(() => {
  const m = new Map<number, number>()
  props.lands.forEach((ids, botIdx) => {
    for (const id of ids) m.set(id, botIdx)
  })
  return m
})

// Distinct shapes & colors:
// kind: 'owned' (square) | 'front' (triangle) | 'uprising' (crimson star-diamond) | 'bot' (0=diamond, 1=hexagon, 2=circle, 3=star)
const points = computed(() => {
  const seen = new Set<number>()
  const out: { id: number; color: string; kind: 'owned' | 'front' | 'uprising' | 'bot'; bot: number; x: number; y: number }[] = []
  const push = (id: number, color: string, kind: 'owned' | 'front' | 'uprising' | 'bot', bot = -1) => {
    if (seen.has(id) || !district(id)) return
    seen.add(id)
    out.push({ id, color, kind, bot, ...position(id) })
  }
  for (const id of props.uprisingIds || []) push(id, '#ff2e55', 'uprising')
  for (const id of props.owned) push(id, colors.value[0], 'owned')
  for (const id of props.front) {
    const bot = rivalOwnerById.value.get(id)
    if (bot !== undefined) push(id, colors.value[bot+1], 'bot', bot)
    else push(id, '#ffe68b', 'front')
  }
  props.lands.forEach((ids, bot) => {
    for (const id of ids) push(id, colors.value[bot+1], 'bot', bot)
  })
  return out
})

const border = computed(() => new Set(props.front.map((id) => district(id).province_id)))
const svgRef = ref<SVGSVGElement | null>(null)
// Gently scale castle markers up as player zooms closer (1.0x at z=1 -> ~1.62x at high zoom)
const markerScale = computed(() => (1 + Math.min(0.62, Math.max(0, Math.log2(z.value) * 0.2))) / z.value)
const pointer = new Map<number, { startX: number; startY: number; x: number; y: number }>()
const PAN_DEADZONE = 8
const TAP_MAX_DIST = 14
let gesturePanning = false
let multiTouch = false
function zoom(v: number, x = cx.value, y = cy.value) {
  z.value = Math.min(18, Math.max(1, v))
  const w = 340 / z.value
  const h = 162.5 / z.value
  cx.value = Math.min(680 - w, Math.max(w, x))
  cy.value = Math.min(325 - h, Math.max(h, y))
}
function locate(id: number) {
  const p = position(id)
  zoom(6, p.x, p.y)
}
function focusRegion(id: number) {
  emit('choose', id)
  const list = groups.find((g) => g.id === id)!.ids.map(position)
  zoom(Math.max(4.6, z.value), list.reduce((a, b) => a + b.x, 0) / list.length, list.reduce((a, b) => a + b.y, 0) / list.length)
}
function down(e: PointerEvent) {
  if (!pointer.size) {
    gesturePanning = false
    multiTouch = false
  }
  pointer.set(e.pointerId, { startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY })
  if (pointer.size > 1) {
    multiTouch = true
    gesturePanning = true
  }
  try { (e.currentTarget as Element).setPointerCapture(e.pointerId) } catch {}
}
function move(e: PointerEvent) {
  const a = pointer.get(e.pointerId)
  if (!a) return
  const x = e.clientX
  const y = e.clientY
  const dx = x - a.x
  const dy = y - a.y
  const rect = (e.currentTarget as Element).getBoundingClientRect()
  const scale = 680 / Math.max(1, rect.width) / z.value
  const b = [...pointer.values()].find((p) => p !== a)
  if (b) {
    multiTouch = true
    gesturePanning = true
    const ratio = Math.hypot(x - b.x, y - b.y) / Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
    const k = Math.max(1, Math.min(18, z.value * ratio))
    const diff = scale * (1 - z.value / k)
    zoom(k, cx.value + ((x + b.x) / 2 - rect.left - rect.width / 2) * diff - (dx * scale) / 2, cy.value + ((y + b.y) / 2 - rect.top - rect.height / 2) * diff - (dy * scale) / 2)
    a.x = x
    a.y = y
    return
  }
  if (!gesturePanning && Math.hypot(x - a.startX, y - a.startY) <= PAN_DEADZONE) return
  gesturePanning = true
  zoom(z.value, cx.value - dx * scale, cy.value - dy * scale)
  a.x = x
  a.y = y
}
function up(e: PointerEvent) {
  const a = pointer.get(e.pointerId)
  pointer.delete(e.pointerId)
  if (!a || multiTouch || gesturePanning || pointer.size > 0) return
  if (Math.hypot(e.clientX - a.startX, e.clientY - a.startY) > TAP_MAX_DIST) return
  handleTap(e.clientX, e.clientY)
}
function handleTap(clientX: number, clientY: number) {
  const svg = svgRef.value
  if (!svg) return
  const ctm = svg.getScreenCTM()
  if (!ctm) return
  const tapRadiusPx = Math.min(34, 22 + Math.log2(z.value) * 3.2)
  let bestId = 0
  let bestDist = Infinity
  for (const p of points.value) {
    const sx = p.x * ctm.a + p.y * ctm.c + ctm.e
    const sy = p.x * ctm.b + p.y * ctm.d + ctm.f
    const d = Math.hypot(clientX - sx, clientY - sy)
    if (d < bestDist) {
      bestDist = d
      bestId = p.id
    }
  }
  if (bestId && bestDist <= tapRadiusPx) {
    emit('pick', bestId)
    return
  }
  const els = document.elementsFromPoint(clientX, clientY)
  const provEl = els.find((el) => el.hasAttribute('data-prov-id'))
  if (provEl) {
    const pid = Number(provEl.getAttribute('data-prov-id'))
    if (pid) focusRegion(pid)
  }
}

const envoyGeom = computed(() => {
  if (!props.envoyTripId || !props.envoyTripFrom || !district(props.envoyTripId) || !district(props.envoyTripFrom)) return null
  const a = position(props.envoyTripFrom)
  const b = position(props.envoyTripId)
  const t = Math.max(0, Math.min(1, props.envoyTripProgress || 0))
  const phase = props.envoyTripPhase || 'out'
  return {
    ax: a.x,
    ay: a.y,
    bx: b.x,
    by: b.y,
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    dx: phase === 'back' ? a.x - b.x : b.x - a.x,
    dy: phase === 'back' ? a.y - b.y : b.y - a.y,
    phase,
  }
})

const cap = computed(() => props.capital || props.owned[0] || home)
const start = computed(() => position(props.from || cap.value))
const end = computed(() => position(props.target || cap.value))

// Every AI beylik's live earned titles (Rank, Regional Conqueror, Istanbul Fatih) for the Map Legend
const botTitleTags = computed(() =>
  factions.map((_, idx) => computeRealmTitles(props.lands[idx] || []))
)

// Docked fleet water anchors strictly off built Coastal Port Provinces (NEVER on land!)
const harborWaterSpots = computed(() =>
  (props.harbors || [])
    .filter((id) => coast46.has(id) && district(id))
    .map((id) => ({
      id,
      shore: position(id),
      water: seaPortAnchor(id),
    }))
)

const seaPoints = computed(() =>
  props.from && props.target && props.sea && coast46.has(props.from) && coast46.has(props.target)
    ? computeSeaRoute(props.from, props.target)
    : props.from && props.target && props.sea
      ? computeSeaRoute(props.from, props.target)
      : []
)
const seaPathD = computed(() => polylineToSvgPath(seaPoints.value))
const seaPos = computed(() => samplePolyline(seaPoints.value, props.progress || 0))
const shipFleetLabel = computed(() => {
  const base = L(((ships46[props.shipKind || 0]?.name) || 'Savaş') + ' Filosu', ((ships46[props.shipKind || 0]?.name) || 'War') + ' Fleet')
  return props.fleetCount !== undefined ? `${base} (${props.fleetCount})` : base
})
function fleetFormation(count?: number, ambushed?: boolean) {
  const raw = Math.max(1, count ?? (ambushed ? 2 : 3))
  const shown = Math.min(raw, ambushed ? 2 : 3)
  if (shown === 1) return [{ x: 0, y: 0, scale: 0.28, id: 0 }]
  if (shown === 2) return [{ x: -16, y: 6, scale: 0.2, id: 1 }, { x: 12, y: -3, scale: 0.24, id: 0 }]
  return [
    { x: -18, y: -9, scale: 0.18, id: 2 },
    { x: -16, y: 9, scale: 0.19, id: 1 },
    { x: 13, y: 0, scale: 0.23, id: 0 },
  ]
}
const primaryShips = computed(() => fleetFormation(props.fleetCount, props.ambushed))
const m2Ships = computed(() => fleetFormation(props.march2?.fleetCount, props.march2?.ambushed))
const m2FleetLabel = computed(() => {
  const base = L('2. Filo', '2nd Fleet')
  return props.march2?.fleetCount !== undefined ? `${base} (${props.march2.fleetCount})` : base
})

const halicPathD = computed(() => polylineToSvgPath(halicOverlandRoute()))

const m2Start = computed(() => (props.march2 ? position(props.march2.from) : { x: 0, y: 0 }))
const m2End = computed(() => (props.march2 ? position(props.march2.target) : { x: 0, y: 0 }))
const m2SeaPts = computed(() => (props.march2 && props.march2.sea ? computeSeaRoute(props.march2.from, props.march2.target) : []))
const m2SeaPath = computed(() => polylineToSvgPath(m2SeaPts.value))
const m2SeaPos = computed(() => samplePolyline(m2SeaPts.value, props.march2?.progress || 0))

const RIVAL_SOIL = ['#75443d', '#3b5870', '#5e436e', '#7f5e36']
const provinceDominantBot = computed(() => {
  const out = new Map<number, number>()
  for (const g of groups) {
    const counts = [0, 0, 0, 0]
    for (const id of g.ids) {
      const b = rivalOwnerById.value.get(id)
      if (b !== undefined && b >= 0 && b < 4) counts[b]++
    }
    let best = -1
    let maxC = 0
    for (let i = 0; i < 4; i++) {
      if (counts[i] > maxC) {
        maxC = counts[i]
        best = i
      }
    }
    if (best >= 0) out.set(g.id, best)
  }
  return out
})

function provFill(id: number): string {
  if (uprisingProvs.value.has(id)) return '#862238'
  if (fullProvs.value.has(id)) return paint.value[0]      // Player's fully conquered province -> Vivid Turquoise-Emerald
  if (partialProvs.value.has(id)) return partialColor.value   // Partially conquered -> Distinct Slate-Teal
  const domBot = provinceDominantBot.value.get(id)
  if (domBot !== undefined) return paint.value[domBot+1] // Rival-held provinces -> Distinct muted earth tones!
  if (props.focus === id) return '#787344'
  if (border.value.has(id)) return '#6e5434'         // Frontier neutral province -> Ochre
  return '#2d4b55'                                   // Unclaimed neutral -> Deep Sea Slate
}
function isMarkerVisible(p: { id: number; kind: string }): boolean {
  if (p.kind === 'uprising' || p.id === cap.value || p.id === props.raid || p.id === props.target || p.id === props.selectedId || p.id === props.envoyTripId || envoySet.value.has(p.id)) return true
  // Up to 2x zoom: clean province-color map only; 2x-3x: show district symbols; >3x: symbols + names
  return z.value > 2
}

watch(
  () => [props.from, props.target],
  ([from, target]) => {
    if (!from || !target) return
    const a = position(from)
    const b = position(target)
    const fit = Math.min(6, 680 / (Math.abs(a.x - b.x) * 1.45 + 95), 325 / (Math.abs(a.y - b.y) * 1.5 + 74))
    zoom(Math.max(1, fit), (a.x + b.x) / 2, (a.y + b.y) / 2)
  },
  { immediate: true }
)
if (props.focus && props.target && !props.from) locate(props.target)
</script>
<template>
<div class="world">
  <!-- LIVE MAP CONQUEST COUNTER & INTERACTIVE SHAPE LEGEND -->
  <div class="map-overlay-top">
    <span class="map-stat-pill">{{ L('İl', 'Prov') }}: <b>{{ fullProvCount }}/81</b> · {{ L('Kale', 'Castles') }}: <b>{{ owned.length }}/973</b></span>
    <button type="button" class="map-legend-btn" :class="{ on: legendOpen }" @click="legendOpen = !legendOpen">
      <HelpCircle :size="13" /> {{ L('Renkler ve İşaretler', 'Colors & Legend') }}
    </button>
  </div>
  <div v-if="legendOpen" class="map-legend-box" @pointerdown.stop @wheel.stop>
    <div class="map-palette">
      <select v-model.number="editing" :aria-label="L('Harita rengi','Map color')" :style="{borderColor:colors[editing]}">
       <option :value="0">{{L('Hanlığım','My realm')}}</option>
       <option v-for="(f,i) in factions" :key="f.name" :value="i+1">{{f.name}}</option>
      </select>
      <button @click="changePalette()">{{L('Sıfırla','Reset')}}</button>
      <button @click="legendOpen=false" :aria-label="L('Kapat','Close')">✕</button>
      <div><button v-for="(c,i) in swatches" :key="c" :style="{background:c}" :aria-label="L('Renk ','Color ')+(i+1)" :aria-pressed="colors[editing]===c" @click="changePalette(c)">{{colors[editing]===c?'✓':''}}</button></div>
      <small>{{L('Kullanılan rengi seçersen iki taraf renk değiştirir.','Choosing a used color swaps the two sides.')}}</small>
    </div>
    <div class="leg-sec">
      <b>{{ L('İl Renkleri', 'Province Colors') }}</b>
      <span><i class="sw full" :style="{background:paint[0],borderColor:colors[0]}" /> {{ L('Senin İlin', 'Your Province') }}</span>
      <span><i class="sw partial" :style="{background:partialColor}" /> {{ L('Kısmen Fethedilen (X/Y)', 'Partially Held (X/Y)') }}</span>
      <span><i class="sw rival0" :style="{background:'linear-gradient(90deg,'+paint.slice(1).map((c,i)=>c+' '+i*25+'% '+(i+1)*25+'%').join(',')+')'}" /> {{ L('Rakip beylikler', 'Rival territories') }}</span>
      <span><i class="sw lake" /> {{ L('Doğal Göller', 'Natural Lakes') }}</span>
      <span><i class="sw river" /> {{ L('Büyük Nehirler', 'Major Rivers') }}</span>
    </div>
    <div class="leg-sec">
      <b>{{ L('Kale & Elçi İşaretleri (2×+)', 'Markers (2×+ Zoom)') }}</b>
      <span><em class="sh sq" :style="{background:colors[0]}" /> {{ L('Senin Kalen (Kare)', 'Your Castle (Square)') }}</span>
      <span><em class="sh eflag" /> {{ L('Elçi Gönderildi · Kuşatmaya Hazır (Kırmızı Bayrak)', 'Envoy Sent · Ready for Siege (Red Flag)') }}</span>
      <span><em class="sh tri-h" /> {{ L('Elçi Gönderilecek Kale (Boş Üçgen)', 'Needs Envoy (Hollow Triangle)') }}</span>
      <span><em class="sh dia" :style="{ color: colors[1] }">◆</em> {{ factions[0].name }} <small class="leg-t">{{ botTitleTags[0]?.shortTag }}</small></span>
      <span><em class="sh hex" :style="{ color: colors[2] }">⬡</em> {{ factions[1].name }} <small class="leg-t">{{ botTitleTags[1]?.shortTag }}</small></span>
      <span><em class="sh cir" :style="{ color: colors[3] }">●</em> {{ factions[2].name }} <small class="leg-t">{{ botTitleTags[2]?.shortTag }}</small></span>
      <span><em class="sh str" :style="{ color: colors[4] }">★</em> {{ factions[3].name }} <small class="leg-t">{{ botTitleTags[3]?.shortTag }}</small></span>
      <span v-if="uprisingIds?.length"><em class="sh up">❖</em> {{ L('İsyan Kalesi', 'Uprising Castle') }}</span>
    </div>
  </div>

  <svg ref="svgRef" :viewBox="box" preserveAspectRatio="xMidYMid meet" @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="pointer.delete($event.pointerId)" @wheel.prevent="zoom(z * ($event.deltaY > 0 ? 0.7 : 1.4))">
    <defs>
      <pattern id="partialHatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="6" :stroke="colors[0]" stroke-width="1.2" opacity=".22" />
      </pattern>
    </defs>

    <!-- Province polygons with true Full vs Partial vs Frontier coloring -->
    <g v-for="p in paths" :key="p.id">
      <path
        :data-prov-id="p.id"
        :d="p.d"
        :fill="provFill(p.id)"
        :stroke="focus===p.id ? '#ffdc73' : fullProvs.has(p.id) ? colors[0] : partialProvs.has(p.id) ? '#d6be7a' : '#102b32'"
        :stroke-width="(fullProvs.has(p.id) || partialProvs.has(p.id) ? 1.15 : 0.7) / z"
      />
      <path v-if="partialProvs.has(p.id) && !uprisingProvs.has(p.id)" :d="p.d" fill="url(#partialHatch)" pointer-events="none" />
    </g>

    <!-- MAJOR NATURAL RIVERS & LAKES OF ANATOLIA (NO MODERN DAMS!) -->
    <g class="hydro-layer" pointer-events="none" data-no-i18n>
      <!-- Rivers: dark bank glow + flowing azure ribbon -->
      <g v-for="rv in TURKEY_RIVERS" :key="'rv_' + rv.id">
        <path
          :d="rv.d"
          fill="none"
          stroke="#072e45"
          :stroke-width="(rv.width + 1.15) / Math.pow(z, 0.72)"
          stroke-linecap="round"
          stroke-linejoin="round"
          opacity=".6"
        />
        <path
          :d="rv.d"
          fill="none"
          stroke="#46ccfa"
          :stroke-width="rv.width / Math.pow(z, 0.72)"
          stroke-linecap="round"
          stroke-linejoin="round"
          opacity=".9"
        />
      </g>
      <!-- Lakes: sapphire water fill (or salt-turquoise for Tuz Gölü) + crisp bright shoreline -->
      <g v-for="lk in TURKEY_LAKES" :key="'lk_' + lk.id">
        <path
          :d="lk.d"
          :fill="lk.salt ? '#6ac6d8' : '#116e99'"
          :stroke="lk.salt ? '#cbf7ff' : '#7ae8ff'"
          :stroke-width="0.72 / Math.pow(z, 0.75)"
          stroke-linejoin="round"
        />
      </g>
      <!-- Subtle hydro labels on zoom -->
      <text
        v-for="lk in TURKEY_LAKES"
        :key="'lkt_' + lk.id"
        v-show="z >= lk.minZoom"
        :x="lk.lx"
        :y="lk.ly"
        :font-size="Math.max(4.4, 6.4 / z)"
        font-style="italic"
        font-weight="700"
        fill="#ccf6ff"
        stroke="#062233"
        :stroke-width="1.6 / z"
        paint-order="stroke"
        text-anchor="middle"
      >{{ lk.name }}</text>
      <text
        v-for="rv in TURKEY_RIVERS"
        :key="'rvt_' + rv.id"
        v-show="z >= rv.minZoom"
        :x="rv.lx"
        :y="rv.ly"
        :font-size="Math.max(4.2, 6.0 / z)"
        font-style="italic"
        font-weight="700"
        fill="#8ce7ff"
        stroke="#062233"
        :stroke-width="1.5 / z"
        paint-order="stroke"
        text-anchor="middle"
      >{{ rv.name }}</text>
    </g>

    <!-- Province labels WITH live conquest ratio (e.g. Trabzon 4/18) -->
    <g v-if="z <= 4.2" pointer-events="none" data-no-i18n>
      <g
        v-for="pc in provinceMeta"
        :key="'pr_' + pc.id"
        v-show="pc.full || pc.partial || border.has(pc.id) || pc.id === 34 || z >= 1.7"
        :transform="'translate(' + pc.x + ' ' + pc.y + ')'"
      >
        <text
          :font-size="Math.max(5.2, 8.2 / z)"
          font-weight="700"
          :fill="pc.id === 34 ? '#ffe08a' : pc.full ? '#92f7d4' : pc.partial ? '#fff0bd' : '#ead4a8'"
          stroke="#081c24"
          :stroke-width="2.1 / z"
          paint-order="stroke"
          text-anchor="middle"
        >{{ pc.full ? '★ ' : '' }}{{ pc.name }}</text>
        <text
          v-if="pc.partial || (pc.full && z >= 2.1)"
          :y="Math.max(6.2, 8.8 / z)"
          :font-size="Math.max(4.6, 6.8 / z)"
          font-weight="800"
          :fill="pc.full ? '#7cf7ce' : '#ffd978'"
          stroke="#071922"
          :stroke-width="1.9 / z"
          paint-order="stroke"
          text-anchor="middle"
        >{{ pc.have }}/{{ pc.total }}</text>
      </g>
    </g>

    <!-- Special Haliç overland sled route (ONLY overland ship mission — Istanbul Fatih Stage 3!) -->
    <g v-if="halicActive" pointer-events="none">
      <path :d="halicPathD" fill="none" stroke="#3a1c08" :stroke-width="4.4 / z" opacity=".75" />
      <path :d="halicPathD" fill="none" stroke="#ffd875" :stroke-width="2.6 / z" :stroke-dasharray="3.5 / z + ' ' + 2 / z" />
      <g :transform="'translate(132.4 67.0) scale(' + 1 / z + ')'">
        <Ship45 :kind="shipKind || 0" transform="scale(.18)" />
        <text v-if="z >= 3.2" y="16" text-anchor="middle" fill="#ffe694" stroke="#180d05" stroke-width="2.5" paint-order="stroke" font-size="9.5" font-weight="bold">Haliç Kızakları</text>
      </g>
    </g>

    <!-- DOCKED SHIPS & HARBOR ANCHORS — STRICTLY IN OPEN WATER OFF BUILT PORT PROVINCES! -->
    <g v-for="hw in harborWaterSpots" :key="'hw_' + hw.id" pointer-events="none">
      <line :x1="hw.shore.x" :y1="hw.shore.y" :x2="hw.water.x" :y2="hw.water.y" stroke="#7ce5e0" :stroke-width="1.3 / z" :stroke-dasharray="2 / z + ' ' + 2 / z" opacity=".65" />
      <g :transform="'translate(' + hw.water.x + ' ' + hw.water.y + ') scale(' + 1 / z + ')'">
        <circle r="7.5" fill="#072b3e" stroke="#7ce5e0" stroke-width="1.4" opacity=".9" />
        <Ship45 v-if="!sea" :kind="shipKind || 0" transform="translate(0 1) scale(.14)" />
        <path v-else d="M0-5V4M-5 0Q-5 5 0 6Q5 5 5 0M-2.5-2H2.5" fill="none" stroke="#b4fff0" stroke-width="1.5" />
      </g>
    </g>

    <!-- DISTINCT GEOMETRIC MARKERS FOR EACH FACTION & STATUS (<=2x clean map, 2x-3x symbols, >3x symbols+names!) -->
    <g v-for="p in points" :key="p.id" v-show="isMarkerVisible(p)" class="castle-pt" :transform="'translate(' + p.x + ' ' + p.y + ') scale(' + markerScale + ')'">
      <!-- Generous invisible tap/hover pad -->
      <circle r="14" fill="transparent" />
      <circle v-if="p.id === selectedId" r="11.5" fill="rgba(255,224,140,.18)" stroke="#ffe38a" stroke-width="2" />
      <circle v-if="p.kind === 'uprising'" r="11" fill="none" stroke="#ff385c" stroke-width="2.6" stroke-dasharray="4 3" />

      <!-- 1. OWNED CASTLE -> GREEN SQUARE (Capital gets gilded bigger square) -->
      <rect
        v-if="p.kind === 'owned'"
        :x="p.id === cap ? -6.5 : -4.4"
        :y="p.id === cap ? -6.5 : -4.4"
        :width="p.id === cap ? 13 : 8.8"
        :height="p.id === cap ? 13 : 8.8"
        rx="1.6"
        :fill="p.color"
        :stroke="p.id === cap ? '#ffe388' : '#0b252c'"
        :stroke-width="p.id === cap ? 2.2 : 1.2"
      />

      <!-- 2. INDEPENDENT FRONTIER CASTLE:
           - Envoy SENT -> PLANTED RED/BLACK REVOLT FLAG (Ready for Siege!)
           - Envoy NOT SENT -> HOLLOW OUTLINED TRIANGLE (Needs Envoy!) -->
      <g v-else-if="p.kind === 'front'">
        <circle v-if="envoyTripId === p.id" r="10" fill="none" stroke="#68f5c8" stroke-width="2" stroke-dasharray="3 2.5" />
        <g v-if="envoySet.has(p.id)" transform="translate(0 3)">
          <line x1="0" y1="3" x2="0" y2="-11" stroke="#1b1414" stroke-width="2.1" stroke-linecap="round" />
          <path d="M0,-11 L10.5,-8 L0,-3.5 Z" fill="#d92638" stroke="#140c0c" stroke-width="1" />
        </g>
        <polygon
          v-else
          points="0,-6.8 6.2,4.6 -6.2,4.6"
          fill="#091e27"
          stroke="#ffd87a"
          stroke-width="1.9"
        />
      </g>

      <!-- 3. UPRISING / SPLINTER STRUCTURE -> CRIMSON 4-POINT STAR -->
      <polygon
        v-else-if="p.kind === 'uprising'"
        points="0,-9 3,-3 9,0 3,3 0,9 -3,3 -9,0 -3,-3"
        :fill="p.color"
        stroke="#ffe084"
        stroke-width="1.6"
      />

      <!-- 4. BOT 0 (KIZIL BÖRÜ) -> RED DIAMOND -->
      <polygon
        v-else-if="p.bot === 0"
        points="0,-5.8 5.4,0 0,5.8 -5.4,0"
        :fill="p.color"
        stroke="#250f10"
        stroke-width="1.2"
      />

      <!-- 5. BOT 1 (GÖKDOĞAN) -> BLUE HEXAGON -->
      <polygon
        v-else-if="p.bot === 1"
        points="0,-5.6 5,-2.8 5,2.8 0,5.6 -5,2.8 -5,-2.8"
        :fill="p.color"
        stroke="#0e2236"
        stroke-width="1.2"
      />

      <!-- 6. BOT 2 (MOR HİLAL) -> PURPLE CIRCLE -->
      <circle
        v-else-if="p.bot === 2"
        r="5"
        :fill="p.color"
        stroke="#221033"
        stroke-width="1.2"
      />

      <!-- 7. BOT 3 (KEHRİBAR) -> AMBER 5-POINT STAR -->
      <polygon
        v-else
        points="0,-6.4 1.8,-1.9 6.4,-1.9 2.6,1 4,5.6 0,2.8 -4,5.6 -2.6,1 -6.4,-1.9 -1.8,-1.9"
        :fill="p.color"
        stroke="#2b1b08"
        stroke-width="1.1"
      />

      <!-- Rival Frontier Envoy Indicator: Hollow triangle if envoy needed, planted red/black flag if envoy sent -->
      <g v-if="p.kind === 'bot' && frontSet.has(p.id)" pointer-events="none">
        <circle v-if="envoyTripId === p.id" r="10.5" fill="none" stroke="#68f5c8" stroke-width="2" stroke-dasharray="3 2.5" />
        <g v-else-if="envoySet.has(p.id)" transform="translate(5 -4)">
          <line x1="0" y1="3" x2="0" y2="-9" stroke="#181010" stroke-width="1.8" stroke-linecap="round" />
          <path d="M0,-9 L8.5,-6.2 L0,-2.8 Z" fill="#e02436" stroke="#140b0b" stroke-width="0.9" />
        </g>
        <polygon
          v-else
          transform="translate(7.5 -7.5)"
          points="0,-4.2 3.8,2.8 -3.8,2.8"
          fill="#091e27"
          stroke="#ffd87a"
          stroke-width="1.4"
        />
      </g>
    </g>

    <!-- SEPARATE NON-INTERACTIVE LABELS & FLAGS LAYER (NEVER HIJACKS NEIGHBORING CASTLE TAPS!) -->
    <g pointer-events="none">
      <g v-for="p in points" :key="'lbl_' + p.id" :transform="'translate(' + p.x + ' ' + p.y + ') scale(' + 1 / z + ')'">
        <path v-if="p.kind === 'uprising' || p.id === raid || p.id === target || p.id === selectedId || p.id === cap" d="M0 0V-26L21-19 0-12" :fill="p.kind === 'uprising' || p.id === raid ? '#ff2d4f' : '#ffe095'" stroke="#311a13" stroke-width="2" />
        <text
          v-if="p.kind === 'uprising' || p.id === target || p.id === selectedId || p.id === raid || p.id === cap || z > 3"
          data-no-i18n
          :y="Math.round(14 + Math.min(7, Math.max(0, Math.log2(z) * 2.2)))"
          :font-size="p.kind === 'uprising' ? 12 : z > 6 ? 12.5 : 11"
          font-weight="bold"
          :fill="p.kind === 'uprising' ? '#ffccd6' : p.id === selectedId ? '#ffffff' : '#ffefbc'"
          stroke="#122731"
          stroke-width="3"
          paint-order="stroke"
          text-anchor="middle"
        >{{ p.kind === 'uprising' ? '🔥 ' : '' }}{{ district(p.id).name }}</text>
        <text
          v-if="frontSet.has(p.id) && !envoySet.has(p.id) && p.kind !== 'uprising' && (p.id === target || p.id === selectedId || envoyTripId === p.id || z > 10.5)"
          :y="Math.round(24 + Math.min(7, Math.max(0, Math.log2(z) * 2.2)))"
          font-size="8.6"
          font-weight="800"
          :fill="envoyTripId === p.id ? '#7cf7d0' : '#ffd884'"
          stroke="#0a1e28"
          stroke-width="2.4"
          paint-order="stroke"
          text-anchor="middle"
        >{{ envoyTripId === p.id ? (envoyTripPhase === 'talk' ? L('Görüşmede…', 'In Talks…') : envoyTripPhase === 'back' ? L('Elçi Dönüyor', 'Returning') : L('Elçi Yolda', 'Envoy En Route')) : L('Elçi Gönderilecek', 'Send Envoy') }}</text>
      </g>
    </g>

    <!-- ANIMATED ROUND-TRIP ENVOY HORSEMAN ON MAP -->
    <g v-if="envoyGeom" pointer-events="none">
      <line
        :x1="envoyGeom.ax"
        :y1="envoyGeom.ay"
        :x2="envoyGeom.bx"
        :y2="envoyGeom.by"
        stroke="#081e2b"
        :stroke-width="3.4 / z"
        opacity=".55"
      />
      <line
        :x1="envoyGeom.ax"
        :y1="envoyGeom.ay"
        :x2="envoyGeom.bx"
        :y2="envoyGeom.by"
        :stroke="envoyGeom.phase === 'back' ? '#ffd978' : '#7ef7cf'"
        :stroke-width="2 / z"
        :stroke-dasharray="4 / z + ' ' + 3 / z"
      />
      <g
        class="envoy-courier"
        :style="{ transform: 'translate(' + envoyGeom.x + 'px,' + envoyGeom.y + 'px)' }"
      >
        <g :transform="'scale(' + 1 / z + ')'">
          <EnvoyRider :dx="envoyGeom.dx" :dy="envoyGeom.dy" :phase="envoyGeom.phase" :paused="paused" />
        </g>
      </g>
    </g>

    <!-- PRIMARY MARCH / MARITIME FLEET -->
    <g v-if="from && target" pointer-events="none">
      <g v-if="sea">
        <path :d="seaPathD" fill="none" stroke="#082433" :stroke-width="5 / z" opacity=".6" />
        <path :d="seaPathD" fill="none" stroke="#7ce5e0" :stroke-width="3 / z" :stroke-dasharray="6 / z + ' ' + 4 / z" />
        <g class="sea-marker45" :style="{ transform: 'translate(' + seaPos.x + 'px,' + seaPos.y + 'px)' }">
          <g :transform="'scale(' + 1 / z + ')'">
            <ellipse cy="6" rx="34" ry="12" fill="#0b314b" opacity=".78" />
            <g v-for="sh in primaryShips" :key="sh.id" :transform="'translate(' + sh.x + ' ' + sh.y + ') scale(' + sh.scale + ')'">
              <Ship45 :kind="shipKind" :hp="fleetHp" />
            </g>
            <text y="32" text-anchor="middle" fill="#c1fff3" stroke="#0f2838" paint-order="stroke" stroke-width="3" font-size="11" font-weight="bold">{{ shipFleetLabel }}</text>
          </g>
        </g>
      </g>
      <template v-else>
        <line :x1="start.x" :y1="start.y" :x2="end.x" :y2="end.y" stroke="#081e2b" :stroke-width="5 / z" opacity=".55" />
        <line :x1="start.x" :y1="start.y" :x2="end.x" :y2="end.y" stroke="#ffd377" :stroke-width="3 / z" :stroke-dasharray="5 / z" />
        <g class="sea-marker45" :style="{ transform: 'translate(' + (start.x + (end.x - start.x) * (progress || 0)) + 'px,' + (start.y + (end.y - start.y) * (progress || 0)) + 'px)' }">
          <g :transform="'scale(' + 1 / z + ')'"><MarchRiders :dx="end.x - start.x" :dy="end.y - start.y" :count="troopCount" :unit-label="unitLabel" :ambushed="ambushed" :paused="paused" /></g>
        </g>
      </template>
    </g>

    <!-- OPTIONAL 2ND CONCURRENT ARMY MARCH -->
    <g v-if="march2" pointer-events="none">
      <g v-if="march2.sea">
        <path :d="m2SeaPath" fill="none" stroke="#a6f7f0" :stroke-width="2.6 / z" :stroke-dasharray="5 / z + ' ' + 3 / z" />
        <g class="sea-marker45" :style="{ transform: 'translate(' + m2SeaPos.x + 'px,' + m2SeaPos.y + 'px)' }">
          <g :transform="'scale(' + 1 / z + ')'">
            <ellipse cy="5" rx="30" ry="10" fill="#0b314b" opacity=".74" />
            <g v-for="sh in m2Ships" :key="sh.id" :transform="'translate(' + sh.x + ' ' + sh.y + ') scale(' + (sh.scale * 0.92) + ')'">
              <Ship45 :kind="march2.shipKind || 0" :hp="march2.fleetHp" />
            </g>
            <text y="29" text-anchor="middle" fill="#ffe294" stroke="#0f2838" paint-order="stroke" stroke-width="3" font-size="10" font-weight="bold">{{ m2FleetLabel }}</text>
          </g>
        </g>
      </g>
      <template v-else>
        <line :x1="m2Start.x" :y1="m2Start.y" :x2="m2End.x" :y2="m2End.y" stroke="#62f2c8" :stroke-width="2.6 / z" :stroke-dasharray="5 / z" />
        <g class="sea-marker45" :style="{ transform: 'translate(' + (m2Start.x + (m2End.x - m2Start.x) * march2.progress) + 'px,' + (m2Start.y + (m2End.y - m2Start.y) * march2.progress) + 'px)' }">
          <g :transform="'scale(' + 1 / z + ')'"><MarchRiders :dx="m2End.x - m2Start.x" :dy="m2End.y - m2Start.y" :count="march2.troopCount" :unit-label="march2.unitLabel || unitLabel" :ambushed="march2.ambushed" :paused="paused" /></g>
        </g>
      </template>
    </g>
  </svg>

  <div class="line">
    <button aria-label="Uzaklaştır" title="Haritayı uzaklaştır" @click="zoom(z / 1.65)"><Minus :size="16" /></button>
    <button title="Tam Türkiye görünümüne dön" @click="zoom(1); emit('choose', 0)">{{ z.toFixed(1) }}×</button>
    <button aria-label="Yakınlaştır" title="Haritayı yakınlaştır" @click="zoom(z * 1.65)"><Plus :size="16" /></button>
    <button @click="locate(cap)" aria-label="Başkentim" title="Başkentime odaklan"><LocateFixed :size="16" /></button>
    <button aria-label="Hedef" title="Seçili hedefe odaklan" @click="locate(raid || target || cap)"><Flag :size="16" /></button>
  </div>
</div>
</template>
<style scoped>
.sea-marker45{transition:transform 1s linear}
.envoy-courier{transition:transform 0.9s linear}
.castle-pt{cursor:pointer}
.world{position:relative;width:100%;height:100%;display:flex;flex-direction:column;background:radial-gradient(#204954,#071e2b);border-radius:14px;overflow:hidden;border:1px solid rgba(244,200,117,.4)}
.world>svg{display:block;flex:1;min-height:0;width:100%;height:100%;touch-action:none}
.map-overlay-top{position:absolute;top:8px;left:8px;z-index:6;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.map-stat-pill{padding:4px 9px;border-radius:999px;background:rgba(7,27,36,.88);border:1px solid rgba(244,200,117,.4);color:#e9f6f0;font-size:11px;font-weight:700}
.map-stat-pill b{color:#ffe292}
.map-legend-btn{display:inline-flex;align-items:center;gap:4px;padding:4px 9px;min-height:26px !important;border-radius:999px !important;background:rgba(10,36,46,.92) !important;border:1px solid rgba(126,232,202,.45) !important;color:#c9fff0 !important;font-size:11px !important;font-weight:700}
.map-legend-btn.on{background:#1b5a5e !important;border-color:#ffe08c !important;color:#ffe7a6 !important}
.map-legend-box{position:absolute;top:38px;left:8px;z-index:7;display:grid;gap:6px;padding:8px 11px;border-radius:12px;background:rgba(7,24,33,.94);border:1px solid rgba(244,200,117,.45);box-shadow:0 8px 24px rgba(0,0,0,.55);max-width:min(270px,90%);font-size:11px;color:#e7f3ef}
.leg-sec{display:grid;gap:3px}
.leg-sec b{color:#ffe08a;font-size:10.5px;text-transform:uppercase;letter-spacing:.5px}
.leg-sec span{display:flex;align-items:center;gap:6px}
.sw{display:inline-block;width:12px;height:9px;border-radius:2px;border:1px solid rgba(255,255,255,.35)}
.sw.full{background:#1a7d64;border-color:#63f0c8}
.sw.partial{background:#2c5c66;border-color:#d6be7a}
.sw.rival0{background:linear-gradient(90deg,#75443d 0 25%,#3b5870 25% 50%,#5e436e 50% 75%,#7f5e36 75%);border-color:#bfa07a}
.sw.front{background:#6e5434}
.sw.lake{background:#116e99;border-color:#7ae8ff}
.sw.river{background:linear-gradient(90deg,#0b4d6e,#46ccfa,#0b4d6e);height:5px;border-color:#7ae8ff}
.sh{font-style:normal;display:inline-flex;align-items:center;justify-content:center;width:14px;font-size:12px;font-weight:900}
.sh.sq{width:9px;height:9px;background:#3ee4ba;border:1px solid #0b252c;border-radius:1.5px;margin:0 2.5px}
.sh.tri{width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-bottom:9px solid #ffe68b;margin:0 2px}
.sh.eflag{width:12px;height:12px;position:relative;display:inline-block;margin:0 1px}
.sh.eflag::before{content:'';position:absolute;left:2px;top:1px;width:2px;height:11px;background:#1b1414;border-radius:1px}
.sh.eflag::after{content:'';position:absolute;left:4px;top:1px;width:0;height:0;border-top:3.5px solid transparent;border-bottom:3.5px solid transparent;border-left:8px solid #e02436}
.sh.tri-h{width:10px;height:9px;margin:0 2px;position:relative;display:inline-block}
.sh.tri-h::before{content:'△';position:absolute;inset:-3px 0 0 0;color:#ffd87a;font-size:12px;line-height:1;text-align:center}
.sh.up{color:#ff2e55}
.leg-t{margin-left:auto;color:#ffd982;font-size:10px;font-weight:700;opacity:.92}
.world .line{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);z-index:5;display:inline-flex;align-items:center;gap:2px;margin:0;background:rgba(8,35,45,.92);border:1px solid rgba(244,200,117,.45);border-radius:999px;padding:3px 6px;box-shadow:0 6px 18px rgba(0,0,0,.5)}
.world .line button{padding:5px 10px;min-height:32px;background:transparent;border:0;color:#ffd890;font-size:12px;border-radius:999px}
.world .line button:active{background:rgba(255,224,140,.16)}
.world .map-legend-box{box-sizing:border-box;max-height:calc(100% - 46px);overflow:auto;overscroll-behavior:contain;touch-action:pan-y}
.map-palette{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:5px}
.map-palette select,.map-palette button{min-width:0;border:1px solid #55777e;background:#133341;color:#fff;border-radius:7px;padding:4px;font-size:12px;min-height:30px}
.map-palette div,.map-palette small{grid-column:1/-1}
.map-palette div{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}
.map-palette div button{color:#001b26;font-weight:900}
.map-palette button[aria-pressed=true]{box-shadow:0 0 0 2px white}
@media(max-width:440px){.map-overlay-top .map-stat-pill{display:none}}
</style>
