<script setup lang="ts">
import {fronts} from './game/campaign42'
import FieldUnit from './FieldUnit.vue'
import Crest43 from './Crest43.vue'
import {banner} from './game/banners43'
import Rampart47 from './Rampart47.vue'
import Ship45 from './Ship45.vue'
import Stronghold from './Stronghold.vue'
import GpuFxCanvas, { type GpuFxMode } from './components/GpuFxCanvas.vue'
import { inject, computed, ref, watch, onUnmounted, useId } from 'vue'
import { Swords, Crosshair, Shield, Trophy, Skull, Coins, Wheat, TreePine, Mountain, Gift, Flame, Zap } from 'lucide-vue-next'
import {battleFps,lightGraphics} from './game/renderBudget'
import { playSfx, playVoice, canAnimate } from './game/fx'
import { getArmyScale, formatMen } from './game/armyScale70'
import { troopDiversityFromSoldiers } from './game/armyDiversity'
import { ARMY_ROSTER } from './game/roster26'
import { getFortTier, getIstanbulStageLabel } from './game/fortTiers72'
import { L, translateText } from './game/i18n'

type Soldier = { type: number; hp: number; x: number }
type Frame = { soldiers: Soldier[]; hp: number[]; fence?: number; wall2?: number; shots: number[][]; hits: number[][] }
type Spoils = { gold: number; food: number; wood: number; stone: number; chests: number; league: number }
type Board = Frame & {
  standard?: {name:'dawn'|'spring',wave:number}
  boost?:number
  standardPrize?:boolean
  march?: unknown
  sky?: number
  house?: number|null
  max: number[]
  fence_max?: number
  wall2_max?: number
  fort_tier?: number
  istanbul_stage?: string
  wall_shock?: boolean
  initial?: number[]
  power?: number
  scenario?: keyof typeof fronts
  tier?: string
  level?: number
  sortie?: boolean
  defending?: boolean
  overwhelmed?: boolean
  spoils?: Spoils
  naval46?:{kind:number,charges:number,queued:boolean,hull:number};navalWave46?:number;navalAim46?:number;navalDamage46?:number
  flag43?:number;open43?:number;unlock43?:number;ribbon43?:string
  crowned_province?: string
  defense_mode?: { id: number; name: string; desc: string } | null
  enemy_posture?: { id: number; name: string; hint: string; bestOrders: number[]; badOrders: number[] } | null
  tactic_feedback?: { verdict: 'counter' | 'neutral' | 'blunder'; label: string; ownerBonus: boolean } | null
  enemy_win_pct?: number
  owner_present?: boolean
}

const fieldRoot=ref<HTMLElement>()
const fitField=ref(true)
const fieldObserver=typeof ResizeObserver==='undefined'?null:new ResizeObserver(([entry])=>{
 if(!entry)return
 const {width,height}=entry.contentRect
 const ratio=width/Math.max(1,height)
 fitField.value=ratio<1.94||ratio>2.45
})
watch(fieldRoot,el=>{fieldObserver?.disconnect();if(el)fieldObserver?.observe(el)})
onUnmounted(()=>fieldObserver?.disconnect())
const props = defineProps<{
  ambushLoss?: number
  board: Board & { raidDamage?: string; lossAdvice?: string }
  turn?: { before: Board; frames: Frame[] }
  types: { name: string; hp: number; archetype?: 'infantry'|'cavalry'|'musket'|'sapper'|'cannon'; tier?: number }[]
  play: number
  orderName?: string
  activeOrder?: number
  usedOrders?: number[]
  comboName?: string
  hasArtillery?: boolean
  hasMuskets?: boolean
  unlockedClasses?: number
  extra93?: number[]
  canDoubleSpoils?: boolean
  adFreeSupports91?: boolean
  waveNumber?: number
  keepLevel?: number
  targetTitle?: string
  commander?: string
  status?: 'active' | 'won' | 'lost' | 'cancelled'
  round?: number
  busy?: boolean
  animating?: boolean
  replay?:boolean
  speed?:number
}>()

const emit = defineEmits<{ done: []; standard:[name:'dawn'|'spring']; order: [card: number]; dismiss: []; navalSupport: []; doubleSpoils: [] }>()

const isBestOrder = (idx: number) =>
  !isOrderSpent(idx) && !!props.board.enemy_posture?.bestOrders?.includes(idx)
const livingArchs = computed(() => {
  const set = new Set<string>()
  for (const s of props.board.soldiers) {
    if (s.hp > 0) set.add(unitArch(s.type))
  }
  return set
})
const liveDiversity = computed(() =>
  props.board.defending ? null : troopDiversityFromSoldiers(props.board.soldiers, props.unlockedClasses ?? 2)
)

const orders = computed(() => {
  const a = livingArchs.value
  const hasCannon = a.has('cannon')
  const hasMusket = a.has('musket')
  const hasSapper = a.has('sapper')
  const hasCavalry = a.has('cavalry')

  const slot3 = hasCannon
    ? { name: L('Topçu barajı','Artillery Barrage'), desc: L('Topçu & menzilli +%35 hasar','Artillery & ranged +35% dmg'), icon: Flame }
    : hasMusket
      ? { name: L('Yaylım ateşi','Volley Fire'), desc: L('Tüfekçiler +%35 isabetli ateş','Musketeers +35% precision fire'), icon: Flame }
      : hasSapper
        ? { name: L('Lağım patlat','Detonate Mines'), desc: L('Lağımcılar sur/çite +%35 hasar','Sappers +35% wall/fence dmg'), icon: Flame }
        : { name: L('Mehter coşkusu','Mehter Rally'), desc: L('Yakın dövüşe +%25 moral gücü','Melee +25% morale power'), icon: Flame }

  const slot4 = hasCavalry
    ? { name: L('Hilal baskını','Crescent Flank'), desc: L('Süvari/piyade +%30 · sur deler','Cavalry/infantry +30% · pierces walls'), icon: Zap }
    : { name: L('Kuşatma kıskacı','Siege Pincer'), desc: L('Piyade +%25 · kuleleri aşar','Infantry +25% · flanks towers'), icon: Zap }

  return [
    { idx: 0, name: L('Hücum','Charge'), desc: L('+%20 güç · +%20 zayiat','+20% power · +20% losses'), icon: Swords },
    { idx: 1, name: L('Kuleleri sustur','Silence Towers'), desc: L('Çit & kulelere +%28 hasar','+28% dmg to walls & towers'), icon: Crosshair },
    { idx: 2, name: L('Kalkan düzeni','Shield Wall'), desc: L('−%45 hasar · −%15 güç','−45% dmg taken · −15% atk'), icon: Shield },
    { idx: 3, ...slot3 },
    { idx: 4, ...slot4 },
    { idx: 5, name:L('Takviye','Reserves'), desc:L('+%10 güç','+10% power'), icon:Swords },
  ]
})

const defenses = computed(() => [
  { idx: 0, name: L('Kızgın yağ','Boiling Oil'), desc: L('Öndeki 3 bölüğü yak','Scorch 3 frontline units'), icon: Flame },
  props.hasArtillery
    ? { idx: 1, name: L('Top ateşi','Cannon Fire'), desc: L('Kaleden top atışı','Heavy fortress cannon fire'), icon: Crosshair }
    : { idx: 1, name: L('Ok yağmuru','Arrow Volley'), desc: L('Surlardan ok atışı','Arrow volley from walls'), icon: Crosshair },
  { idx: 2, name: L('Sur onar','Repair Walls'), desc: L('Duvarı güçlendir','Reinforce fortifications'), icon: Shield },
  { idx: 3, name: L('Hurûç','Sortie'), desc: L('Ön safı geri it & vur','Push back & strike vanguard'), icon: Swords },
  { idx: 4, name: L('Karşı topçu','Counter-Battery'), desc: L('Arka top/tüfekçiyi vur','Target rear cannons & muskets'), icon: Zap },
  { idx: 5, name: L('Tahkimat','Garrison Brace'), desc: L('Hasarı −%42 azalt','Cut wall damage −42%'), icon: Shield },
])

function unitArch(type: number): 'infantry' | 'cavalry' | 'musket' | 'sapper' | 'cannon' {
  const fromProp = props.types[type]?.archetype
  if (fromProp) return fromProp
  if (props.board.tier === 'akin20' && ARMY_ROSTER[type]) return ARMY_ROSTER[type].archetype
  return (['infantry', 'musket', 'cavalry', 'cannon'][type] as 'infantry' | 'cavalry' | 'musket' | 'sapper' | 'cannon') || 'infantry'
}
function unitTier(type: number): number {
  return props.types[type]?.tier || (props.board.tier === 'akin20' ? ARMY_ROSTER[type]?.tier || 1 : 1)
}
function unitHpY(type: number): number {
  const a = unitArch(type)
  return a === 'cavalry' ? -91 : a === 'cannon' ? -54 : a === 'musket' ? -75 : -68
}
function isOrderSpent(i: number): boolean {
  if (props.board.defending || !props.usedOrders?.length) return false

  return props.usedOrders.includes(i)
}
const akin=computed(()=>props.board.tier==='akin20'||props.board.defending)
const theatre=computed(()=>props.board.scenario||'field')
const coastal=computed(()=>!!props.board.naval46||['port','strait','fatih'].includes(theatre.value))
const level=computed(()=>Math.max(1,props.board.level||1))
const fortTier=computed(()=>getFortTier(level.value,theatre.value,props.board.istanbul_stage))
const istanbulBanner=computed(()=>fortTier.value.isIstanbul?getIstanbulStageLabel(props.board.istanbul_stage):'')
const cards=computed(()=>{
 if(props.board.defending)return defenses.value
 const structuresUp=(props.board.fence??0)>0||(props.board.wall2??0)>0||props.board.hp.slice(1).some(h=>h>0)
 return structuresUp?orders.value:orders.value.map(o=>o.idx===1?{...o,name:L('İleri','Advance'),desc:L('Normal saldırı','Normal attack')}:o)
})
const wear=inject('wear18',ref('classic'))
const prefix = useId()
const breach=ref(0)
const camera=computed(()=>{
 const p=Math.min(1,breach.value*1.8)
 const zoom=1+.29*p*p*(3-2*p)
 return 'translate(830 238) scale('+zoom+') translate(-830 -238)'
})
const time = ref(-1)
let raf = 0
let lastShotTick = -1
let lastHitTick = -1

const tick = computed(() => Math.floor(time.value))
const t = computed(() => (time.value < 0 ? 1 : time.value % 1))
const frame = computed(() => props.turn?.frames[tick.value] ?? props.board)
const prev = computed(() => props.turn?.frames[tick.value - 1] ?? props.turn?.before ?? props.board)

const fenceMax = computed(() => props.board.fence_max ?? 0)
const visibleFence = computed(() => {
  const cur = frame.value.fence ?? props.board.fence ?? 0
  const prv = prev.value.fence ?? cur
  return time.value >= 0 && flight.value < 1 ? prv : cur
})
const prevFence = computed(() => prev.value.fence ?? visibleFence.value)

const wall2Max = computed(() => props.board.wall2_max ?? 0)
const visibleWall2 = computed(() => {
  const cur = frame.value.wall2 ?? props.board.wall2 ?? 0
  const prv = prev.value.wall2 ?? cur
  return time.value >= 0 && flight.value < 1 ? prv : cur
})
const prevWall2 = computed(() => prev.value.wall2 ?? visibleWall2.value)
const wall2Ratio = computed(() => visibleWall2.value / Math.max(1, wall2Max.value))

// FIXED deterministic formation slots computed ONCE from props.board.soldiers!
// Units NEVER jump/teleport between rounds or across identical armies — even as soldiers fall!
const visibleRanks=computed(()=>{
 const roster=props.board.soldiers
 const limit=lightGraphics?16:24
 if(roster.length<=limit)return roster.map((_,i)=>i)
 // Deterministically select up to 24 representatives balanced by archetype (always preserving every class)
 const byArch:Record<string,number[]>={cannon:[],musket:[],sapper:[],cavalry:[],infantry:[]}
 for(let i=0;i<roster.length;i++){
  const a=unitArch(roster[i].type)
  ;(byArch[a]||byArch.infantry).push(i)
 }
 const picked=new Set<number>()
 for(const arr of Object.values(byArch))if(arr.length)picked.add(arr[0])
 const stride=Math.max(1,Math.floor(roster.length/(limit-6)))
 for(let i=0;i<roster.length&&picked.size<limit;i+=stride)picked.add(i)
 for(let i=0;i<roster.length&&picked.size<limit;i++)picked.add(i)
 // Sort stably by archetype march order (rear cannons -> muskets -> sappers -> cavalry -> vanguard) then original index
 const archOrder:Record<string,number>={cannon:0,musket:1,sapper:2,cavalry:3,infantry:4}
 return [...picked].sort((a,b)=>(archOrder[unitArch(roster[a].type)]??4)-(archOrder[unitArch(roster[b].type)]??4)||a-b)
})
const positions=computed(()=>new Map(visibleRanks.value.map((i,j)=>[i,j])))
const pos=(i:number,f:Frame)=>{
 const s=f.soldiers[i]
 if(!s)return 48
 const row=positions.value.get(i)??i%24
 const arch=unitArch(s.type)
 const col=Math.floor(row/6)
 // Long-range artillery (Balyemez & Büyük Şahi) fires from fixed rear siege battery lanes!
 if(arch==='cannon'){
  const batteryBase=s.type===9?56:88
  return Math.min(198,batteryBase+(row%3)*26+s.x*1.2)
 }
 const start=48+Math.min(col,4)*76+(row%2)*32
 const front=((f.fence||0)>0?545:(f.wall2||0)>0?592:643)-(arch==='cavalry'?24:0)-col*64-(row%2)*24
 return start+(front-start)*s.x/91
}
const x=(i:number)=>{
 const end=pos(i,frame.value)
 if(time.value<0)return end
 const begin=pos(i,prev.value)
 const delay=(i*7%11)*.012
 const fraction=Math.min(1,Math.max(0,(t.value-delay)/(.88-delay)))
 return begin+(end-begin)*fraction
}
const y=(i:number)=>{const row=positions.value.get(i)??i%32;return 233+row%6*43+Math.floor(row/6)%2*18}
const troops=computed(()=>visibleRanks.value.map(i=>({s:frame.value.soldiers[i],i})).sort((a,b)=>y(a.i)-y(b.i)))
const alive=(i:number)=>time.value>=0&&flight.value<1?prev.value.soldiers[i]?.hp:frame.value.soldiers[i].hp
const aura=computed(()=>props.board.standard && props.board.standard.wave===props.waveNumber?props.board.standard.name:null)

// Target coordinates:
// 0 = Keep, 1 = Main Left Tower, 2 = Main Right Tower, 3 = Extra Front-Left Bastion, 4 = Extra Front-Right Bastion,
// 5 = 2nd Inner Stone Wall (wall2), 6 = Outer Fence / 1st Stone Wall (fence)
const tx = [785, 678, 888, 622, 945, 625, 568]
const ty = [225, 195, 210, 248, 255, 304, 326]

const batteryAim=computed(()=>({x:tx[props.board.navalAim46??0]??785,y:ty[props.board.navalAim46??0]??225}))
const flight = computed(() => Math.max(0, Math.min(1, (t.value - 0.16) * 1.55)))
const visibleHp = computed(() => (time.value >= 0 && flight.value < 1 ? prev.value.hp : frame.value.hp))
const towerIndices = computed(() => visibleHp.value.slice(1).map((_, idx) => idx + 1))
const towersAliveCount = computed(() => visibleHp.value.slice(1).filter((h) => h > 0).length)
const towersHpSum = computed(() => visibleHp.value.slice(1).reduce((a, b) => a + b, 0))
const towersMaxSum = computed(() => props.board.max.slice(1).reduce((a, b) => a + b, 0))

// Outer perimeter ring (Fence or 1st Stone Wall)
const ring = Array.from({length:64},(_,i)=>{
 const a=i*Math.PI/32
 const x=Math.round(781+202*Math.cos(a)),y=Math.round(343+89*Math.sin(a))
 const next=a+Math.PI/32
 const dx=Math.round(781+202*Math.cos(next))-x,dy=Math.round(343+89*Math.sin(next))-y
 return {i,x,y,threshold: Math.abs(32-i)/32,rail:'M0 -24l'+dx+' '+dy+' M0 -9l'+dx+' '+dy}
})
const rear=ring.slice(32).reverse()
const near=ring.slice(0,32)
const fenceRatio=computed(()=>visibleFence.value/Math.max(1,fenceMax.value))

// 2nd Inner Concentric Stone Wall Ring (Tier 2+ & Istanbul)
const ring2 = Array.from({length:48},(_,i)=>{
 const a=i*Math.PI/24
 const x=Math.round(784+166*Math.cos(a)),y=Math.round(344+67*Math.sin(a))
 return {i,x,y,threshold: Math.abs(24-i)/24}
})
const rear2=ring2.slice(24).reverse()
const near2=ring2.slice(0,24)

const riders=computed(()=>{
 if(!props.board.sortie||!isPlaying.value||breach.value)return []
 const targets=frame.value.soldiers.map((u,i)=>({i,u})).filter(({u,i})=>u.hp||prev.value.soldiers[i]?.hp).sort((a,b)=>b.u.x-a.u.x)
 const count=props.turn?.frames.length||1
 const advance=Math.min(1,(time.value/count)*2.2,(1-time.value/count)*5)
 const ride=advance*advance*(3-2*advance)
 return targets.slice(0,2).map(({i},index)=>{
  return {i,x:785+(x(i)+53-785)*ride,y:348+(y(i)-352)*ride+Math.sin(Math.PI*ride)*(103+index*16),size:.48+.64*ride,attack:advance>.95}
 })
})
const hasSahiHit = computed(() => frame.value.hits.some(([i]) => frame.value.soldiers[i]?.type === 9))
const hasCannonHit = computed(() => frame.value.hits.some(([i]) => unitArch(frame.value.soldiers[i]?.type) === 'cannon'))
const shake = computed(() => {
  // Never shake during victory breach or once the final battle outcome settles!
  if (time.value < 0 || breach.value > 0 || flight.value < 1 || !frame.value.hits.length) return 0
  const lastIdx = (props.turn?.frames.length || 1) - 1
  if (props.status && props.status !== 'active' && tick.value >= lastIdx && t.value > 0.94) return 0
  const decay = Math.max(0, 1 - (t.value - 0.82) * 5.8)
  const boost = hasSahiHit.value ? 1.55 : hasCannonHit.value ? 1.2 : 1
  return Math.round(Math.sin(t.value * 58) * Math.min(frame.value.hits.length * 1.45 * boost, hasSahiHit.value ? 8.5 : 5.5) * decay * 10) / 10
})

// Gun ports: 0=Keep, 1=TowerL, 2=TowerR, 3..4=Gate guards, 5=Inner cannon, 6=BastionL, 7=BastionR
const gunPorts = [
 {x:746,y:168},{x:650,y:238},{x:860,y:254},
 {x:693,y:284},{x:813,y:284},{x:743,y:216},
 {x:622,y:260},{x:945,y:266}
]
const loss41=computed(()=>Math.max(0,(prev.value.fence||0)-(frame.value.fence||0)+(prev.value.wall2||0)-(frame.value.wall2||0)+frame.value.hp.reduce((sum,n,i)=>sum+(prev.value.hp[i]||0)-n,0)))
// Only mark damage recorded by the simulation. Freeze coordinates at impact.
const masonry = computed(()=>frame.value.hp.flatMap((hp,k)=>{
 const before=prev.value.hp[k]||0
 return hp<before&&k<tx.length?[{k,x:tx[k],y:ty[k],fell:hp===0}]:[]
}))
const returnFire = computed(()=>frame.value.shots.filter(([,i])=>positions.value.has(i)&&
 (prev.value.soldiers[i]?.hp||0)>(frame.value.soldiers[i]?.hp||0)).slice(0,4)
 .map(([,i])=>({x:pos(i,frame.value),y:y(i)})))
const firing = computed(()=>new Set(frame.value.shots.map(([k])=>k)))
const recoil = computed(()=>time.value<0?0:Math.sin(Math.min(1,Math.max(0,(t.value-.16)*3.2))*Math.PI))
const bolts = computed(() => {
  if (time.value < 0 || breach.value) return []
  return [
    ...frame.value.hits.filter(([i])=>positions.value.has(i)&&['musket','cannon','sapper'].includes(unitArch(frame.value.soldiers[i]?.type))).map(([i, k]) => {
      const ut = frame.value.soldiers[i]?.type
      const isSahi = ut === 9
      const isCannon = unitArch(ut) === 'cannon'
      return {
        x: pos(i,prev.value) + (isCannon ? 48 : 42),
        y: y(i) - (isCannon ? 34 : 30),
        a: tx[k] ?? tx[0],
        b: ty[k] ?? ty[0],
        big: isCannon || unitArch(ut) === 'sapper',
        sahi: isSahi,
        cannon: isCannon,
        friendly: true,
      }
    }),
    ...frame.value.shots.filter(([,i])=>positions.value.has(i)).map(([k, i]) => ({
      x: gunPorts[k]?.x ?? gunPorts[0].x,
      y: gunPorts[k]?.y ?? gunPorts[0].y,
      a: pos(i,frame.value),
      b: y(i) - 30,
      big: (k===5&&!!props.hasArtillery)||(k===0&&level.value>=4&&!!props.hasArtillery)||(k<3&&!!props.board.defending&&props.activeOrder===1&&!!props.hasArtillery),
      sahi: false,
      cannon: k===5&&!!props.hasArtillery,
      friendly: false,
    })),
  ]
})

function boltPos(b: { x: number; y: number; a: number; b: number; big: boolean; sahi?: boolean; cannon?: boolean }, f: number) {
  const clamped = Math.max(0, Math.min(1, f))
  const apex = b.sahi ? 162 : b.cannon ? 132 : b.big ? 108 : 30
  return {
    cx: b.x + (b.a - b.x) * clamped,
    cy: b.y + (b.b - b.y) * clamped - 4 * clamped * (1 - clamped) * apex,
  }
}

// A quadratic arc follows the same ballistic path as the projectile.
const traces=computed(()=>bolts.value.map(b=>{
 const f=flight.value, start=Math.max(0,f-(b.sahi?.25:b.big?.19:.09))
 const tail=boltPos(b,start),mid=boltPos(b,(start+f)/2),end=boltPos(b,f)
 const control=2*mid.cy-(tail.cy+end.cy)*.5
 return {...b,...end,color:b.sahi?'#ff6b2b':b.friendly?'#ffb24b':'#9fe9ff',
  trail:'M'+tail.cx+' '+tail.cy+'Q'+mid.cx+' '+control+' '+end.cx+' '+end.cy}
}))
function entry(i:number){
 const b=breach.value
 const unit=frame.value.soldiers[i]
 const startX=x(i),startY=y(i)
 const t=!unit.hp||unitArch(unit.type)==='cannon'?0:Math.max(0,Math.min(1,(b-.16-(i%8)*.033)/.58))
 const z=t*t*(3-2*t)
 const px=startX+(785-startX)*z
 const py=startY+(330-startY)*z+Math.sin(Math.PI*t)*(50+i%3*18)
 const scale=(frame.value.soldiers.length>13?.72:.95)*(1+i%8*.028)*(1-.56*z)
 return {i,s:unit,px,py,scale,alpha:Math.min(1,(1-t)*8),walking:t>0&&t<1}
}
const formation=computed(()=>troops.value.map(({i})=>entry(i)).sort((a,b)=>a.py-b.py))
function stone(n:number){
 const side=n%2?1:-1
 const dt=Math.max(0,Math.min(1,(breach.value-(n%5)*.023)*2.65))
 const x=785+side*(32+n%6*14+dt*(14+n%7*9))
 const y=223+Math.min(124+n%5*6,142*dt*dt-20*Math.sin(dt*Math.PI))
 return 'translate('+x+' '+y+') rotate('+side*dt*(46+n%8*22)+')'
}
const isPlaying = computed(() => time.value >= 0)
const reportVisible = computed(() => !props.replay && !!props.status && props.status !== 'active' && !isPlaying.value)
const battleFxMode = computed<GpuFxMode>(() => {
  if (breach.value > 0.35 && !reportVisible.value) return 'victory'
  const k = props.board.sky || 0
  if (k === 1) return 'rain'
  if (k === 2) return 'snow'
  if (k === 3) return 'mist'
  if (k === 4) return 'storm'
  return isPlaying.value ? 'embers' : 'none'
})
const showBanner = computed(() => time.value >= 0 && time.value < 1.15 && !breach.value && (!!props.orderName||props.board.defending))
const livingCount = computed(() => frame.value.soldiers.filter((s,i) => !!alive(i)).length)
const totalSoldiers = computed(() => frame.value.soldiers.length)

const casualtyRows = computed(() => {
  const survived = [0, 0, 0, 0]
  const started = [0, 0, 0, 0]
  for (const s of props.board.soldiers) {
    started[s.type] = (started[s.type] || 0) + 1
    if (s.hp > 0) survived[s.type] = (survived[s.type] || 0) + 1
  }
  return props.types
    .map((tp, i) => ({
      name: tp.name,
      started: started[i] || 0,
      survived: survived[i] || 0,
      lost: (started[i] || 0) - (survived[i] || 0),
    }))
    .filter((r) => r.started > 0)
})

function stop(keepBreach = false) {
  if (!keepBreach) breach.value = 0
  cancelAnimationFrame(raf)
  time.value = -1
  lastShotTick = -1
  lastHitTick = -1
  emit('done')
}

watch(
  () => props.play,
  () => {
    cancelAnimationFrame(raf)
    lastShotTick = -1
    lastHitTick = -1
    if (!props.turn?.frames.length || !canAnimate()) {
      stop(false)
      return
    }
    breach.value=0
    time.value = 0
    let last = performance.now()
    const frameMs=1000/battleFps-1
    function run(now: number) {
      if(document.hidden){stop(breach.value > 0);return}
      if(now-last<frameMs){raf=requestAnimationFrame(run);return}
      const elapsed=Math.max(0,now-last)*(props.speed??1)
      const count=props.turn?.frames.length??0
      if(count && !props.turn?.frames[count-1].hp[0] && time.value+elapsed/900>=count-.18){
        if(!breach.value)playSfx('tower')
        breach.value=Math.min(1,breach.value+elapsed/3900)
        time.value=count-.001
        last=now
        // Keep the conquered breach pose smoothly behind the report overlay (eliminates 1-frame zoom snap & flash!)
        if(breach.value>=1)stop(true)
        else raf=requestAnimationFrame(run)
        return
      }
      time.value += elapsed/900
      last=now
      const curTick = Math.floor(time.value)
      const curT = time.value % 1
      const curFlight = Math.max(0, Math.min(1, (curT - 0.16) * 1.55))
      const curFrame = props.turn?.frames[curTick]
      const prevFrame = props.turn?.frames[curTick - 1] ?? props.turn?.before

      if (curFrame) {
        if (curFlight > 0.08 && lastShotTick !== curTick) {
          lastShotTick = curTick
          const hitTypes = curFrame.hits.map(([i]) => curFrame.soldiers[i]?.type).filter((v): v is number => v !== undefined)
          const hasSahi = hitTypes.some((tp) => tp === 9)
          const hasCannon = (!!props.hasArtillery && curFrame.shots.some(([k]) => k === 5)) || hitTypes.some((tp) => unitArch(tp) === 'cannon')
          const hasMusket = curFrame.shots.some(([k])=>k===3||k===4)||hitTypes.some((tp) => unitArch(tp) === 'musket')
          const hasSapper = hitTypes.some((tp) => unitArch(tp) === 'sapper')
          const hasCavalry = hitTypes.some((tp) => unitArch(tp) === 'cavalry')
          const hasInfantry = hitTypes.some((tp) => unitArch(tp) === 'infantry')

          let delay = 0
          const queue = (sfx: Parameters<typeof playSfx>[0]) => {
            if (!delay) playSfx(sfx)
            else window.setTimeout(() => {if(isPlaying.value&&tick.value===curTick)playSfx(sfx)}, delay)
            delay += 75
          }
          if (hasSahi) queue('sahi')
          else if (hasCannon) queue('cannon')
          if (hasMusket) queue('musket')
          if (hasSapper) queue('sapper')
          if (hasCavalry) queue('cavalry')
          else if (hasInfantry) queue('sword')
          if (!delay && curFrame.shots.length) queue('arrow')
        }
        if (curFlight >= 1 && lastHitTick !== curTick) {
          lastHitTick = curTick
          const fenceFell = (prevFrame?.fence ?? 0) > 0 && (curFrame.fence ?? 0) === 0
          const wall2Fell = (prevFrame?.wall2 ?? 0) > 0 && (curFrame.wall2 ?? 0) === 0
          const towerFell = !!prevFrame && curFrame.hp.slice(1).some((h, idx) => (prevFrame.hp[idx + 1] ?? 0) > 0 && h === 0)
          const keepFell = !!prevFrame && prevFrame.hp[0] > 0 && curFrame.hp[0] === 0
          if (keepFell || towerFell || wall2Fell || fenceFell) {
            playSfx('tower')
            if (!keepFell && !props.board.defending && curFrame.hp[0] > 0) {
              window.setTimeout(() => { if (isPlaying.value) playVoice(wall2Fell || towerFell ? 'allah' : 'hucum') }, 240)
            }
          } else if (curFrame.hits.length) {
            playSfx('hit')
          }
        }
      }

      if (time.value >= (props.turn?.frames.length ?? 0)) stop(false)
      else raf = requestAnimationFrame(run)
    }
    raf = requestAnimationFrame(run)
  },
  {immediate:true}
)

watch(() => props.status, (st) => {
  if (st === 'active') breach.value = 0
})

onUnmounted(() => {cancelAnimationFrame(raf);emit('done')})
</script>

<template>
  <div ref="fieldRoot" class="battle-stage" :class="{akin20:akin,fort20:board.defending,calm20:!isPlaying,impact20:isPlaying&&board.hits?.length,shield20:isPlaying&&board.defending&&activeOrder===2,oil20:isPlaying&&board.defending&&activeOrder===0,breach20:isPlaying&&board.wall_shock}">
    <!-- DYNAMIC ATTACK & DEFENSE FX OVERLAYS (lightweight pure CSS) -->
    <div v-if="isPlaying && board.hits?.length" class="fx-impact-flash" aria-hidden="true"/>
    <div v-if="isPlaying && board.wall_shock" class="fx-breach-ring" aria-hidden="true"/>
    <div v-if="isPlaying && board.defending && activeOrder===2" class="fx-shield-wave" aria-hidden="true"/>
    <div v-if="isPlaying && board.defending && activeOrder===0" class="fx-oil-glow" aria-hidden="true"/>
    <!-- PROMINENT NAVAL SUPPORT SALVO BUTTON (HIGH-VISIBILITY ABOVE ORDERS!) -->
    <button
      v-if="board.naval46&&status==='active'"
      class="naval-support46"
      :class="{ queued: board.naval46.queued, ready: !board.naval46.queued && board.naval46.charges > 0, 'pulse-red-hint': !board.naval46.queued && board.naval46.charges > 0 && !busy }"
      :disabled="busy||!board.naval46.charges||board.naval46.queued"
      @click="emit('navalSupport')"
    >
      ⚓ {{ board.naval46.queued ? L('GEMİ SALVOSU HAZIR · SIRADAKİ EMİRDE ATEŞLENECEK!', 'NAVAL SALVO READY · FIRES ON NEXT ORDER!') : L('GEMİ DESTEĞİ SALVOSU · ' + board.naval46.charges + ' ATIM', 'NAVAL SUPPORT SALVO · ' + board.naval46.charges + ' LEFT') }}
    </button>
    <!-- TOP IN-SCREEN HUD BAR -->
    <div class="hud-top">
      <div class="hud-left">
        <span v-if="ambushLoss && round===0" class="hud-chip threat-chip high">{{L('Pusu','Ambush')}} −{{ambushLoss}} · {{L('Kalan','Left')}} {{totalSoldiers}}</span>
        <span v-if="board.boost" class="hud-chip">{{ L('Sefer desteği', 'Campaign Boost') }}</span>
        <span class="hud-title">{{ targetTitle || L('Kuşatma', 'Siege') }}<template v-if="board.level"> · {{ L('Sv.', 'Lv.') }} {{ level }}</template></span>
        <span class="hud-chip fort-tier-chip" :class="{ ist: fortTier.isIstanbul }">{{ fortTier.isIstanbul ? '👑 ' : '🏰 ' }}{{ translateText(fortTier.shortName) }}</span>
        <span class="hud-chip" v-if="board.house!=null">{{['Mercan','Bozkır','Gökay'][board.house]}} {{L('Beyliği','Beylik')}}</span>
        <span v-if="commander" class="hud-chip">{{ translateText(commander) }}</span>
        <span v-if="comboName" class="hud-chip combo-chip">⚡ {{ translateText(comboName) }}</span>
        <span v-if="board.owner_present" class="hud-chip owner-chip">👑 {{ board.defending ? L('Kale Sahibi Surlarda','Lord on the Walls') : L('Komutan Meydanda','Commander on Field') }}</span>
        <span v-if="board.defending && board.enemy_win_pct != null" class="hud-chip threat-chip" :class="{ high: board.enemy_win_pct >= 60, mid: board.enemy_win_pct >= 35 && board.enemy_win_pct < 60 }">
          {{ board.enemy_win_pct >= 60 ? L('⚠ Şiddetli Kuşatma','⚠ Heavy Siege') : board.enemy_win_pct >= 35 ? L('⚔ Çetin Baskın','⚔ Fierce Raid') : L('🛡 Savunma Üstün','🛡 Strong Defense') }}
        </span>
        <span class="hud-chip army-chip"><Swords v-if="board.defending" :size="14"/><Shield v-else :size="14" /> {{board.defending?L('Düşman ','Enemy '):''}}{{ livingCount }} / {{ totalSoldiers }} {{ translateText(getArmyScale(keepLevel || 1).pluralLabel) }} ({{ formatMen(livingCount * getArmyScale(keepLevel || 1).menPerUnit) }})</span>
      </div>
      <div class="hud-bars">
        <div v-if="fenceMax > 0" class="mini-bar">
          <span>{{ translateText(fortTier.outerLabel) }}</span>
          <div><i :style="{ width: (100 * visibleFence) / fenceMax + '%', background: fortTier.hasStoneOuter ? '#d8b683' : '#e5a44c' }" /></div>
          <b>{{ visibleFence }}</b>
        </div>
        <div v-if="wall2Max > 0" class="mini-bar">
          <span>{{ translateText(fortTier.innerLabel) }}</span>
          <div><i :style="{ width: (100 * visibleWall2) / wall2Max + '%', background: '#c98a5b' }" /></div>
          <b>{{ visibleWall2 }}</b>
        </div>
        <div class="mini-bar">
          <span>{{ translateText(fortTier.towerLabel) }} ({{ towersAliveCount }})</span>
          <div><i :style="{ width: (100 * towersHpSum) / Math.max(1, towersMaxSum) + '%', background: '#ff9468' }" /></div>
          <b>{{ towersHpSum }}</b>
        </div>
        <div class="mini-bar">
          <span>{{ fortTier.isIstanbul ? 'İstanbul' : L('Kale','Keep') }}</span>
          <div><i :style="{ width: (100 * visibleHp[0]) / Math.max(1, board.max[0]) + '%', background: '#ff5d5d' }" /></div>
          <b>{{ visibleHp[0] }}</b>
        </div>
      </div>
    </div>

    <!-- CINEMATIC FULL-BLEED WIDE-SCREEN SIEGE CANVAS -->
    <svg viewBox="0 35 1000 470" :preserveAspectRatio="fitField?'xMidYMid meet':'xMidYMax slice'" role="img" :aria-label="L('Kuşatma savaş alanı', 'Siege battlefield')">
      <defs>
        <linearGradient :id="prefix+'ridge'" x2="0" y2="1">
          <stop stop-color="#e8ae84"/><stop offset=".42" stop-color="#975f5b"/><stop offset="1" stop-color="#48394b"/>
        </linearGradient>
        <linearGradient :id="prefix+'torch'" x2="0" y2="1">
          <stop stop-color="#fff2ba"/><stop offset=".5" stop-color="#fd9e4b"/><stop offset="1" stop-color="#7f3528"/>
        </linearGradient>
        <radialGradient :id="prefix+'shotLight'">
          <stop stop-color="#fffbc9"/><stop offset=".28" stop-color="#ffb65a" stop-opacity=".84"/><stop offset="1" stop-color="#ff7232" stop-opacity="0"/>
        </radialGradient>
        <g :id="prefix+'strikeMark'">
          <path d="M-26-13L-9-9-10-19 1-11 17-22 9-8 27-8 12 2 17 18 4 11-3 27-8 9-25 11-12 0Z" fill="#2a1a26" opacity=".83"/>
          <ellipse rx="10" ry="7" fill="#171320" stroke="#d08048" stroke-width="2"/>
        </g>
        <linearGradient :id="prefix+'bsky'" x2="0" y2=".45">
          <stop stop-color="#22374f" />
          <stop offset=".45" stop-color="#9e5a4c" />
          <stop offset=".85" stop-color="#e89a5a" />
          <stop offset="1" stop-color="#f5bd76" />
        </linearGradient>
        <radialGradient :id="prefix+'bsun'">
          <stop stop-color="#fff5c9" stop-opacity=".95" />
          <stop offset=".4" stop-color="#ffc56e" stop-opacity=".38" />
          <stop offset="1" stop-color="#ffc56e" stop-opacity="0" />
        </radialGradient>
        <linearGradient :id="prefix+'bground'" x2=".15" y2="1">
          <stop stop-color="#606d42" />
          <stop offset=".5" stop-color="#3c4b30" />
          <stop offset="1" stop-color="#222d20" />
        </linearGradient>
        <pattern :id="prefix+'bstone'" patternUnits="userSpaceOnUse" width="38" height="22">
          <rect width="38" height="22" fill="#c2ad8f" />
          <path d="M0 1H38 M0 12H38 M14 1V12 M32 12V22" stroke="#7c6f60" stroke-width="2" />
        </pattern>
        <linearGradient :id="prefix+'oak'"><stop stop-color="#e9ba77"/><stop offset=".46" stop-color="#a95e32"/><stop offset=".58" stop-color="#764022"/><stop offset="1" stop-color="#402419"/></linearGradient>
        <linearGradient :id="prefix+'istSky'" x2="0" y2=".5">
          <stop stop-color="#17203a" />
          <stop offset=".42" stop-color="#782c3d" />
          <stop offset=".78" stop-color="#dd743d" />
          <stop offset="1" stop-color="#ffd07b" />
        </linearGradient>
        <g :id="prefix+'stake'">
         <path d="M-6 0V-39L0-52 6-39V0Z" :fill="'url(#'+prefix+'oak)'" stroke="#4c291a" stroke-width="1.5"/>
         <path d="M-6-39L0-52 6-39Z" fill="#e2bb7b"/>
         <path d="M-7-28H7M-7-9H7" stroke="#3d2c26" stroke-width="4"/>
         <circle cy="-28" r="1.8" fill="#f2c387"/>
        </g>
        <!-- Tier 1-4 Stone Wall Battlement Segment (replaces wooden stakes!) -->
        <g :id="prefix+'stoneWallSeg'">
         <path d="M-12 2V-46H-6V-39H-1V-46H5V-39H12V2Z" :fill="'url(#'+prefix+'bstone)'" stroke="#4e3d34" stroke-width="1.8"/>
         <path d="M-11-36H11" stroke="#f0d9ae" stroke-width="2.2" opacity=".65"/>
         <path d="M-11-20H11" stroke="#624d43" stroke-width="2" opacity=".5"/>
        </g>
        <!-- Tier 4 Theodosius Red-Brick & Limestone Wall Segment -->
        <g :id="prefix+'theoWallSeg'">
         <path d="M-13 2V-52H-7V-43H0V-52H7V-43H13V2Z" :fill="'url(#'+prefix+'bstone)'" stroke="#4c2c28" stroke-width="1.8"/>
         <path d="M-12-34H12M-12-16H12" stroke="#9f3e34" stroke-width="4.5" opacity=".82"/>
         <path d="M-12-42H12" stroke="#ffe4a4" stroke-width="2" opacity=".75"/>
        </g>
        <!-- Tier 2-4 Higher 2nd Inner Stone Curtain Segment -->
        <g :id="prefix+'innerWallSeg'">
         <path d="M-13 2V-62H-6V-52H1V-62H7V-52H13V2Z" :fill="'url(#'+prefix+'bstone)'" stroke="#3c2b2e" stroke-width="2"/>
         <path d="M-12-46H12M-12-24H12" stroke="#7d5846" stroke-width="3.5" opacity=".75"/>
         <path d="M-12-54H12" stroke="#f7dfa8" stroke-width="2.4" opacity=".8"/>
         <rect x="-2" y="-36" width="4" height="11" rx="1" fill="#221922"/>
        </g>
        <g :id="prefix+'sentry'">
          <path d="M-14 0H14L10-17Q0-23-10-17Z" fill="#67304c" stroke="#241e27" stroke-width="2"/>
          <circle cy="-23" r="8" fill="#c9976e"/>
          <path d="M-10-23L-9-31 0-38 9-31 10-23Z" fill="#6c7d89" stroke="#e9b977" stroke-width="2"/>
          <path d="M-6-21L-24-6" stroke="#bd7b46" stroke-width="5"/>
          <path d="M-3-6L-30-2M-23 7L-19-18" stroke="#181922" stroke-width="3"/>
        </g>
        <g :id="prefix+'bflag'">
          <path d="M0 0V-74" stroke="#422a1e" stroke-width="4" />
          <path d="M1-70 Q30-82 62-61 L48-51 62-36 Q32-54 1-39Z" :fill="wear==='palace'?'#702b7e':wear==='voyager'?'#007378':'#bf2236'" stroke="#ffd27f" stroke-width="1.7" />
          <path d="M26-64a10 10 0 1 0 4 14 8 8 0 0 1-4-14" fill="#ffe7b0" />
        </g>
        <g :id="prefix+'btower'">
          <path d="M-38 14V-140H38V14Z" :fill="'url(#'+prefix+'bstone)'" stroke="#5b4d3e" stroke-width="2" />
          <path d="M10-140H38V14H10" fill="#2d1f2155" />
          <path d="M-46-128V-160H-28V-146H-10V-160H10V-146H28V-160H46V-128Z" fill="#dfd0b0" stroke="#635445" stroke-width="3" />
          <path d="M-12-98V-70M14-60V-32" stroke="#362c28" stroke-width="8" />
          <circle cx="-12" cy="-84" r="3" fill="#ffae4a" />
        </g>
      </defs>

      <g :transform="camera">
      <!-- Dramatic Sunset / Kostantiniyye Sky & Mountains -->
      <rect width="1000" height="540" :fill="'url(#'+prefix+(fortTier.isIstanbul?'istSky':'bsky')+')'" />
      <circle cx="240" cy="112" r="150" :fill="'url(#'+prefix+'bsun)'" />
      <circle cx="240" cy="112" r="46" fill="#ffebb3" />
      <!-- MAGNIFICENT ISTANBUL IMPERIAL SKYLINE (Hagia Sophia Domes, Minarets, Golden Horn Chain!) -->
      <g v-if="fortTier.isIstanbul" pointer-events="none">
       <!-- Distant Imperial Domes & Towers glowing in golden dusk -->
       <g fill="#40263b" opacity=".78">
        <path d="M510 215V160Q555 112 600 160V215Z"/>
        <path d="M615 215V150Q675 88 735 150V215Z"/>
        <path d="M845 215V152Q900 100 955 152V215Z"/>
        <path d="M524 162V104L530 92 536 104V162ZM738 154V82L745 68 752 82V154ZM944 156V96L950 84 956 96V156Z"/>
       </g>
       <g fill="none" stroke="#ffd886" stroke-width="2" opacity=".52">
        <path d="M615 150Q675 88 735 150M845 152Q900 100 955 152"/>
        <path d="M675 92V74M900 102V86"/>
       </g>
       <!-- Golden Horn (Haliç) Water & Iconic Iron Chain -->
       <path d="M0 164Q220 154 445 186L1000 138V204Q640 180 390 206T0 214Z" fill="#184d6b"/>
       <path d="M18 184Q150 176 285 190T510 182" fill="none" stroke="#85d7e8" stroke-width="2.4" opacity=".55"/>
       <!-- Haliç Iron Chain buoys -->
       <path d="M290 178Q385 196 485 170" fill="none" stroke="#2d2028" stroke-width="4" stroke-dasharray="9 4"/>
       <path d="M290 178Q385 196 485 170" fill="none" stroke="#e4a95a" stroke-width="1.8" stroke-dasharray="4 9"/>
      </g>
      <g class="bclouds" fill="#ffe7c2" opacity=".24">
        <path d="M80 78q28-22 60-6q22-16 48 4q16 6 10 16H72q-8-8 8-14Z" />
        <path d="M470 52q32-24 68-6q26-16 54 5q16 6 10 16H460q-8-8 10-15Z" />
        <path d="M770 82q24-18 52-4q20-12 42 4q12 6 8 14H762q-6-8 8-14Z" />
      </g>
      <path :fill="'url(#'+prefix+'ridge)'" d="M0 105L140 175 215 135 340 190 510 78 650 154 810 56 1000 172V310H0Z" />
      <path d="M340 190L510 78 477 122 466 116 445 147 438 136Z M650 154L810 56 747 119 760 96 708 142Z" fill="#ffdfad" opacity=".52"/>
      <path d="M510 78L595 124 547 113 561 138Z" fill="#583c4a" opacity=".47"/>
      <path fill="#425151" d="M0 188Q145 108 310 188T655 158L1000 128V295H0Z" />
      <g fill="#2b3d38">
        <path v-for="i in 26" :key="i" :transform="'translate(' + i * 40 + ' ' + (205 + 11 * Math.sin(i)) + ')'" d="M-10 38Q-17 10 0-44Q17 10 10 38Z" />
      </g>

      <!-- Battlefield Ground & Siege Approach Road -->
      <ellipse cx="227" cy="200" rx="410" ry="69" opacity=".29" :fill="'url(#'+prefix+'bsun)'"/>
      <path d="M0 212Q340 228 560 212T1000 225V540H0Z" :fill="'url(#'+prefix+'bground)'" />
      <path d="M0 445Q410 385 780 290L850 338Q580 415 375 540H0" fill="#a87c4b" opacity=".55" />
      <g v-if="fenceMax" pointer-events="none">
        <ellipse cx="781" cy="343" rx="225" ry="106" fill="#265254" stroke="#573e2b" stroke-width="9"/>
        <ellipse cx="781" cy="343" rx="220" ry="101" fill="none" stroke="#aad6bd" stroke-width="3" stroke-dasharray="18 12" opacity=".45"/>
        <ellipse cx="781" cy="343" rx="208" ry="91" fill="#a0865a" stroke="#49382b" stroke-width="4"/>
        <path d="M500 313L613 293V367L500 386Z" fill="#6c462f" stroke="#482c22" stroke-width="6"/>
        <path d="M502 350L614 330" stroke="#ad8055" stroke-width="64" stroke-dasharray="11 3"/>
        <path d="M498 314L614 294M498 385L614 365" stroke="#cf995f" stroke-width="5"/>
      </g>
      <ellipse cx="785" cy="355" rx="185" ry="42" fill="#101d1d77" />

      <g opacity=".55" fill="#1a2926">
       <path v-for="i in 38" :key="i" :transform="'translate('+(i*179%990)+' '+(242+i*41%265)+') scale('+(0.5+i%4*.23)+')'" d="M-6 0l-4-8 7 6 2-11 3 10 7-4-4 7Z"/>
      </g>
      <g fill="#243239" opacity=".83">
       <path v-for="x in [12,68,130,925,975]" :key="x" :transform="'translate('+x+' 245)'" d="M-4 0V-26L-35-17-15-49-29-43-10-71-18-65 0-109 19-62 10-70 33-39 17-47 38-15 5-25V0Z"/>
      </g>
      <g pointer-events="none">
       <g v-for="n in 5" :key="'camp'+n" :transform="'translate('+(105+n*58)+' '+(225+n%2*12)+') scale('+(n%2?.72:.56)+')'">
        <ellipse rx="61" ry="10" fill="#191f23" opacity=".52"/>
        <path d="M0-48V-110" stroke="#312329" stroke-width="4"/>
        <path class="silk19" d="M0-108Q18-116 45-98L29-95 40-85Q15-95 0-88Z" :fill="wear==='voyager'?'#166289':'#ab2639'" stroke="#fdc972" stroke-width="2"/>
        <path d="M-48 0V-39L0-78 48-39V0Z" fill="#dfb680" stroke="#492e2c" stroke-width="3"/>
        <path d="M0-78L53-38H-53L0-78-25-38H25Z M-42-37H-34V0H-42Z M33-37H42V0H33Z" fill="#9b3940"/>
        <path d="M-20 0L0-36 20 0" :fill="'url(#'+prefix+'torch)'"/>
        <ellipse cy="-8" rx="42" ry="23" :fill="'url(#'+prefix+'shotLight)'" opacity=".55"/>
        <path d="M-52-37H52" stroke="#ffdf96" stroke-width="5"/>
       </g>
      </g>
      <g v-if="breach>0" pointer-events="none" :opacity="Math.min(.48,breach*.9)">
        <path v-for="n in 12" :key="'ray'+n" :transform="'translate(780 212) rotate('+(n*30+breach*20)+')'" d="M0 0L-25-209 25-209Z" fill="#ffcd78"/>
      </g>
      <g v-if="time>=0&&!breach" pointer-events="none">
       <template v-for="[i] in frame.hits" :key="'smoke'+i">
        <g v-if="positions.has(i)&&unitArch(frame.soldiers[i].type)==='cannon'&&t>.19" :transform="'translate('+(x(i)+42)+' '+(y(i)-36)+')'">
         <circle v-for="k in 5" :key="k" :cx="(t-.19)*(25+k*11)" :cy="-(t-.19)*(13+k*7)+Math.sin(k)*5" :r="3+(t-.19)*(12+k)" :opacity=".42*(1-t)" fill="#dfd2b7"/>
        </g>
       </template>
      </g>
      <!-- Province silhouettes -->
      <g v-if="coastal" pointer-events="none">
       <path d="M0 165Q224 152 425 184L1000 135V198Q662 175 400 204T0 212Z" fill="#206883"/>
       <g v-for="i in 3" :key="'galley'+i" :transform="'translate('+(85+i*130)+' '+(175+i*5)+') scale('+(.52+i*.06)+')'">
        <path d="M-60-12Q-10 1 70-13L47 6H-39Z" fill="#632f24" stroke="#f1b869" stroke-width="3"/>
        <path d="M0-63V-6M-26-29L18-58" stroke="#48291f" stroke-width="4"/>
        <path d="M2-61Q40-35 38-17H2Z" fill="#f8e5af"/><path d="M-3-55L-39-17H-4Z" fill="#9e3342"/>
        <path d="M-55 11H52M-38 16H33" stroke="#98e1d5" stroke-width="2"/>
       </g>
      </g>
      <g v-if="theatre==='fatih'||theatre==='citadel'" pointer-events="none">
       <g v-for="i in 6" :key="'rampart'+i" :transform="'translate('+(308+i*69)+' 176)'">
        <path d="M-37 1V-39H-18V-61H-7V-54H6V-61H18V-39H37V1Z" fill="#695560" stroke="#b89773" stroke-width="3"/>
        <path v-if="fortTier.isIstanbul" d="M-35-24H35M-35-10H35" stroke="#a63f35" stroke-width="4" opacity=".72"/>
        <path d="M-11-34V-19M11-34V-19" stroke="#ffdf8a" stroke-width="4"/>
        <path v-if="i%2" d="M0-58V-104L25-94 0-84" fill="#ad3347" stroke="#f1ce7f" stroke-width="2"/>
       </g>
      </g>
      <!-- REAR SIEGE ARTILLERY TIMBER BATTERY (when attacker has Balyemez / Şahi cannons!) -->
      <g v-if="!board.defending && livingArchs.has('cannon')" pointer-events="none" opacity=".88">
       <path d="M26 268L142 252L148 455L24 468Z" fill="#3a2a1e" opacity=".32"/>
       <g v-for="b in 4" :key="'gabion'+b" :transform="'translate('+(136+(b%2)*14)+' '+(268+b*46)+')'">
        <ellipse rx="13" ry="6" fill="#5e3e28" stroke="#2c1912" stroke-width="2"/>
        <path d="M-13 0V-18Q0-24 13-18V0Z" fill="#8b623b" stroke="#3c2618" stroke-width="2"/>
        <path d="M-13-10H13" stroke="#d5a66c" stroke-width="2"/>
       </g>
      </g>
      <!-- MULTI-LAYER FORTIFICATION (with Damped Impact Shake) -->
      <g :transform="'translate(' + shake + ' 0)'">
        <!-- REAR OUTER WALL (Wood Stakes Tier 0 | Stone Curtain Tier 1-3 | Theodosius Wall Tier 4) -->
        <g v-if="fenceMax>0" v-memo="[fenceRatio,level,fortTier.id]">
          <g v-for="p in rear" :key="p.i" :transform="'translate('+p.x+' '+p.y+') scale(.94 .78)'">
            <template v-if="fenceRatio>0&&p.threshold>=.99-fenceRatio">
             <template v-if="!fortTier.hasStoneOuter">
              <path :d="p.rail" stroke="#5b3725" stroke-width="8"/>
              <use :href="'#'+prefix+'stake'"/>
             </template>
             <use v-else-if="p.i%2===0" :href="'#'+prefix+(fortTier.isIstanbul?'theoWallSeg':'stoneWallSeg')"/>
            </template>
          </g>
        </g>
        <!-- REAR 2ND INNER STONE WALL (Tier 2, 3, 4!) -->
        <g v-if="wall2Max>0" v-memo="[wall2Ratio,fortTier.id]">
          <g v-for="p in rear2" :key="'r2'+p.i" :transform="'translate('+p.x+' '+p.y+') scale(.96 .85)'">
            <use v-if="wall2Ratio>0&&p.threshold>=.99-wall2Ratio&&p.i%2===0" :href="'#'+prefix+'innerWallSeg'"/>
          </g>
        </g>
        <Stronghold
          :flag43="board.defending?board.flag43:undefined"
          :level="level"
          :fort-tier="fortTier.id"
          :istanbul="fortTier.isIstanbul"
          :theme="board.defending?wear:fortTier.isIstanbul?'palace':coastal?'voyager':'classic'"
          transform="translate(785 348)"
          :health="breach ? .18 : visibleHp[0]/board.max[0]"
          :breach="breach"
          :left="(visibleHp[1]||0)>0&&breach<.17"
          :right="(visibleHp[2]||0)>0&&breach<.22"
          :flank-left="(visibleHp[3]??1)>0&&breach<.15"
          :flank-right="(visibleHp[4]??1)>0&&breach<.19"
        />
        <Rampart47 v-if="visibleHp[0]&&!breach" transform="translate(785 348)" :health="visibleHp[0]/board.max[0]" :progress="t" :playing="time>=0" :shooting="firing.has(0)||firing.has(3)||firing.has(4)" :friendly="!!board.defending" :muskets="!!hasMuskets"/>
        <g v-if="visibleHp[0]&&!breach" pointer-events="none">
          <g v-for="(hp, k) in visibleHp" :key="'mark'+k">
            <use v-if="hp&&hp<(board.max[k]||1)*.75&&tx[k]" :href="'#'+prefix+'strikeMark'" :transform="'translate('+(tx[k]+(k===0?-46:6))+' '+(ty[k]+(k===0?51:86))+') scale(.73)'"/>
          </g>
          <g v-if="hasArtillery&&(level>=4||firing.has(0))" transform="translate(785 176)">
            <path d="M-21-14H21L26 10H-25Z" fill="#2b1925" stroke="#e1ac71" stroke-width="3"/>
            <g :transform="'translate('+(firing.has(0)?recoil*12:0)+' 0)'">
             <path d="M8-8L-39-15V-1L8 8Z" fill="#443039" stroke="#eaa75e" stroke-width="3"/>
             <path d="M-38-16V0M-28-14V0" stroke="#bb7e43" stroke-width="5"/>
            </g>
            <circle v-if="recoil&&firing.has(0)" cx="-42" cy="-8" r="48" :fill="'url(#'+prefix+'shotLight)'" :opacity="recoil"/>
          </g>
          <g v-if="akin">
           <g v-for="k in [3,4,5]" :key="'inner'+k" :transform="'translate('+gunPorts[k].x+' '+gunPorts[k].y+')'">
            <g v-if="firing.has(k)&&recoil>0" :opacity="recoil" pointer-events="none">
             <circle :r="k===5?55:24" :fill="'url(#'+prefix+'shotLight)'"/>
             <path d="M0-6L-22-13 -16-5 -47 0 -18 4 -28 14 0 5Z" fill="#ffdc80"/>
             <circle v-for="i in 3" :key="i" :cx="-12-i*10*(1-recoil)" :cy="-10-i*8*(1-recoil)" :r="i*4" fill="#c8c6bc" opacity=".45"/>
            </g>
            <g v-if="k===5&&hasArtillery">
             <path d="M19 9V-3Q41-29 65-3V9Z" fill="#2c1f2c" stroke="#f3c881" stroke-width="3"/>
             <path d="M12 5H69L61 14H23Z" fill="#925333" stroke="#43282a" stroke-width="3"/>
             <g :transform="'translate('+(firing.has(k)?recoil*11:0)+' 0)'">
              <path d="M0-6L49-11Q60-8 55 2L0 6Z" fill="#835332" stroke="#381e29" stroke-width="3"/>
              <path d="M0-4L48-8M5-8V8M13-7V7M39-11V4" stroke="#ffd87e" stroke-width="3.5"/>
              <ellipse rx="4" ry="8" fill="#181625" stroke="#e19443" stroke-width="2"/>
             </g>
            </g>
            <g v-else-if="k!==5&&hasMuskets">
             <path d="M11 12V-11Q32-33 51-11V12Z" fill="#221c29" stroke="#cf9657" stroke-width="3"/>
             <g :transform="'translate('+(firing.has(k)?recoil*6:0)+' 0)'">
              <path d="M25 13L27-4H39L44 13Z" fill="#b73435" stroke="#f9c05f" stroke-width="2"/>
              <circle cx="31" cy="-7" r="6" fill="#f3ba7b"/>
              <path d="M24-9L25-16 38-21 39-8Z" fill="#fff5ce" stroke="#933632" stroke-width="2"/>
              <path d="M0 0L36 2" stroke="#261c29" stroke-width="5"/>
              <path d="M0-1L25 0" stroke="#d6d8df" stroke-width="2"/>
              <path d="M33 5L23 7 17 1" fill="none" stroke="#dfa262" stroke-width="4"/>
             </g>
             <path d="M9 9H54L47 18H15Z" fill="#805137" stroke="#37272b" stroke-width="2"/>
             <path d="M10 9H54" stroke="#f6ca86" stroke-width="3"/>
            </g>
            <g v-if="time>=0&&firing.has(k)&&t>.16&&t<.86" :transform="k===5?'scale(1.6)':'scale(1)'">
             <g v-if="t<.47" :opacity="Math.min(1,recoil*1.8)">
              <circle r="32" :fill="'url(#'+prefix+'shotLight)'"/>
              <path d="M4 0L-17-11-11-3-32-1-13 3-20 10Z" fill="#fff4aa"/>
             </g>
             <g fill="#e3ddd1" :opacity="Math.max(0,.86-t)">
              <circle :cx="-34*t" :cy="-16*t" :r="3+12*t"/>
              <circle :cx="-45*t" :cy="-31*t" :r="2+10*t"/>
             </g>
            </g>
           </g>
          </g>
          <!-- MAIN & EXTRA BASTION TOWER SENTRIES & HP BARS (supports 2 or 4 towers!) -->
          <g v-for="k in towerIndices" :key="'watch'+k" :transform="'translate('+tx[k]+' '+(k===1?248:k===2?264:k===3?274:282)+')'">
           <template v-if="visibleHp[k]">
            <use :href="'#'+prefix+'sentry'" :transform="'translate('+(firing.has(k===3?6:k===4?7:k)?recoil*7:0)+' -7) rotate('+(firing.has(k===3?6:k===4?7:k)?recoil*12:0)+') scale('+(k>2?.86:1)+')'"/>
            <circle v-if="recoil&&firing.has(k===3?6:k===4?7:k)" cx="-28" cy="-10" r="36" :fill="'url(#'+prefix+'shotLight)'" :opacity="recoil"/>
            <path d="M-24 0H24L18 13H-18Z" fill="#785136" stroke="#41272b" stroke-width="3"/>
            <path d="M-24-2H24" stroke="#f6cf92" stroke-width="3.6"/>
            <rect x="-24" y="-56" width="48" height="7" rx="3.5" fill="#1b1e25"/>
            <rect x="-23" y="-55" :width="46*visibleHp[k]/Math.max(board.max[k]||1,1)" height="5" rx="2.5" :fill="k>2?'#ffbf6b':'#ffa758'"/>
            <path v-if="time>=0&&t>.15&&t<.4&&frame.shots.some(h=>h[0]===(k===3?6:k===4?7:k))" d="M-19-9L-45-25-37-11-58-8-27-4Z" fill="#ffd58d" :opacity="(.4-t)*4"/>
           </template>
          </g>
        </g>

        <!-- FRONT 2ND INNER STONE WALL (Tier 2-4!) -->
        <g v-if="wall2Max>0" pointer-events="none" v-memo="[wall2Ratio,fortTier.id]">
          <g v-for="p in near2" :key="'n2'+p.i" :transform="'translate('+p.x+' '+p.y+')'">
            <template v-if="wall2Ratio>0&&p.threshold>=.99-wall2Ratio">
              <use v-if="p.i%2===0" :href="'#'+prefix+'innerWallSeg'"/>
            </template>
            <path v-else-if="p.i%2===0" d="M-12 3L-5-11 6-7 13 3Z" fill="#8b7462" stroke="#463532" stroke-width="1.8"/>
          </g>
          <!-- Inner Stone Gatehouse -->
          <g v-if="visibleWall2>0" transform="translate(620 342)">
            <path d="M-18 24V-56H18V24Z" :fill="'url(#'+prefix+'bstone)'" stroke="#3c292b" stroke-width="2.5"/>
            <path d="M-22-56V-68H-10V-60H0V-68H10V-60H22V-56Z" fill="#e5d0aa" stroke="#513c35" stroke-width="2"/>
            <path d="M-10 24V-20Q0-34 10-20V24Z" fill="#1e1722" stroke="#c8955a" stroke-width="2.4"/>
            <path d="M-10-8H10M-10 6H10M0-24V24" stroke="#5c4033" stroke-width="2.4"/>
            <path v-if="wall2Ratio<.65" d="M-14-40L2-20-6-4 12 10" fill="none" stroke="#2c1d22" stroke-width="3"/>
          </g>
        </g>

        <!-- FRONT OUTER WALL (Wooden Palisade Tier 0 | Stone Curtain Wall Tier 1-3 | Theodosius Wall Tier 4) -->
        <g v-if="fenceMax>0" pointer-events="none" v-memo="[fenceRatio,level,fortTier.id]">
          <g v-for="p in near" :key="'post'+p.i" :transform="'translate('+p.x+' '+p.y+')'">
           <template v-if="fenceRatio>0&&p.threshold>=.99-fenceRatio">
            <template v-if="!fortTier.hasStoneOuter">
             <path :d="p.rail" stroke="#512c20" stroke-width="8"/>
             <path :d="p.rail" stroke="#af7f56" stroke-width="4"/>
             <use :href="'#'+prefix+'stake'" :transform="'scale(1 '+(p.i%5?.85:1.12)+')'"/>
             <path v-if="level>=3&&p.i%4===0" d="M-6-39L0-57 6-39Z" fill="#b9ced0" stroke="#4f4b4b"/>
            </template>
            <use v-else-if="p.i%2===0" :href="'#'+prefix+(fortTier.isIstanbul?'theoWallSeg':'stoneWallSeg')"/>
           </template>
           <path v-else-if="!fortTier.hasStoneOuter" d="M-11 2L11-5 4-8-6-4-2-14-12-6Z" fill="#86502c" stroke="#532e1e" stroke-width="2"/>
           <path v-else-if="p.i%2===0" d="M-13 3L-6-10 5-12 14 2Z" fill="#9e8770" stroke="#4d3b32" stroke-width="1.8"/>
          </g>
          <!-- Outer Gatehouse (Oak Gate for Tier 0 | Armored Stone Arch Gate for Tier 1-4!) -->
          <g v-if="visibleFence>0" transform="translate(575 338)">
           <template v-if="!fortTier.hasStoneOuter">
            <path d="M-10 34V-68H10V34Z" :fill="'url(#'+prefix+'oak)'" stroke="#412317" stroke-width="3"/>
            <path d="M-18-69H18L0-87Z" fill="#584758" stroke="#efd392" stroke-width="2"/>
            <path d="M-9-44L-32-53M-9-14L-32-23M-9 15L-32 7" stroke="#7d4b30" stroke-width="7"/>
            <path d="M-5-64H6V-23L0-16-5-23Z" fill="#a4322f" stroke="#ffbe70" stroke-width="2"/>
           </template>
           <template v-else>
            <path d="M-19 32V-58H19V32Z" :fill="'url(#'+prefix+'bstone)'" stroke="#47332d" stroke-width="2.8"/>
            <path v-if="fortTier.isIstanbul" d="M-18-38H18M-18-16H18" stroke="#a63c32" stroke-width="5" opacity=".82"/>
            <path d="M-24-58V-72H-11V-63H0V-72H11V-63H24V-58Z" fill="#e8d4af" stroke="#533d34" stroke-width="2"/>
            <path d="M-11 32V-16Q0-31 11-16V32Z" fill="#211824" :stroke="fortTier.isIstanbul?'#ffd573':'#b88854'" stroke-width="2.6"/>
            <path d="M-11-4H11M-11 10H11M-4-20V32M4-20V32" stroke="#5a4542" stroke-width="2.2"/>
            <path v-if="fenceRatio<.65" d="M-15-42L3-22-7-4 13 14" fill="none" stroke="#2c1d22" stroke-width="3"/>
           </template>
          </g>
        </g>

        <!-- VICTORY RUINS & RADIANT BANNER -->
        <g v-if="breach">
          <rect v-for="n in 28" :key="n" :transform="stone(n)" x="-9" y="-6" width="18" height="12" rx="2" :fill="['#d7b382','#a67a5c','#856050'][n%3]" stroke="#553d32"/>
          <circle v-for="n in 16" :key="'cloud'+n" :cx="785+(n%2?1:-1)*(46+n*5+breach*64)" :cy="347-n%5*6-breach*48" :r="(9+n%5*5)*(1+breach)" fill="#e3c398" :opacity="Math.max(0, .55-breach*.88)"/>
          <g v-if="breach>.54" :transform="'translate(785 '+(207-68*Math.min(1,(breach-.54)*3))+') scale(.9)'"><use :href="'#'+prefix+'bflag'"/></g>
        </g>
        <g v-else-if="!visibleHp[0]">
          <g v-if="board.defending?status==='lost':status==='won'" class="victory-rays" transform="translate(785 230)">
            <path v-for="r in 10" :key="r" :transform="'rotate(' + r * 36 + ')'" d="M-7 0L0-150L7 0Z" fill="#ffe89e" opacity=".26" />
          </g>
          <path d="M694 352L710 274 734 282 750 232 778 248 806 208 836 256 856 242 878 352Z" :fill="'url(#'+prefix+'bstone)'" stroke="#685340" stroke-width="4" />
          <g v-if="board.defending?status==='lost':status==='won'" class="victory"><use :href="'#'+prefix+'bflag'" transform="translate(782 256) scale(1.8)" /></g>
        </g>

        <!-- FIRE, EMBERS & SMOKE ON DAMAGED STRUCTURES (visible below 80% HP for dramatic siege feel!) -->
        <g v-for="(hp, k) in visibleHp" :key="'sm' + k">
          <g v-if="hp < board.max[k] * 0.80" :transform="'translate(' + tx[k] + ' ' + (hp ? ty[k] : 335) + ')'">
            <path v-if="hp" class="ember" d="M-16 4Q-24-10-7-32L-3-14Q10-20 9-42Q34-10 16 4Z" fill="#f58231" />
            <circle v-for="i in 6" :key="i" class="smoke8" :cx="(i % 3 - 1) * 16" cy="-16" :r="9 + i * 2.2" fill="#2c2626" :style="{ animationDelay: -i * 0.42 + 's' }" />
            <circle v-for="e in 4" :key="'sp'+e" class="ember" :cx="(e - 2) * 12" :cy="-18 - e * 7" r="2.6" fill="#ffe285" />
          </g>
        </g>
      </g>

      <!-- Orders issued from the battlements -->
      <g v-if="board.defending&&isPlaying&&!breach" pointer-events="none">
        <g v-if="activeOrder===2" :opacity="Math.sin(t*Math.PI)">
          <path d="M641 323V224Q780 145 930 224V323Q783 392 641 323Z" fill="#4deab9" fill-opacity=".28" stroke="#bdffdc" stroke-width="4"/>
          <path v-for="n in 5" :key="n" :transform="'translate('+(632+n*50)+' '+(354-t*100-n%2*39)+')'" d="M-12 0H12M0-12V12" stroke="#c8ffda" stroke-width="7"/>
        </g>
        <g v-if="activeOrder===0&&t>.14">
         <path v-for="n in 6" :key="n" :opacity="1-flight*.73" :d="'M'+(657+n*5)+' 244Q'+(543+n*13)+' 197 '+(489+n*10)+' '+(232+flight*142)" fill="none" stroke="#ff9038" :stroke-width="3+n%3"/>
         <ellipse cx="526" cy="374" :rx="flight*52" :ry="flight*21" fill="#ed6d29" :opacity="(1-t)*flight"/>
        </g>
      </g>
      <!-- FLOATING DAMAGE & MULTI-LAYER BREACH CALLOUTS -->
      <g v-if="!breach && time >= 0 && flight === 1">
        <g v-if="prevFence > visibleFence">
          <text :x="tx[6]" :y="ty[6] - 20 - (t - 0.82) * 170" text-anchor="middle" fill="#ffd97d" stroke="#472318" stroke-width="4.5" paint-order="stroke" font-size="25" font-weight="900">−{{ prevFence - visibleFence }}</text>
          <text v-if="visibleFence === 0" :x="tx[6]" :y="ty[6] - 58 - (t - 0.82) * 130" text-anchor="middle" fill="#ffbe6b" stroke="#2c140e" stroke-width="4" paint-order="stroke" font-size="19" font-weight="900">{{ fortTier.hasStoneOuter ? translateText(fortTier.outerLabel).toUpperCase() + L(' YIKILDI!',' BREACHED!') : L('ÇİT YIKILDI!','PALISADE BREACHED!') }}</text>
        </g>
        <g v-if="prevWall2 > visibleWall2">
          <text :x="tx[5]" :y="ty[5] - 20 - (t - 0.82) * 175" text-anchor="middle" fill="#ffd282" stroke="#472016" stroke-width="4.5" paint-order="stroke" font-size="26" font-weight="900">−{{ prevWall2 - visibleWall2 }}</text>
          <text v-if="visibleWall2 === 0" :x="tx[5]" :y="ty[5] - 60 - (t - 0.82) * 135" text-anchor="middle" fill="#ff9e66" stroke="#2c110e" stroke-width="4.2" paint-order="stroke" font-size="19" font-weight="900">{{ L('2. SURDA GEDİK AÇILDI!','INNER WALL BREACHED!') }}</text>
        </g>
        <g v-for="(hp, k) in visibleHp" :key="'dm' + k">
          <template v-if="(prev.hp[k] || 0) > hp">
            <text
              :x="tx[k]"
              :y="ty[k] - 18 - (t - 0.82) * 185"
              text-anchor="middle"
              :fill="(prev.hp[k] || 0) - hp >= 45 ? '#fff3a0' : '#ffe694'"
              stroke="#4c231c"
              stroke-width="4.5"
              paint-order="stroke"
              :font-size="(prev.hp[k] || 0) - hp >= 45 ? 31 : 26"
              font-weight="900"
            >{{ (prev.hp[k] || 0) - hp >= 45 ? L('KRİTİK −','CRIT −') : '−' }}{{ (prev.hp[k] || 0) - hp }}</text>
          </template>
          <text v-if="k > 0 && (prev.hp[k] || 0) > 0 && hp === 0" :x="tx[k]" :y="ty[k] - 54 - (t - 0.82) * 130" text-anchor="middle" fill="#ff9c7a" stroke="#2e1313" stroke-width="4" paint-order="stroke" font-size="17" font-weight="900">{{ k > 2 ? L('TABYA KULESİ ÇÖKTÜ!','BASTION FELL!') : L('KULE YIKILDI!','TOWER DESTROYED!') }}</text>
        </g>
      </g>

      <!-- PERSISTENT SCORCH CRATERS FROM SIEGE IMPACTS -->
      <g v-if="waveNumber && waveNumber > 0" pointer-events="none" opacity=".52">
        <g v-for="c in Math.min(6, waveNumber * 2)" :key="'cr' + c" :transform="'translate(' + (595 + (c * 43) % 210) + ' ' + (346 + (c * 29) % 58) + ')'">
          <ellipse rx="18" ry="6" fill="#171110" />
          <ellipse rx="10" ry="3.2" fill="#ff7c38" opacity=".45" />
        </g>
      </g>

      <!-- ATTACKING OTTOMAN ARMY -->
      <g v-if="board.flag43&&!board.defending" transform="translate(53 191)">
        <path d="M0-58V94M-39-42H39" stroke="#522d29" stroke-width="6"/>
        <path d="M-2-58V94M-39-43H39" stroke="#f1be61" stroke-width="2"/>
        <path d="M0-73L7-58 0-49-7-58Z" fill="#ffdf86" stroke="#783920"/>
        <Crest43 :id="board.flag43"/>
      </g>
      <use v-else :href="'#'+prefix+'bflag'" x="26" y="246" />
      <g v-for="{s,i,px,py,scale,alpha,walking} in formation" :key="i" :opacity="alpha" :transform="'translate('+px+' '+py+') scale('+scale+')'">
        <template v-if="s.hp || (!breach && time>=0 && prev.soldiers[i]?.hp)">
          <ellipse v-if="aura&&time>=0" rx="24" ry="8" :fill="aura==='dawn'?'#ffbc45':'#75ffe0'" opacity=".45"/>
          <g v-if="time>=0&&!breach&&pos(i,frame)>pos(i,prev)">
           <ellipse v-for="n in 5" :key="n" :cx="-9-((t+n*.2)%1)*54" :cy="4-((t+n*.2)%1)**2*22" :rx="3+((t+n*.2)%1)*12" :ry="2+((t+n*.2)%1)*8" fill="#e2be87" :opacity="(1-(t+n*.2)%1)*(unitArch(s.type)==='cavalry'?.66:.32)"/>
          </g>
          <path v-if="time>=0&&!breach&&s.hp&&i%3===0&&t>.52&&t<.9&&frame.hits.some(h=>h[0]===i)&&['infantry','cavalry','sapper'].includes(unitArch(s.type))"
           :d="unitArch(s.type)==='cavalry'?'M-13-90Q72-116 70-30Q48-75-13-90':'M-12-74Q65-107 61-24Q44-72-12-74'" fill="#fff2b2" :opacity="Math.sin((t-.52)/.38*Math.PI)*.64"/>
          <FieldUnit :kind="s.type" :archetype="unitArch(s.type)" :tier="unitTier(s.type)" :id="i" :moving="walking||time>=0&&pos(i,frame)!==pos(i,prev)&&t<.88"
            :travel="px" :progress="t" :strike="time>=0&&frame.hits.some(h=>h[0]===i)"
            :hit="time>=0&&(!s.hp||frame.shots.some(h=>h[1]===i))" :fallen="!s.hp" :shielded="activeOrder===2"/>
          <g v-if="time>=0&&!breach&&t>.72&&t<.97&&i%3===0&&frame.shots.some(h=>h[1]===i)" :transform="'translate(0 '+(unitHpY(s.type)-6-(t-.72)*66)+')'" :opacity="1-(t-.72)*3">
           <text text-anchor="middle" fill="#ffe6a4" stroke="#3a1f2b" stroke-width="3" paint-order="stroke" font-size="16" font-weight="bold">−{{Math.max(0,(prev.soldiers[i]?.hp||0)-s.hp)}}</text>
          </g>
          <g v-if="alive(i)&&!breach" :transform="'translate(-18 '+unitHpY(s.type)+')'">
            <rect width="36" height="4" rx="2" fill="#172127"/>
            <rect class="hp-fill" :width="36*Math.min(1,alive(i)/(types[s.type]?.hp||100))" height="4" rx="2" :fill="alive(i)<(types[s.type]?.hp||100)*.35?'#fa7854':'#81eabb'"/>
          </g>
        </template>
        <!-- Fallen battle marker so casualties stay visible on the field -->
        <g v-else-if="!breach && !s.hp" opacity=".38">
          <ellipse rx="14" ry="4" fill="#0d1317"/>
          <path d="M-9-2L9-5M-4-7L6-1" stroke="#b98a5a" stroke-width="2.5" stroke-linecap="round"/>
          <circle cx="2" cy="-3" r="5" fill="#5e2a28" stroke="#d4a964" stroke-width="1.2"/>
        </g>
      </g>
      <g v-for="r in riders" :key="'sortie'+r.i" :transform="'translate('+r.x+' '+r.y+') scale('+(-r.size)+' '+r.size+')'">
       <FieldUnit :kind="2" :id="r.i+33" :moving="!r.attack" :hit="false" :strike="r.attack" :progress="t" :travel="r.x" :fallen="false" enemy/>
       <path d="M-11-96H11L0-82Z" fill="#ff6758" stroke="#5d1f1a" stroke-width="2"/>
      </g>
      <g v-if="!breach && time>=0 && flight===1" pointer-events="none">
        <template v-for="[i,k] in frame.hits" :key="'spark'+i">
          <path v-if="positions.has(i)&&['infantry','cavalry'].includes(unitArch(frame.soldiers[i].type))" :transform="'translate('+(x(i)+32)+' '+(y(i)-32)+')'" d="M0 0l10-15M1 1l17-4M2 4l11 6" stroke="#ffdf90" stroke-width="3" :opacity="(1-t)*5"/>
        </template>
      </g>

      <g v-if="isPlaying&&flight===1&&loss41" pointer-events="none" :transform="'translate(765 '+(110-160*(t-.8))+')'" :opacity="Math.min(1,6*(1-t))">
       <path d="M-108-31H108L90 10H-90Z" fill="#48211f" stroke="#eab45a" stroke-width="2"/>
       <text text-anchor="middle" fill="#fff2b5" font-size="24" font-weight="bold">−{{loss41}} {{translateText(prev.fence?fortTier.outerLabel:prev.wall2?fortTier.innerLabel:prev.hp.slice(1).some(h=>h>0)?fortTier.towerLabel:'Kale')}}</text>
      </g>
      <!-- PROJECTILES, TRAILS & SHOCKWAVE EXPLOSIONS (Enhanced Long-Range Artillery & Şahi Barrage!) -->
      <g v-for="(b, i) in traces" :key="'b' + i">
        <g v-if="b.big&&b.friendly&&flight>0&&flight<.34" :transform="'translate('+b.x+' '+b.y+') rotate(-34) scale('+(b.sahi?1.55:1.15)+')'" :opacity="1-flight/.34">
         <circle r="54" :fill="b.sahi?'#ff5e1f':'#ff9a30'" opacity=".38"/>
         <path d="M0 0L38-26 30-10 92 0 34 9 46 27Z" :fill="b.sahi?'#ff7324':'#ffad41'"/>
         <path d="M0 0L28-9 68 0 24 10Z" fill="#fff9ce"/>
        </g>
        <g v-if="b.big&&flight>0&&flight<1" :opacity=".78*(1-flight)">
          <circle v-for="j in (b.sahi?7:5)" :key="j" :cx="b.x+(b.friendly?1:-1)*(j*10+18*flight)" :cy="b.y-j*7-flight*(26+j*7)" :r="(b.sahi?6:4)+(7-j)*flight*(b.sahi?5:4)" :fill="j%2?'#44394c':'#e5d5bc'"/>
        </g>
        <template v-if="flight>0&&flight<1">
          <path v-if="b.big" :d="b.trail" fill="none" :stroke="b.color" :stroke-width="b.sahi?20:14" stroke-linecap="round" opacity=".32"/>
          <path :d="b.trail" fill="none" :stroke="b.color" :stroke-width="b.sahi?10:b.big?7:3" stroke-linecap="round"/>
          <path v-if="b.big" :d="b.trail" fill="none" stroke="#fffbdb" :stroke-width="b.sahi?4.2:2.8"/>
          <circle :cx="b.cx" :cy="b.cy" :r="b.sahi?12:b.big?9:4" :fill="b.sahi?'#341818':b.big?'#222634':'#fff8c6'" :stroke="b.color" :stroke-width="b.sahi?3.2:2"/>
        </template>
        <g v-if="flight === 1" :transform="'translate(' + b.a + ' ' + b.b + ')'">
          <g v-if="b.big" :opacity="Math.max(0,(1-t)*4.2)">
           <path v-for="j in (b.sahi?8:6)" :key="j" :transform="'rotate('+(j*(b.sahi?45:60)+i*17)+') scale('+(t-.8)*(b.sahi?8.2:6)+')'" d="M-12 3L-20-29-9-23 1-76 7-27 14-34 11 2Z" :fill="b.sahi?'#ff5e24':'#ff8839'" stroke="#ffe98f" stroke-width="2"/>
          </g>
          <circle v-if="b.big" :r="b.sahi?108:76" :fill="'url(#'+prefix+'shotLight)'" :opacity="Math.min(1,(1-t)*6)"/>
          <circle :r="Math.max(0, (t - 0.82) * (b.sahi ? 390 : b.big ? 290 : 125))" fill="none" :stroke="b.sahi ? '#ff9d47' : b.big ? '#ffd270' : '#ffeba8'" :stroke-width="b.sahi ? 4.5 : 3.2" :opacity="Math.max(0, (1 - t) * 5.2)" />
          <path v-for="n in (b.sahi?12:8)" :key="n" :transform="'rotate(' + (n * (b.sahi?30:45) + i * 19) + ') translate(0 ' + (t - 0.82) * (b.sahi ? 420 : b.big ? 330 : 170) + ')'" d="M0 0V11" stroke="#ffc55d" stroke-width="3.6" stroke-linecap="round" />
          <!-- Flying Masonry Stone Blocks on Artillery / Sapper Impacts -->
          <rect v-if="b.big" v-for="d in (b.sahi?9:5)" :key="'deb' + d" :transform="'rotate(' + (d * (b.sahi?40:72) + i * 31) + ') translate(' + (t - 0.82) * (b.sahi?280:200) + ' ' + (t - 0.82) * (b.sahi?135:95) + ')'" :width="b.sahi?10:7" :height="b.sahi?7:5" fill="#cbb696" stroke="#4f392c" stroke-width="1" :opacity="Math.max(0, (1 - t) * 5)" />
        </g>
        <circle v-if="flight === 1 && !breach && t < 0.97" :cx="b.a" :cy="b.b" :r="Math.max(0, (t - 0.82) * (b.sahi ? 300 : b.big ? 220 : 95))" fill="#ffb648" :opacity="Math.max(0, (1 - t) * 4.5)" />
      </g>

      <g v-if="visibleHp[0]&&visibleHp[0]<board.max[0]*.45&&!breach">
        <g v-for="j in [1,2,3,4]" :key="j" :transform="'translate('+(785+(j%2?1:-1)*(34+7*j))+' '+(225+j*5)+')'">
          <circle r="44" :fill="'url(#'+prefix+'shotLight)'" opacity=".63"/>
          <path :transform="'scale(1 '+(.93+.22*Math.sin(t*27+j))+')'" d="M0 5Q-18 0-10-23L-6-12Q1-29-5-40Q12-24 8-10L13-17Q16 1 0 5" fill="#ef5e22"/>
          <path d="M0 4Q-9-2 1-20Q11-2 0 4" fill="#fff6a3"/>
          <circle v-for="k in 3" :key="k" :cx="(t*32+k*13)%26" :cy="-15-(k*17+t*60)%60" r="2" fill="#ffd973"/>
        </g>
      </g>
      <!-- RUBBLE PILES FOR ALL DESTROYED MAIN & EXTRA BASTION TOWERS -->
      <g v-for="k in towerIndices" :key="'rubble'+k" pointer-events="none">
        <g v-if="!visibleHp[k]" :transform="'translate('+tx[k]+' '+(k>2?352:345)+')'">
          <path v-for="n in 13" :key="n" :transform="'translate('+(n*37%99-49)+' '+(n*13%24-12)+') rotate('+n*32+')'" d="M-12-6L6-9 14 3 8 8H-10Z" :fill="n%2?'#957563':'#d2a271'" stroke="#523839" stroke-width="2"/>
          <g v-if="time>=0&&(turn?.before.hp[k]||0)>0" class="collapse19">
           <circle v-for="n in 8" :key="n" :cx="n*21-92" :cy="-18-n%3*14" :r="14+n*3" fill="#d8b68d"/>
          </g>
        </g>
      </g>
      <g v-if="!breach&&visibleHp[0]<board.max[0]*.55" pointer-events="none" opacity=".4">
       <ellipse v-for="n in 4" :key="'smoke44'+n" :cx="727+n*24+(time>=0?t*11:0)" :cy="235-n*22-(time>=0?t*20:0)" :rx="13+n*3" :ry="19+n*5" fill="#362d3c"/>
      </g>
      <g v-if="board.naval46" pointer-events="none">
       <path d="M0 437Q152 410 330 442L380 540H0Z" fill="#245e71" stroke="#63a5ac" stroke-width="3"/>
       <path d="M7 465Q87 447 182 470T354 476M8 499Q121 485 224 507" fill="none" stroke="#9acdc8" stroke-width="2" opacity=".5"/>
       <Ship45 :kind="board.naval46.kind" :hp="board.naval46.hull/100" transform="translate(132 482) scale(.69)"/>
       <Ship45 :kind="board.naval46.kind" :hp="board.naval46.hull/100" transform="translate(288 492) scale(.52)"/>
       <g v-if="tick===0&&board.navalWave46===round&&t>.15&&t<.99">
        <g v-for="(gun,i) in [[112,459],[277,476]]" :key="i">
         <circle :cx="gun[0]" :cy="gun[1]" r="26" :fill="'url(#'+prefix+'shotLight)'" :opacity="Math.max(0,1-flight*4)"/>
         <path :d="'M'+gun.join(' ')+' Q'+(390+i*115)+' '+(40+i*70)+' '+batteryAim.x+' '+batteryAim.y" fill="none" stroke="#ffe79e" stroke-width="5" stroke-linecap="round" pathLength="1000" stroke-dasharray="65 1100" :stroke-dashoffset="65-flight*1065"/>
        </g>
        <g v-if="flight===1" :transform="'translate('+batteryAim.x+' '+batteryAim.y+')'">
         <circle :r="35+(t-.8)*135" :fill="'url(#'+prefix+'shotLight)'"/>
         <text :y="-25-(t-.8)*105" font-size="25" font-weight="bold" text-anchor="middle" fill="#ffe0a4" stroke="#452c30" stroke-width="3" paint-order="stroke">−{{board.navalDamage46}}</text>
        </g>
       </g>
      </g>
      <g v-if="board.defending&&activeOrder===0&&time>=0&&t>.25&&t<.9" pointer-events="none">
       <g v-for="n in 3" :key="'oil46'+n">
        <path :d="'M'+(718+n*20)+' 233Q'+(680+n*22)+' 280 '+(637+n*21)+' '+(275+(t-.25)*165)" fill="none" stroke="#c7521d" :stroke-width="10-n" stroke-linecap="round" opacity=".9"/>
        <path :d="'M'+(718+n*20)+' 233Q'+(680+n*22)+' 280 '+(637+n*21)+' '+(275+(t-.25)*165)" fill="none" stroke="#ffd25a" :stroke-width="4" opacity=".9"/>
        <ellipse :cx="637+n*21" :cy="275+(t-.25)*165" :rx="10+(t-.25)*26" ry="6" fill="#ff9e38" opacity=".82"/>
        <circle :cx="631+n*21" :cy="277+(t-.25)*165" :r="4+(t-.25)*8" fill="#fff2a8" opacity=".85"/>
       </g>
      </g>
      <!-- WALL REPAIR GOLDEN SHIMMER (Defense Order 2: Sur Onar) -->
      <g v-if="board.defending&&activeOrder===2&&time>=0&&t<.85" pointer-events="none" :opacity="Math.sin(t*Math.PI)*.78">
       <ellipse cx="782" cy="315" rx="195" ry="96" fill="none" stroke="#85f5c6" stroke-width="6" stroke-dasharray="16 10"/>
       <circle v-for="s in 8" :key="'rep'+s" :cx="640+s*40" :cy="285-(t*55)+(s%3)*24" r="4.5" fill="#baffdf"/>
      </g>
      <!-- SHIELD WALL GOLDEN AURA (Attack Order 2: Kalkan Düzeni) -->
      <g v-if="!board.defending&&activeOrder===2&&time>=0&&t<.92" pointer-events="none" :opacity="Math.sin(t*Math.PI)*.52">
       <path d="M510 215Q548 310 510 420" fill="none" stroke="#8bf5d4" stroke-width="10" stroke-linecap="round"/>
       <path d="M518 220Q554 310 518 415" fill="none" stroke="#fff6cf" stroke-width="3" stroke-linecap="round"/>
      </g>
      <!-- COUNTER-TACTIC VICTORY SHOCKWAVE RING -->
      <g v-if="board.tactic_feedback?.verdict==='counter'&&time>=0&&t<.75" pointer-events="none" :opacity="(1-t/.75)*.75">
       <circle :cx="board.defending?640:760" cy="275" :r="30+t*260" fill="none" stroke="#ffe182" stroke-width="5"/>
      </g>
      <g v-if="breach>.08" pointer-events="none">
       <g v-for="n in 18" :key="'masonry47'+n" :transform="'translate('+(785+(n%2?1:-1)*(42+n*4+Math.min(1,breach*3)*n*2))+' '+(343+Math.sin(n*2)*11+Math.min(1,breach*3)*n%9)+') rotate('+(n*37+breach*30)+')'">
        <path d="M-13-6L7-9 15 0 9 8-10 6Z" fill="#bd9974" stroke="#5d4241" stroke-width="2"/>
        <path d="M-11-5L6-7 11-1H-5Z" fill="#edcd99" opacity=".7"/>
       </g>
      </g>
      </g>
      <g v-if="istanbulBanner&&!breach" transform="translate(500 84)" pointer-events="none">
       <rect x="-176" y="-17" width="352" height="30" rx="15" fill="rgba(54,14,24,.84)" stroke="#f6c665" stroke-width="1.8"/>
       <text text-anchor="middle" y="3" fill="#ffe7a6" font-size="13.5" font-weight="900" letter-spacing="1.4">👑 {{ translateText(istanbulBanner) }} 👑</text>
      </g>
      <g v-if="breach && !reportVisible" transform="translate(255 72)">
       <rect x="-174" y="-30" width="348" height="49" rx="12" fill="#072734" stroke="#d9ad61"/>
       <text text-anchor="middle" fill="#ffe3a2" font-size="22" font-weight="bold">{{breach<.32?L('Surlar yıkılıyor!','Walls collapsing!'):breach<.78?L('Kale kapısı düştü!','Gates breached!'):L('Sancak yükseldi!','Banner raised!')}}</text>
      </g>
      <g v-if="isPlaying&&!breach&&flight===1" pointer-events="none" aria-hidden="true">
        <g v-for="hit in masonry" :key="hit.k" :transform="'translate('+hit.x+' '+hit.y+') scale('+(hit.fell?1.45:.8)+')'">
          <ellipse :rx="12+180*(t-.8)" ry="13" fill="none" stroke="#ffcb78" stroke-width="3" :opacity="1-t*.85"/>
          <path v-for="j in (lightGraphics?3:6)" :key="j" d="M-5-3L3-6 7 2 0 5-5 2Z" fill="#c29b73" stroke="#49342b"
           :transform="'translate('+((j%2?1:-1)*(t-.79)*(92+j*41))+' '+((t-.79)*(1350*(t-.79)-120-j*41))+') rotate('+(j*51+t*310)+')'"/>
        </g>
        <g v-for="(hit,j) in returnFire" :key="'dust'+j" :transform="'translate('+hit.x+' '+hit.y+')'" :opacity="Math.min(1,7*(1-t))">
          <ellipse :rx="10+125*(t-.79)" ry="6" fill="none" stroke="#eed69a" stroke-width="2"/>
          <path d="M-19 0L-30-20-6-6-10-29 3-8 24-24 15-2Z" fill="#eab874" opacity=".68"/>
        </g>
      </g>
    </svg>
    <GpuFxCanvas :mode="battleFxMode" :paused="reportVisible" :intensity="0.88" />

    <!-- WAVE RIBBON OVERLAY (Includes Live Tactical Verdict & Owner Presence Bonus!) -->
    <Transition name="ribbon">
      <div v-if="showBanner" class="wave-ribbon" :class="board.tactic_feedback?.verdict || ''" aria-hidden="true">
        <span>{{akin?L('HAMLE','TURN'):L('DALGA','WAVE')}} {{ waveNumber || 1 }}</span>
        <strong>{{board.defending?defenses[activeOrder||0]?.name:aura==='dawn'?L('Şafak Sancağı','Dawn Banner'):aura==='spring'?L('Bahar Sancağı','Spring Banner'):translateText(orderName || '')}}</strong>
        <em v-if="board.wall_shock" class="def-tag counter">{{ L('💥 SUR ÇÖKÜŞ ŞOKU!','💥 WALL BREACH SHOCK!') }}</em>
        <em v-else-if="board.tactic_feedback?.label" class="def-tag" :class="board.tactic_feedback.verdict">{{ translateText(board.tactic_feedback.label) }}</em>
        <em v-else-if="board.defense_mode" class="def-tag">⚔ {{ L('KALE','KEEP') }}: {{ translateText(board.defense_mode.name) }}</em>
      </div>
    </Transition>

    <!-- IN-SCREEN BOTTOM ORDER CONTROLS (CONSTANT-HEIGHT BAR SO BATTLE STAGE NEVER SHRINKS!) -->
    <div v-if="!replay && status === 'active'" class="hud-orders" :class="{ playing: isPlaying }">
      <template v-if="isPlaying">
        <div class="playing-bar">
          <span>⚔ {{board.defending?L('Savunma','Defense'):translateText(fronts[theatre][0])}} · {{livingCount}} {{ translateText(getArmyScale(keepLevel || 1).pluralLabel) }} · {{ waveNumber || 1 }} · {{visibleFence?translateText(fortTier.outerLabel):visibleWall2?translateText(fortTier.innerLabel):towersAliveCount>0?translateText(fortTier.towerLabel):L('İç kale','Inner Keep')}}</span>
          <span v-if="liveDiversity && liveDiversity.kinds > 0" class="live-div-pill" :class="'ld-' + liveDiversity.tone">{{ liveDiversity.label }}</span>
          <button type="button" class="skip-inline" @click="stop(false)">{{akin?L('Animasyonu geç','Skip Animation'):L('Dalgayı geç','Skip Wave')}}</button>
        </div>
      </template>
      <template v-else>
        <div class="order-label">
          <strong>{{akin?L('Hamle','Turn'):L('Dalga','Wave')}} {{ (round || 0) + 1 }} / {{ board.march ? ((board as any).max_rounds || 6) : 3 }}</strong>
          <span v-if="liveDiversity && liveDiversity.kinds > 0" class="live-div-pill" :class="'ld-' + liveDiversity.tone">{{ liveDiversity.label }}</span>
          <span v-if="board.enemy_posture" class="intel-tag">⚔ {{board.defending?L('Rakip Hamlesi','Enemy Move'):L('Kale Düzeni','Castle Posture')}}: <b>{{translateText(board.enemy_posture.name)}}</b> · {{translateText(board.enemy_posture.hint)}}</span>
          <span v-else-if="board.defending">{{visibleFence?L(fortTier.outerLabel+' hattını koru','Hold the '+translateText(fortTier.outerLabel)+' line'):visibleWall2?L(fortTier.innerLabel+' hattını tut','Hold the '+translateText(fortTier.innerLabel)+' line'):towersAliveCount>0?L('Kulelerin ateş açıyor','Your towers are firing'):L('İç kaleyi savun!','Defend the Inner Keep!')}}</span>
          <span v-else-if="visibleFence > 0">{{ L('Önce ' + fortTier.outerLabel.toLowerCase() + ' hattını yık!', 'Breach the ' + translateText(fortTier.outerLabel).toLowerCase() + ' line first!') }}</span>
          <span v-else-if="visibleWall2 > 0">{{ L('2. Kademe iç surda gedik aç!', 'Breach the inner stone curtain wall!') }}</span>
          <span v-else-if="towersAliveCount > 0">{{ L(`Kuleleri düşür (${towersAliveCount} ayakta) · Garnizon ateşe devam eder`, `Destroy towers (${towersAliveCount} standing) · Garrison keeps firing`) }}</span>
          <span v-else>{{hasArtillery?L('İç kale savunması açıldı · Son darbeyi vur!','Inner keep exposed · Strike the final blow!'):L('Kuleler düştü · Asıl kaleye yüklen!','Towers down · Storm the Inner Keep!')}}</span>
          <div class="standards-inline" v-if="!board.defending && board.march && visibleHp[0] && livingCount">
            <b v-if="board.standard">{{board.standard.name==='spring'?L('Bahar','Spring'):L('Şafak','Dawn')}} ({{board.standard.wave}}{{L('. hamle',' turn')}})</b>
            <template v-else-if="round && round<((board as any).max_rounds || 6)">
              <button :disabled="busy" @click="emit('standard','dawn')">☀ {{L('Şafak','Dawn')}} +25%</button>
              <button :disabled="busy" @click="emit('standard','spring')">✦ {{L('Bahar','Spring')}} +35</button>
            </template>
          </div>
        </div>
        <div class="order-row">
          <button
            v-for="o in cards"
            :key="o.name"
            class="hud-order-btn"
            :class="{ chosen: activeOrder === o.idx, spent: isOrderSpent(o.idx), 'pulse-red-hint': isBestOrder(o.idx) }"
            :data-order="o.idx"
            :disabled="busy || isOrderSpent(o.idx)"
            @click="emit('order', o.idx)"
          >
            <component :is="o.icon" :size="akin?18:17" />
            <div>
              <b>{{ o.name }}<em v-if="isOrderSpent(o.idx)" class="ord-ok">✓</em><em v-else-if="isBestOrder(o.idx)" class="ord-rec">{{ L('SEÇ','PICK') }}</em></b>
              <small>{{ isOrderSpent(o.idx) ? L('Kullanıldı','Used') : o.desc }}</small>
            </div>
          </button>
        </div>
      </template>
    </div>

    <!-- IN-SCREEN VICTORY / DEFEAT BATTLE REPORT OVERLAY (CALM FADE-IN, ZERO FLICKER!) -->
    <Transition name="report-fade">
    <div v-if="reportVisible" class="report-overlay">
      <div class="report-card" :class="{ 'province-win': status === 'won' && !!board.crowned_province }" :data-status="status">
        <div v-if="status === 'won' && board.crowned_province" class="prov-banner">
          {{ L(`★ İL FETHİ TAMAMLANDI · ${board.crowned_province.toLocaleUpperCase('tr-TR')} ARTIK BİZİMDİR ★`, `★ PROVINCE CONQUERED · ${board.crowned_province.toUpperCase()} IS NOW OURS ★`) }}
        </div>
        <div class="report-head">
          <Trophy v-if="status === 'won'" :size="28" class="icon-win" />
          <Skull v-else :size="28" class="icon-loss" />
          <div>
            <h3 v-if="board.defending">{{ status === 'won' ? L('SAVUNMA ZAFERİ · KALE KORUNDU!','DEFENSE VICTORY · CASTLE HELD!') : L('SAVUNMA AŞILDI','DEFENSE BREACHED') }}</h3>
            <h3 v-else-if="status === 'won' && board.crowned_province">{{ L(`ZAFER! ${board.crowned_province.toLocaleUpperCase('tr-TR')} İLİ FETHEDİLDİ!`, `VICTORY! ${board.crowned_province.toUpperCase()} PROVINCE CONQUERED!`) }}</h3>
            <h3 v-else-if="status === 'won'">{{ L(`ZAFER · ${targetTitle} KALESİ ARTIK BİZİMDİR!`, `VICTORY · ${targetTitle} CASTLE IS OURS!`) }}</h3>
            <h3 v-else>{{ status === 'cancelled' ? L('SEFER İADE EDİLDİ','CAMPAIGN CANCELED') : L('KUŞATMA PÜSKÜRTÜLDÜ','SIEGE REPELLED') }}</h3>
            <small v-if="board.raidDamage" class="poor">{{ translateText(board.raidDamage) }}</small>
            <small v-else-if="board.lossAdvice && status === 'lost'" class="poor">{{ translateText(board.lossAdvice) }}</small>
            <small v-else-if="board.overwhelmed && status === 'lost'">{{ L('Aşırı tahkimatlı merkeze erken saldırı ordunu imha etti!','Attacking a heavily fortified capital too early wiped out your force!') }}</small>
            <small v-else-if="status === 'won' && board.crowned_province" class="prov-sub">{{ L(`${board.crowned_province} Kalesi Hanlığımızın sancağı altına girdi — +1 İç Kale seviye hakkı kazanıldı!`, `${board.crowned_province} Fortress is now under your banner — +1 Inner Keep upgrade permit earned!`) }}</small>
            <small v-else-if="status === 'won' && !board.defending" class="prov-sub">{{ L(`${targetTitle} Kalesi fethedildi ve topraklarımıza katıldı!`, `${targetTitle} Castle has been conquered and annexed!`) }}</small>
            <small v-else-if="status === 'won' && board.defending" class="prov-sub">{{ L(`${targetTitle} Kalesi düşmana geçit vermedi, baskıncılar bozguna uğradı!`, `${targetTitle} Castle held firm and routed the raiders!`) }}</small>
            <small v-else data-no-i18n>{{ targetTitle }}</small>
          </div>
        </div>

        <!-- GAINS / SPOILS -->
        <div v-if="status === 'won'&&(!board.defending||board.spoils)" class="report-section">
          <span class="sec-label">{{ L('GANİMET','WAR SPOILS') }} {{board.standardPrize?L('· Sancak ödülü dahil','· Banner bonus included'):''}}</span>
          <div class="pill-grid">
            <span v-if="board.crowned_province" class="gain-pill crown"><Trophy :size="14" /> {{ board.crowned_province }} · {{board.unlock43?translateText(banner(board.unlock43).title):L('İl hâkimiyeti','Province Sovereignty')}}</span>
            <span v-if="board.ribbon43" class="gain-pill crown">{{translateText(board.ribbon43)}}</span>
            <span class="gain-pill"><Trophy :size="14" /> +{{ board.spoils?.league ?? 30 }} {{ L('Lig','Score') }}</span>
            <span class="gain-pill"><Gift :size="14" /> +{{ board.spoils?.chests ?? 1 }} {{ L('Sandık','Chest') }}</span>
            <span v-if="board.spoils&&!board.defending" class="gain-pill"><Coins :size="14" /> +{{ board.spoils.gold }}</span>
            <span v-if="board.spoils&&!board.defending" class="gain-pill"><Wheat :size="14" /> +{{ board.spoils.food }}</span>
            <span v-if="board.spoils&&!board.defending" class="gain-pill"><TreePine :size="14" /> +{{ board.spoils.wood }}</span>
            <span v-if="board.spoils&&!board.defending" class="gain-pill"><Mountain :size="14" /> +{{ board.spoils.stone }}</span>
          </div>
        </div>

        <!-- CASUALTIES & SURVIVORS -->
        <div class="report-section">
          <span class="sec-label">{{board.defending?L('DÜŞMAN ORDUSU','ENEMY ARMY'):L('ORDU','YOUR ARMY')}} · {{ L('SAĞ KALANLAR','SURVIVORS') }}</span>
          <div class="pill-grid">
            <span v-for="row in casualtyRows" :key="row.name" class="loss-pill" :class="{ bad: row.lost > 0 }">
              <b>{{ translateText(row.name) }}</b>
              <em>{{ row.survived }} / {{ row.started }}</em>
              <i v-if="row.lost > 0">−{{ row.lost }}</i>
            </span>
          </div>
        </div>

        <div class="report-actions">
          <button v-if="status==='won' && !board.defending && canDoubleSpoils" class="report-ad" @click="emit('doubleSpoils')">{{ adFreeSupports91 ? '✦' : '🎬' }} {{ adFreeSupports91 ? L('Al · Ek ganimet','Claim · Bonus Spoils') : L('İzle · Ek ganimet','Watch · Bonus Spoils') }} · {{extra93?.join(' / ')}}</button>
          <button class="report-close" @click="emit('dismiss')">{{board.defending?L('Kaleye dön','Return to Castle'):L('Kışlaya dön','Return to Barracks')}}</button>
        </div>
      </div>
    </div>
    </Transition>

    <button v-if="isPlaying && !akin" class="skip-btn" @click="stop(false)">{{ L('Dalgayı geç','Skip Wave') }}</button>
  </div>
</template>

<style scoped>
.report-fade-enter-active{transition:opacity .22s ease-out}
.live-div-pill{display:inline-flex;align-items:center;padding:1px 7px;border-radius:999px;font-size:10px;font-weight:800;white-space:nowrap;border:1px solid rgba(255,255,255,.22);background:rgba(10,36,44,.9);color:#d8eee6}
.live-div-pill.ld-high{border-color:#78efc6;background:rgba(20,94,81,.7);color:#c7ffea}
.live-div-pill.ld-mid{border-color:#ffd878;background:rgba(138,94,28,.65);color:#ffeeb3}
.live-div-pill.ld-low{border-color:#ff8f7c;background:rgba(128,36,42,.72);color:#ffd4cc}
.pulse-red-hint{border-color:#ff4757 !important;animation:pulseRedAlert .95s ease-in-out infinite !important;position:relative}
.ord-rec{display:inline-block;margin-left:4px;padding:0 5px;border-radius:999px;background:#e62e3d;color:#fff !important;font-style:normal;font-size:8.5px;font-weight:900;letter-spacing:.4px;vertical-align:middle}
@keyframes pulseRedAlert{
  0%,100%{box-shadow:0 0 0 1px rgba(255,71,87,.72),0 0 10px rgba(255,56,76,.48)}
  50%{box-shadow:0 0 0 2.5px rgba(255,95,109,1),0 0 22px rgba(255,46,67,.95)}
}
.report-fade-enter-from{opacity:0}
.naval-support46{position:absolute;z-index:9;left:14px;bottom:calc(104px * var(--ui-scale, 1));border:2px solid #8ff7e6;border-radius:12px;padding:9px 15px;min-height:38px;background:linear-gradient(135deg,#136a7a,#0a3d52);color:#fff7d6;font-size:13px;font-weight:900;letter-spacing:.3px;box-shadow:0 6px 18px rgba(0,0,0,.55);cursor:pointer;transition:transform .15s ease}
.naval-support46.ready{animation:salvoGlow 1.6s ease-in-out infinite alternate}
.naval-support46.queued{background:linear-gradient(135deg,#c9862a,#7a4716);border-color:#ffe79e;color:#fff7d4}
.naval-support46:disabled{opacity:.65;animation:none}
@keyframes salvoGlow{from{opacity:.9;transform:translateY(0)}to{opacity:1;transform:translateY(-2px)}}
.battle-stage.akin20{position:relative;display:block;flex:1;min-height:0;height:100%;width:100%;border-radius:10px;overflow:hidden;background:#1c3144;contain:layout paint style}
.battle-stage.akin20 > svg{display:block;width:100%;height:100%}
.akin20 .hud-top{position:absolute;top:5px;left:8px;right:8px;z-index:6;padding:4px 9px;border-radius:10px;background:rgba(7,26,33,.78);border:1px solid rgba(244,200,117,.36);flex-wrap:nowrap;gap:8px;backdrop-filter:none}
.akin20 .hud-left{width:auto;flex-wrap:nowrap;gap:6px;min-width:0;overflow:hidden}
.akin20 .hud-chip,.akin20 .hud-title{background:transparent;border:none;backdrop-filter:none;padding:1px 3px;font-size:var(--fs-xs);white-space:nowrap}
.akin20 .owner-chip{background:linear-gradient(135deg,#744d19,#3d2912);border:1px solid #ffd87a;border-radius:999px;padding:1px 7px;color:#ffebb0;font-weight:800}
.akin20 .threat-chip{background:#12443c;border:1px solid #68dfbe;border-radius:999px;padding:1px 7px;color:#b8ffea;font-weight:800}
.akin20 .threat-chip.mid{background:#523a12;border-color:#ffd06b;color:#ffeab5}
.akin20 .threat-chip.high{background:#6e1d24;border-color:#ff8975;color:#ffdcd5}
.intel-tag{color:#ffe8ae;font-size:var(--fs-xs);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.intel-tag b{color:#8ef2cc}
.wave-ribbon.counter{border-color:#78f0c6 !important;background:rgba(12,62,54,.94) !important}
.wave-ribbon.blunder{border-color:#ff826c !important;background:rgba(92,24,28,.94) !important}
.def-tag.counter{color:#8ff5cc !important}
.def-tag.blunder{color:#ffaaa0 !important}
.akin20.fort20 .army-chip{color:#ff9d7d}
.akin20 .hud-bars{display:flex;align-items:center;gap:var(--gap-sm);flex-wrap:nowrap;flex-shrink:0}
.akin20 .hud-bars .mini-bar{display:inline-flex;align-items:center;gap:4px;padding:2px 6px;background:rgba(5,19,24,.78);backdrop-filter:none;border:1px solid rgba(244,200,117,.28);border-radius:999px}
.akin20 .hud-bars .mini-bar b{font-size:var(--fs-xs);font-variant-numeric:tabular-nums}
.akin20 .hud-bars .mini-bar span{font-size:var(--fs-2xs);color:#ddcaac}
.akin20 .hud-bars .mini-bar div{width:calc(38px * var(--ui-scale));height:6px}
.akin20 .hud-bars .mini-bar i{position:static;display:block;box-shadow:inset 0 2px #ffffff3b}
.akin20 .hud-orders{position:absolute;left:max(8px,var(--inset-left));right:max(8px,var(--inset-right));bottom:max(6px,var(--inset-bottom));z-index:6;padding:calc(5px * var(--ui-scale)) calc(8px * var(--ui-scale));height:auto;display:flex;flex-direction:column;justify-content:center;border:1px solid rgba(244,200,117,.45);border-radius:var(--btn-r);background:rgba(7,26,33,.86);backdrop-filter:none;box-shadow:0 8px 24px rgba(0,0,0,.55)}
.akin20 .playing-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:2px 6px;color:#ffe4a0;font-size:var(--fs-sm);font-weight:700}
.akin20 .skip-inline{padding:4px 11px;border-radius:8px;background:#153e46;border:1px solid rgba(244,200,117,.5);color:#fff2d4;font-size:var(--fs-xs)}
.akin20 .standards-inline{display:inline-flex;align-items:center;gap:5px;margin-left:auto}
.akin20 .standards-inline b{font-size:var(--fs-xs);color:#8cf0c8}
.akin20 .standards-inline button{padding:2px 8px;font-size:var(--fs-2xs);border-radius:7px;background:linear-gradient(145deg,#7a4329,#402829);border:1px solid #d49c54;color:#ffe6a7}
.akin20 .standards-inline button+button{background:linear-gradient(145deg,#205c56,#0b333b);border-color:#68bfb0;color:#baf5dd}
.akin20 .hud-orders .order-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:var(--gap-xs)}
.akin20.fort20 .hud-orders .order-row{grid-template-columns:repeat(6,minmax(0,1fr))}
@media(max-width:600px){.akin20.fort20 .hud-orders .order-row{grid-template-columns:repeat(3,minmax(0,1fr))}}
.akin20 .hud-order-btn{display:flex;flex-direction:row;align-items:center;justify-content:center;text-align:left;padding:calc(5px * var(--ui-scale)) calc(6px * var(--ui-scale));gap:5px;min-height:var(--btn-h-md)}
.akin20 .hud-order-btn b{font-size:var(--fs-xs);line-height:1.1}
.akin20 .hud-order-btn small{font-size:var(--fs-2xs);line-height:1.1}
.akin20 .hud-order-btn svg{flex-shrink:0;width:calc(15px * var(--ui-scale));height:calc(15px * var(--ui-scale))}
.akin20 .standards{display:flex;align-items:center;gap:6px;margin:0 0 4px}
.akin20 .standards button{font-size:11px;padding:4px 8px;min-height:28px}
.akin20 .standards small,.akin20 .standards b{font-size:11px}
.akin20 .report-overlay{position:absolute !important;inset:0 !important;padding:8px !important;background:rgba(5,18,24,.84) !important;backdrop-filter:none;border-top:none !important}
.akin20 .report-card{width:min(560px,96%);max-height:100% !important;overflow-y:auto !important;padding:10px 14px;display:grid;gap:6px}
.akin20 .report-card.province-win{border:2px solid #ffe082 !important;background:radial-gradient(ellipse at top,#38593c,#0a222b 68%) !important;box-shadow:0 0 36px rgba(255,216,120,.38)}
.prov-banner{text-align:center;padding:5px 10px;border-radius:9px;background:linear-gradient(135deg,#ffe28c,#d89639);color:#261406;font:800 var(--fs-xs) var(--font-ui);letter-spacing:.7px}
.prov-sub{color:#a8f5d4 !important;font-weight:700}
.akin20 .report-head{margin-bottom:2px}
.akin20 .report-section{margin:3px 0}
.akin20 .report-close{margin-top:0;padding:9px}
.akin20 .order-label{margin:0 0 4px;font-size:11px}
.akin20 .order-label strong{font-size:12px}
.akin20 .wave-ribbon{font-size:11.5px;top:42px;padding:4px 12px}
.akin20 .skip-btn{bottom:8px;right:8px;padding:6px 10px;font-size:11.5px}
@media(pointer:coarse){
 .battle-stage.calm20 :deep(*:not(.drifting)){animation-play-state:paused!important}
 .battle-stage .bclouds,.battle-stage .silk19,.battle-stage .spark-float{animation:none!important}
}
.collapse19{opacity:0}
@media(prefers-reduced-motion:no-preference){
 .silk19{animation:silk19 1.3s ease-in-out infinite alternate;transform-origin:0 -108px}
 .collapse19{animation:collapse19 1.4s ease-out}
}
@keyframes silk19{to{transform:skewY(-12deg) scaleX(.84)}}
@keyframes collapse19{from{opacity:.85;transform:scale(.4)}to{opacity:0;transform:translate(20px,-62px) scale(1.4)}}
.standards{display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin:6px 0;color:#f4db9e}
.standards button{border:1px solid #af8146;border-radius:10px;background:linear-gradient(145deg,#7a4329,#402829);padding:9px 12px;color:#ffe6a7}
.standards button+button{border-color:#68bfb0;color:#baf5dd;background:linear-gradient(145deg,#205c56,#0b333b)}
.standards small{font-size:12px}
.battle-stage {
  position: relative;
  border: 1px solid rgba(239, 200, 122, 0.55);
  border-radius: 18px;
  overflow: hidden;
  background: #142f31;
  box-shadow: 0 18px 46px rgba(3, 14, 18, 0.55);
}

.battle-stage > svg {
  display: block;
  width: 100%;
  height: auto;
}

.hp-fill {
  transition: width 0.25s ease-out;
}

.hud-top {
  position: absolute;
  top: 10px;
  left: 12px;
  right: 12px;
  z-index: 4;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  pointer-events: none;
}

.hud-left,
.hud-bars {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.hud-title,
.hud-chip,
.mini-bar {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(11, 28, 35, 0.94);
  border: 1px solid rgba(244, 200, 117, 0.35);
  color: #fff2d4;
  font-size: 12px;
  font-weight: 700;
}

.army-chip {
  color: #8bf0c2;
  border-color: rgba(122, 230, 180, 0.4);
}
.fort-tier-chip {
  color: #f4d89a;
  border-color: rgba(244, 200, 117, 0.5);
  background: rgba(54, 34, 24, 0.82);
}
.fort-tier-chip.ist {
  color: #fff3b5;
  border-color: #ffd56b;
  background: linear-gradient(135deg, rgba(132, 24, 42, 0.92), rgba(74, 20, 32, 0.92));
}
.combo-chip {
  color: #ffe388 !important;
  background: rgba(132, 76, 18, 0.55) !important;
  border: 1px solid #ffd570 !important;
  padding: 2px 8px !important;
}
.hud-order-btn.spent {
  opacity: 0.42;
  filter: grayscale(0.5);
}

.mini-bar div {
  width: 44px;
  height: 6px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.14);
  overflow: hidden;
}

.mini-bar i {
  display: block;
  height: 100%;
  transition: width 0.25s ease;
}

.hud-orders {
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 12px;
  z-index: 5;
  padding: 10px 12px;
  border-radius: 14px;
  background: rgba(9, 27, 33, 0.95);
  border: 1px solid rgba(244, 200, 117, 0.42);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
}

.order-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 12.5px;
  color: #cde0da;
}

.order-label strong {
  color: #ffe299;
  font-size: 13.5px;
}

.order-row {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
}

.hud-order-btn {
  display: flex;
  align-items: center;
  gap: 7px;
  text-align: left;
  padding: 8px 9px;
  border-radius: 10px;
  background: linear-gradient(155deg, #1a474d, #0d2a30);
  border: 1px solid #4d787a;
  color: #fff3d6;
}

.hud-order-btn:enabled:hover {
  transform: translateY(-2px);
  border-color: #f7d082;
}
.hud-order-btn.chosen {
  background: linear-gradient(155deg, #2d6a62, #174345);
  border-color: #ffd97d;
  box-shadow: 0 0 0 1px rgba(255, 217, 125, 0.55), 0 6px 18px rgba(0, 0, 0, 0.35);
}
.ord-ok {
  font-style: normal;
  margin-left: 5px;
  color: #8af2c2;
  font-size: 12px;
}
.gain-pill.crown {
  background: linear-gradient(135deg, rgba(245, 206, 128, 0.32), rgba(217, 146, 52, 0.28));
  border-color: #ffd87a;
  color: #fff2c2;
}

.hud-order-btn[data-order='0'] svg { color: #ffb38a; }
.hud-order-btn[data-order='1'] svg { color: #ffd980; }
.hud-order-btn[data-order='2'] svg { color: #8be8c2; }
.hud-order-btn[data-order='3'] svg { color: #ff8c5a; }
.hud-order-btn[data-order='4'] svg { color: #c7a4ff; }
.def-tag {
  font-style: normal;
  font-size: 12px;
  font-weight: 800;
  color: #ffd778;
  padding-left: 8px;
  border-left: 1px solid rgba(255, 224, 150, 0.45);
}

.hud-order-btn b {
  display: block;
  font-size: 13.5px;
}

.hud-order-btn small {
  float: none;
  display: block;
  font-size: 11px;
  color: #b5cfc8;
}

.report-overlay {
  position: absolute;
  inset: 0;
  z-index: 6;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px;
  overflow-y: auto;
  background: rgba(6, 20, 26, 0.88);
}

.report-card {
  width: min(500px, 100%);
  max-height: calc(100dvh - 16px);
  overflow-y: auto;
  padding: 10px 13px;
  border-radius: 14px;
  background: linear-gradient(165deg, #143a41, #0b2329);
  border: 1px solid rgba(244, 200, 117, 0.55);
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.6);
  color: #fff4da;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.report-card[data-status='lost'] {
  border-color: rgba(240, 114, 96, 0.6);
}

.report-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 0;
}

.report-head h3 {
  margin: 0;
  font-size: 15px;
  line-height: 1.15;
  color: #ffe299;
}

.report-head small {
  float: none;
  color: #bfd6d0;
  font-size: 11px;
  line-height: 1.25;
}

.icon-win { color: #ffd86b; flex-shrink: 0; }
.icon-loss { color: #ff8e7a; flex-shrink: 0; }

.report-section {
  margin: 2px 0;
}

.sec-label {
  display: block;
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 1.2px;
  color: #a9c7c0;
  margin-bottom: 4px;
}

.pill-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.gain-pill,
.loss-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 700;
  background: rgba(244, 200, 117, 0.14);
  border: 1px solid rgba(244, 200, 117, 0.35);
  color: #ffe6a6;
}

.loss-pill {
  background: rgba(122, 230, 180, 0.12);
  border-color: rgba(122, 230, 180, 0.32);
  color: #d6f5e6;
}

.loss-pill.bad {
  background: rgba(240, 114, 96, 0.15);
  border-color: rgba(240, 114, 96, 0.45);
}

.loss-pill em {
  font-style: normal;
  color: #fff3d6;
}

.loss-pill i {
  font-style: normal;
  color: #ff9c8a;
}

.report-actions {
  display: flex;
  gap: 6px;
  margin-top: 2px;
}
.report-ad {
  flex: 1;
  padding: 7px 10px;
  border-radius: 9px;
  background: linear-gradient(135deg, #1b7063, #114742);
  border: 1px solid #75e6c3;
  color: #eafff5;
  font-weight: 800;
  font-size: 11.5px;
}
.report-close {
  position: sticky;
  bottom: 0;
  flex: 1;
  width: 100%;
  margin-top: 0;
  padding: 7px 10px;
  border-radius: 10px;
  background: linear-gradient(135deg, #f5ce80, #dfa346);
  color: #1f170b;
  font-weight: 800;
  font-size: 12px;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
}
@media (max-height: 460px) {
  .report-card { padding: 8px 11px; gap: 4px; }
  .report-head h3 { font-size: 13.5px; }
  .report-head small { font-size: 10.5px; }
  .gain-pill, .loss-pill { padding: 2px 6px; font-size: 10.5px; }
}

.skip-btn {
  position: absolute;
  right: 12px;
  bottom: 12px;
  z-index: 5;
  padding: 8px 13px;
  background: rgba(12, 31, 38, 0.88);
  border: 1px solid rgba(244, 200, 117, 0.45);
  color: #fff3d6;
  border-radius: 9px;
  font-size: 12.5px;
}

.wave-ribbon {
  position: absolute;
  top: 56px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 20px;
  border-radius: 999px;
  background: linear-gradient(135deg, rgba(148, 36, 48, 0.94), rgba(92, 22, 31, 0.94));
  border: 1px solid rgba(255, 218, 130, 0.75);
  color: #ffe9b3;
  pointer-events: none;
  white-space: nowrap;
}

@media (max-width: 820px) {
  .order-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .report-overlay {
    position: static;
    padding: 12px;
    background: linear-gradient(180deg, #0b2228, #081a1f);
    border-top: 1px solid rgba(244, 200, 117, 0.35);
  }
  .report-card {
    max-height: none;
    overflow: visible;
    box-shadow: none;
  }
}
@media (max-width: 640px) {
  .hud-top {
    position: static;
    padding: 8px 10px;
    background: #0c242b;
    border-bottom: 1px solid rgba(244, 200, 117, 0.22);
    pointer-events: auto;
  }
  .order-row {
    grid-template-columns: 1fr;
  }
  .hud-orders {
    position: static;
    border-radius: 0;
    border-left: 0;
    border-right: 0;
    border-bottom: 0;
  }
  .report-head h3 {
    font-size: 15px;
  }
  .gain-pill,
  .loss-pill {
    font-size: 11.5px;
    padding: 4px 8px;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .ribbon-enter-active,
  .ribbon-leave-active {
    transition: opacity 0.28s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .ribbon-enter-from,
  .ribbon-leave-to {
    opacity: 0;
    transform: translate(-50%, -14px) scale(0.92);
  }
  .bclouds { animation: cloudSlide7 48s linear infinite alternate; will-change: transform; }
  .battle-stage { contain: layout paint; }
  .smoke8 { animation: drift8 2.4s infinite ease-out; }
  .ember { animation: flick8 0.48s infinite alternate; transform-box: fill-box; transform-origin: bottom; }
  .flutter { animation: breeze8 2.1s infinite alternate; transform-origin: 787px 34px; }
  .victory { animation: rise8 0.8s cubic-bezier(0.22, 1, 0.36, 1); }
  .victory-rays { animation: raysSpin 26s linear infinite; will-change: transform; }
  .spark-float { animation: sparkRise 6s ease-in-out infinite; }
  .fx-impact-flash { position:absolute; inset:0; pointer-events:none; z-index:4; background:radial-gradient(circle at 68% 54%, rgba(255,212,118,.26), transparent 55%); animation:impactFlash .42s ease-out infinite alternate; }
  .fx-breach-ring { position:absolute; left:68%; top:50%; width:140px; height:140px; margin:-70px 0 0 -70px; border-radius:50%; border:3px solid rgba(255,152,82,.85); pointer-events:none; z-index:5; animation:breachWave .85s ease-out infinite; }
  .fx-shield-wave { position:absolute; inset:0; pointer-events:none; z-index:4; background:radial-gradient(circle at 72% 52%, rgba(92,238,214,.22), transparent 52%); animation:shieldPulse 1.1s ease-in-out infinite; }
  .fx-oil-glow { position:absolute; right:12%; bottom:26%; width:220px; height:90px; pointer-events:none; z-index:4; background:radial-gradient(ellipse, rgba(255,98,38,.42), rgba(255,176,56,.16) 55%, transparent 75%); animation:oilFlicker .45s ease-in-out infinite alternate; }
  .battle-stage.impact20 { animation: microRecoil .24s ease-out; }
  @keyframes impactFlash { from { opacity:.18 } to { opacity:.85 } }
  @keyframes breachWave { 0% { transform:scale(.45); opacity:.95 } 100% { transform:scale(2.1); opacity:0 } }
  @keyframes shieldPulse { 0%,100% { opacity:.3; transform:scale(.96) } 50% { opacity:.85; transform:scale(1.03) } }
  @keyframes oilFlicker { from { opacity:.55; transform:translateY(2px) scaleX(.95) } to { opacity:1; transform:translateY(-4px) scaleX(1.06) } }
  @keyframes microRecoil { 0%,100% { transform:translate3d(0,0,0) } 40% { transform:translate3d(-2px,1px,0) } 70% { transform:translate3d(2px,-1px,0) } }
  @keyframes cloudSlide7 { from { transform: translateX(-28px); } to { transform: translateX(36px); } }
  @keyframes drift8 { from { opacity: 0.55; } to { transform: translate(34px, -90px) scale(1.7); opacity: 0; } }
  @keyframes flick8 { to { transform: scaleY(0.65); } }
  @keyframes breeze8 { to { transform: skewY(8deg) scaleX(0.83); } }
  @keyframes rise8 { from { opacity: 0; transform: translateY(60px); } }
  @keyframes raysSpin { to { transform: translate(785px, 230px) rotate(360deg); } }
  @keyframes sparkRise { 0% { opacity: 0; transform: translate(0, 14px); } 35% { opacity: 0.72; } 100% { opacity: 0; transform: translate(22px, -68px); } }
}
</style>

<style scoped>.akin20:not(.fort20) .hud-orders .order-row{grid-template-columns:repeat(6,minmax(0,1fr))}.hud-orders .order-row>button{min-width:0;overflow-wrap:anywhere}@media(max-width:600px){.akin20:not(.fort20) .hud-orders .order-row{grid-template-columns:repeat(3,minmax(0,1fr))}}</style>
