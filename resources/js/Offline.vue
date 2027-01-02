<script setup lang="ts">
import {computed,ref,reactive,provide,watch,defineAsyncComponent} from 'vue'
import {Film,UserRound,BatteryCharging,Play,Landmark,Shield,ShieldCheck,Users,Hammer,Clock3,Flag,MapPin,Castle,Map as Atlas,Swords,Gift,Coins,Wheat,Mountain,TreePine,Volume2,VolumeX,Music,Bell,ChevronRight,Crown,ScrollText,Sparkles,Lock,Check,X,Ship,Flame,Award,HelpCircle,Trophy,ShoppingBag,AlertTriangle,Anchor,Settings,Info} from 'lucide-vue-next'
import {banner,classes,grant43,star} from './game/banners43'
import CastleScene from './CastleScene.vue'
import Battlefield from './Battlefield.vue'
import {playSfx,playVoice,unlockAudio,toggleSound,soundEnabled,musicEnabled,toggleMusic,audioPrefs,toggleAudioPref,setMusicMode,setWeatherAudio,motionPaused,toggleMotion,syncMotionAttribute} from './game/fx'
import {MEDALS_44} from './game/medals44'
import {nextEnemyCastlePosture,nextEnemyRaidIntent,evaluateAttackTactic,evaluateDefenseTactic} from './game/tactics57'
import {campaign,theater,fronts,maxAllowedProvinces,requiredKeepForProvince,keepGapDefensePct} from './game/campaign42'
import {all,district,province,edges,home,groups,provinceCenterByProvince,provinceCenterSet,advance,newRealm,nextHourMark,RAID_JOIN_WINDOW_MS,eventLog,factions,fort,distance,around,isSeaOnly,routeCrossesEnemy,istanbulId} from './game/realm20'
import {cloud,saveKey,remember,here,action,alerts,rewardRequest93,checkStore93} from './game/cloud22'
import {RANKS,getRank,ISTANBUL_STAGES,istanbulReady,istanbulPrepsCount,rollCastleDiscovery,makeUnitUnlockDiscovery,type CastleDiscovery,type IstanbulMilestone} from './game/progression22'
import {ARMY_ROSTER,COMMANDER_CLASSES,WEATHER_SEQUENCE,WEATHER_META,isTroopUnlocked,evaluateOrderCombo,unitClassCap} from './game/roster26'
import {victoryGoals47} from './game/victory47'
import {stars46} from './game/stars46'

import {coast46,ships46,portCost46,portKeep46,portTime46,provincePortDistrict,harborShipsForLevel,ISLAND_LOCKED_START_PROVINCES,NON_IST_PORT_PROVINCES,REQUIRED_IST_PORTS,HALIC_OVERLAND_SHIPS} from './game/ports46'
import SeaBattle45 from './SeaBattle45.vue'
import SeaAmbush from './SeaAmbush.vue'
import {seaStart45,seaRound45,estimateNavalWinPct,hull45,ensureFleet,fleetStatus,syncFleetTier,syncHarborShips,shipsAtPort,portFleetSummary,applySeaOutcomeToFleet,shipMaxHpFor,seaAmbushChance,type Sea45,type FleetShip,type NavalHit} from './game/naval45'
import {troopTierForKeep,shipTierForKeep,scaleTroop,troopExtraMaterials} from './game/tierScaling'

import {cities44,islands44,cityTask44,projectCost44} from './game/cities44'

import {pickOttomanQuestion, QUIZ_BANK_SIZE, OTTOMAN_QUESTIONS_ALL} from './game/ottomanQuiz'

import PlayGamesAccount from './PlayGamesAccount.vue'

import Opening20 from './Opening20.vue'
import Atlas20 from './Atlas20.vue'

import Stronghold from './Stronghold.vue'
import SetupWizard23 from './components/SetupWizard23.vue'
import type {WarLogEntry} from './components/CompetitionHub70.vue'
import {getArmyScale,headcountOf,formatMen,formatForce,ISTANBUL_REQUIRED_MEN} from './game/armyScale70'
import {completedRegions,regionDefenseBonusPct,REGIONS_7} from './game/regions7'
import {computeSeaRoute,seaRouteKm,checkSeaCorridor,type SeaCorridorInfo} from './game/seaRoutes'
import {defaultEntitlements,triggerNativePurchase,triggerNativeRestore,syncNoAdsToNative,maybeShowInterstitial,checkNativePurchases,STORE_PACKAGES,type StoreSku,type Entitlements} from './game/platformStore'
import {GOLD_REWARD91,RESOURCE_REWARD91,GOLD_DAILY_LIMIT91,RESOURCE_DAILY_LIMIT91,FREE_CHEST_DAILY_LIMIT91,rewardLimits91,normalizeRewards91,consumeReward91,spent93,scopeRewards93,rewardDay91,resourceRewardForKeep96,type ResourceAdKind} from './game/rewards91'
import {troopDiversityFromCounts,troopDiversityFromSoldiers,evaluateIstanbulArmyFit} from './game/armyDiversity'
import {pickNextTip} from './game/tips70'
import {buildCastleLayers} from './game/fortTiers72'
import {createUprisingState,normalizeUprisingState,allUprisingDistrictIds,findUprisingByDistrict,stepUprisings,onDistrictReconquered,UPRISING_REQUIRED_COUNT,type UprisingState,type UprisingTickEvent} from './game/uprising72'
import {evaluateEnvoyNegotiation,type EnvoyOutcome} from './game/diplomacy73'
import {computeGeneralScore} from './game/scoring76'
import {computeRealmTitles,BOT_CONQUERED_TITLES} from './game/titles78'
import {lang,setLang,toggleLang,L,installLanguageEngine,translateText} from './game/i18n'

import ChestOpenModal from './components/ChestOpenModal.vue'
import GuidedTour79, { type TourStepId } from './components/GuidedTour79.vue'
import GpuFxCanvas, { type GpuFxMode } from './components/GpuFxCanvas.vue'
import releaseMeta from '../../release.json'

const sites:Record<string,string[]>={
 keep:['İç kale','Garnizon, birim kilitleri ve savunma artar'],
 farm:['Tarla','Erzak +3/dk'],
 house:['Konak','Nüfus +8 · Güç +%2 · Ordu kapasitesi +1'],
 quarry:['Taş ocağı','Taş +3/dk'],
 mill:['Kereste','Odun +3/dk (Kale Sv. 2 · Sv. 1 başlar)'],
 fence:['Hisar çiti','Savunma ve zırh artar (Kale Sv. 3 · Sv. 1 başlar)'],
 barn:['Ambar','Depolama +1 saat (Kale Sv. 4 · Sv. 2 başlar)'],
 mint:['Darphane','Altın +3/dk (Kale Sv. 5 · Sv. 3 başlar)'],
 wind:['Değirmen','Erzak +4/dk (Kale Sv. 6 · Sv. 4 başlar)'],
 market:['Pazar','Altın ve odun +2/dk (Kale Sv. 7 · Sv. 5 başlar)'],
 mine:['Maden','Taş +4/dk (Kale Sv. 8 · Sv. 6 başlar)']
}
// 3 starter buildings at Keep Lv.1, then +1 alternating production/defense/economy building per Keep level!
const siteMinKeep:Record<string,number>={
 keep:1,farm:1,house:1,quarry:1,
 mill:2,fence:3,barn:4,mint:5,wind:6,market:7,mine:8
}
// Newly unlocked buildings start 2 levels below their unlock Keep level (minimum Lv.1) so they never block Keep upgrades on unlock!
function siteStartLevel(key:string):number{
 const minK=siteMinKeep[key]||1
 if(key==='keep'||minK<=1)return 0
 return Math.max(1,minK-2)
}
const materials=[Coins,Wheat,TreePine,Mountain]
const materialMeta=computed(()=>[
 {
  name:L('Altın','Gold'),
  src:L('Darphane ve Pazar üretir.','Produced by the Royal Mint and Bazaar.'),
  use:L('Asker eğitimi, yapı yükseltme, ferman ve İstanbul hazırlıkları için kullanılır.','Used for troop training, building upgrades, imperial decrees, and İstanbul preparations.'),
 },
 {
  name:L('Buğday (Erzak)','Wheat (Rations)'),
  src:L('Tarla ve Değirmen üretir.','Produced by the Farm and Windmill.'),
  use:L('Asker eğitimi (birim başı 20 erzak), keşif kolu ve sefer ikmali için kullanılır.','Used for troop training (20 rations per unit), scouting expeditions, and campaign logistics.'),
 },
 {
  name:L('Odun','Timber'),
  src:L('Kereste Ocağı ve Pazar üretir.','Produced by the Lumber Mill and Bazaar.'),
  use:L('Kale binaları, hisar çiti ve İstanbul kuşatma kuleleri için kullanılır.','Used for castle buildings, palisades, warships, and İstanbul siege works.'),
 },
 {
  name:L('Taş','Stone'),
  src:L('Taş Ocağı ve Maden üretir.','Produced by the Stone Quarry and Mine.'),
  use:L('İç Kale, sur dayanımı, Rumeli Hisarı ve Şahi top dökümü için kullanılır.','Used for the Inner Keep, fortress walls, Rumeli Hisarı, and Great Shahi cannon casting.'),
 },
])
function openResourceInfo(i:number){
 const meta=materialMeta.value[i]
 const v=s.bag[i]||0
 const cap=bagCaps.value[i]||0
 const hr=Math.round((rate.value[i]||0)*60)
 const perMin=Number((rate.value[i]||0).toFixed(1))
 const extra=v>=cap
  ? L(`Depo: ${v} / ${cap} · Depo dolu, üretim durdu.`,`Storage: ${v} / ${cap} · Storage full, production paused.`)
  : L(`Depo: ${v} / ${cap} · Saatlik: +${hr}/saat (${perMin}/dk)`,`Storage: ${v} / ${cap} · Hourly: +${hr}/hr (${perMin}/min)`)
 showInfo(meta.name,`${meta.src} ${meta.use}`,extra,i)
}
const types=ARMY_ROSTER
function odds98(n:number){const low=Math.max(0,Math.min(95,5*Math.floor(n/5)));return n<=0?'—':L('%'+low+'–'+(low+5),low+'–'+(low+5)+'%')}
const orders=['Hücum','Kuleleri sustur','Kalkan düzeni','Topçu barajı','Hilal baskını']

// Local packaged screens load on first use.
const Harbor46=defineAsyncComponent(()=>import('./Harbor46.vue'))
const Medals44=defineAsyncComponent(()=>import('./Medals44.vue'))
const CityCampaign44=defineAsyncComponent(()=>import('./CityCampaign44.vue'))
const Alliance22=defineAsyncComponent(()=>import('./Alliance22.vue'))
const CompetitionHub70=defineAsyncComponent(()=>import('./components/CompetitionHub70.vue'))
const FatihFinale72=defineAsyncComponent(()=>import('./components/FatihFinale72.vue'))
const Treasury22=defineAsyncComponent(()=>import('./Treasury22.vue'))
const Army20=defineAsyncComponent(()=>import('./Army20.vue'))

type Board=InstanceType<typeof Battlefield>['$props']['board'] & {level?:number,sortie?:boolean,defending?:boolean,max_rounds?:number,low_odds_penalty?:boolean}
type War={ambushLoss?:number,defended46?:boolean,unattended?:boolean,id:number,round:number,start:number,next:number,status:'active'|'won'|'lost',board:Board,order:number,usedOrders:number[],orderHistory:number[],lastCombo?:string,bounty:boolean,volley?:number,bot?:number,ambushed?:boolean,istanbulStage?:string}
type March={ambushLoss?:number,afterAmbushChance?:number,riskAtDeparture?:number,deepAtDeparture?:boolean,entryAtDeparture?:number,queue95?:boolean,ship46?:number,coastal46?:boolean,port46?:number,shipIds?:number[],seaRoute45?:boolean,seaDone45?:boolean,sea45?:Sea45,halt45?:number,fast45?:boolean,ambushChecked?:boolean,ambushed?:boolean,istanbulStage?:string,estChance?:number,id:number,from:number,sent:number,end:number,bounty:boolean,boost:boolean,troops:number[]}
type Job={site:string,start:number,end:number,temp?:boolean,video44?:boolean,speedAds?:number,origDur?:number}
type Training={type:number,end:number,slot:number,duration:number}
type ModalKind=''|'build'|'army'|'treasury'|'divan'|'istanbul'|'quiz'|'targets'|'ranks'|'help'|'privacy'|'changelog'|'banners'

const key=saveKey,now=ref(Date.now()),stageView=ref<'castle'|'map'>('castle'),modal=ref<ModalKind>('')
const site=ref('keep'),focus=ref(0),notice=ref('')
const infoTip=ref<{title:string,body:string,extra?:string,resIdx?:number}|null>(null)
const hubOpen=ref(false)
const hubVisit=ref(0)
const hubTab=ref<'ranks'|'regions'|'history'|'rivals'|'shop'>('ranks')
const confirmResetOpen=ref(false)
const mapCardId=ref(0)
const capitalInfoOpen=ref(false)
const notifyBrief=ref<{title:string,body:string,cta:string,action:'raid'|'siege'|'close'}|null>(null)
const ambushModal=ref<{targetName:string,rivalName:string,lostUnits:number,lostMen:number,wiped:boolean,deep?:boolean}|null>(null)
const activeTip=ref('')
const settingsOpen=ref(false)
const uprisingAlert=ref<UprisingTickEvent|null>(null)
const diplomacyModal=ref<{outcome:EnvoyOutcome,paid:number[],crownedNow:boolean,totalDiplomatic:number}|null>(null)
const goldBuyoutModal=ref<(EnvoyOutcome&{expiresAt?:number})|null>(null)
const envoyReturnModal=ref<{id:number,targetName:string,provinceName:string,headline:string,message:string}|null>(null)
const botBribeModal=ref<{id:number,castleName:string,provinceName:string,rivalName:string,lootSummary:string,count:number,lostCount:number}|null>(null)
const chestAnim=ref<{id:number,rewards:[number,number,number,number],batchCount?:number}|null>(null)
const fatihFinaleOpen=ref(false)
const tourOpen=ref(false)
const coachStep=ref<TourStepId|null>(null)
const coachPending=ref<TourStepId|null>(null)
function focusUprising(id:number){
 uprisingAlert.value=null
 modal.value=''
 hubOpen.value=false
 switchStage('map')
 if(id&&district(id)){
  pick(id)
 }
}
function shareFatihVictory(){
 const dyn=s.hanlik||'Şanlı Hanlığım'
 const text=`👑 ${dyn} ile Türkiye Fethi'nde 81 ili ve Kostantiniyye'yi fethederek FATİH unvanını kazandım! (${s.owned.length} kale · 10/10 iç isyan bastırıldı) Sıradaki hedef: Diğer Ülkeler!`
 if(navigator.share){
  navigator.share({title:'Türkiye Fethi — FATİH Zaferi',text}).catch(()=>{})
 }else if(navigator.clipboard?.writeText){
  navigator.clipboard.writeText(text).then(()=>tell('Zafer fermanı panoya kopyalandı!')).catch(()=>tell('Zafer fermanı hazır!'))
 }else{
  tell(text)
 }
}
function openHub(t:'ranks'|'regions'|'history'|'rivals'|'shop'='ranks'){
 playSfx('select')
 infoTip.value=null
 modal.value=''
 if(hubOpen.value)hubVisit.value++
 if(coachStep.value)closeTour(coachStep.value)
 harborOpen46.value=false
 cityOpen44.value=false
 medalsOpen44.value=false
 pendingNavalTargetId.value=0
 capitalInfoOpen.value=false
 briefTargetId.value=0
 hubTab.value=t
 hubOpen.value=true
}
let infoTipTimer=0
function showInfo(title:string,body:string,extra?:string,resIdx?:number){
 playSfx('click')
 window.clearTimeout(infoTipTimer)
 const t=translateText(title),b=translateText(body),e=extra?translateText(extra):undefined
 if(infoTip.value?.title===t){infoTip.value=null;return}
 infoTip.value={title:t,body:b,extra:e,resIdx}
 infoTipTimer=window.setTimeout(()=>{infoTip.value=null},10000)
}
const intro=ref(false),startScreen=ref(!cloud.open),realm=ref(cloud.open),target=ref(0),page=ref(0),adBusy=ref('')
const discovery=ref<CastleDiscovery|null>(null)
const capitalPrompt=ref<{id:number,name:string,province:string}|null>(null)
const pendingOutcome=ref<{
 sfx?:'victory'|'defeat'
 toast?:string
 disc?:CastleDiscovery|null
 cap?:{id:number,name:string,province:string}|null
 finale?:boolean
}|null>(null)
const quizResult=ref<{ok:boolean,fact:string}|null>(null)
const quizFails=ref(0)
const quizLockedSession=ref(false)
// Ad-Blocker / Private-DNS & Failed-Reward Guard state
const adFailStreak=ref(0)
const adBlockUntil=ref(0)
const adBlockWarn=ref('')
let adAttemptStartedAt=0

const zeroTroops=()=>Array(ARMY_ROSTER.length).fill(0) as number[]
const starterLevels=()=>({keep:0,farm:0,house:0,quarry:0,mill:0,mint:0,market:0,wind:0,mine:0,barn:0,fence:0} as Record<string,number>)
const MARMARA_RING=new Set([41,59,54,77,16,39,22,17,10,11])
const MAX_ACTIVE_ENVOYS=5
const ENVOY_DURATION_MS=24*3600*1000
const ENVOY_PAUSE_MS=3000
type EnvoyTrip={id:number,from:number,sent:number,end:number,pauseMs?:number}
const genRefCode=()=>'HAN-'+Math.random().toString(36).slice(2,8).toUpperCase()
const defaults={
 appVersion:releaseMeta.versionName,appBuild:releaseMeta.versionCode,
 victory47:{series:0,weekly:0,mission:0,bank:0},neglect46:{day:0,count:0,penalized:false},ports46:{} as Record<number,{level:number,end:number}>,designs46:[0] as number[],yards46:{} as Record<number,number>,ship46:0,navy45:1,hull45:100,fleet70:[] as FleetShip[],prepared44:[] as number[],projects44:{} as Record<number,number>,fleet44:false,auto44:false,autoUnit44:0,medals44:[] as number[],record44:{defended:0,tactics:0,quizRight:0,navalWins:0,bestStreak:0,islandsWon:0,ambushSurvived:0,maxMen:0,diplomaticWins:0},
 awarded43:[] as number[],flag43:0,master43:{} as Record<number,number>,mission43:0,
 scoutProvince42:0,origin42:0,stored42:{} as Record<string,number>,reserve42:zeroTroops(),hanlik:'',castleTheme:'' as ''|'classic'|'voyager'|'palace',founded:false,introSeen:false,tourDone:false,coachFlags:{keep0:false,keep1Workers:false,autoTrain:false},tipsMuted:false,notifyPrefs:{raids:true,march:true,build:true,train:true,daily:true,quietHours:true},capital:home,capitalMoveDay:-1,commander:0,adWorkers:0,askedQuiz:[] as string[],correctQuiz:[] as string[],quizCycle:0,quizPending:'',quizTicket:false,quizExtras:[] as string[],quizDefer:{} as Record<string,number>,
 entitlements:defaultEntitlements() as Entitlements,
 delivery93:[0,0,0,0],speedCredits93:0,travelCredits93:0,video93:{shown:0,requested:0,completed:0,delivered:0,free:0},
 buildSpeedDaily:{day:0,total:0,sites:{} as Record<string,number>},
 rewardLimits91:normalizeRewards91(null),
 march2:null as March|null,
 warHistory:[] as WarLogEntry[],
 regionsAwarded:[] as string[],
 envoys:[] as number[],envoyExpiry:{} as Record<number,number>,envoyTrip:null as EnvoyTrip|null,
 buyoutSeed:'',buyoutRejected:[] as number[],goldBuyoutOffers:{} as Record<number,EnvoyOutcome&{expiresAt:number}>,
 botBuyoutsCount:0,nextBotBribeAt:0,
 scoutedIds:[] as number[],scoutTargetId:0,
 refCode:genRefCode(),invitedCount:0,claimedRef:false,spoilsDoubled:false,chestsEarned:0,
 allyShield:0,istanbul:0,cache:0,expedition:{route:0,end:0,day:0},wins:0,weekly:0,week:0,
 owned:[home],bag:[50,50,50,50],troops:zeroTroops(),
 levels:starterLevels(),
 last:now.value,bank:[0,0,0,0],scout:0,chests:0,points:0,xp:0,day:0,daily:[0,0,0],claimed:false,chain:0,startedAt:0,loginDays:1,lastLoginDay:0,istanbulConqueredAt:0,bonus:false,bell:true,quiz:0,boost:false,
 quiz98:0,finalBoost98:false,
 fatih:{rumeli:false,donanma:false,halic:false,mancinik:false,dis_sur:false,ic_kale_1:false,ic_kale_2:false,fatih_son:false,lagimci:false,sahi:false} as Record<string,boolean>,
 uprising:createUprisingState() as UprisingState,
 fatihFinaleSeen:false,
 war:null as War|null,jobs:[] as Job[],training:[] as Training[],march:null as March|null,permits:0,crowned:[] as number[],firstCrowned:[] as number[],helper:0,ads:0,edict:0,edictUntil:0,
 world:newRealm([home],now.value)
}

function migrate(v:any){
 const isExisting=!!v&&Array.isArray(v.owned)&&v.owned.length>0
 const state:typeof defaults={...defaults,...v,fatih:{...defaults.fatih,...(v.fatih||{})}}
 state.quiz98=Number.isInteger(v.quiz98)?Math.min(20,Math.max(0,v.quiz98)):0
 state.finalBoost98=v.finalBoost98===true
 if(state.fatih.sahi&&v.fatih?.dis_sur===undefined)state.fatih.dis_sur=true
 if(!Array.isArray(v.prepared44))state.prepared44=cities44.filter(p=>state.owned.includes(provinceCenterByProvince.get(p)!))
 state.victory47=v.victory47?{series:0,weekly:0,mission:0,...v.victory47}:{series:Math.floor(Math.max(0,state.wins)/3),weekly:state.weekly>=5?1:0,mission:0}
 state.victory47.bank=Math.max(0,Math.trunc(v.victory47?.bank??Math.max(0,Math.floor(state.wins/3)-state.victory47.series)))
 state.neglect46={day:0,count:0,penalized:false,...(v.neglect46||{})}
 state.ports46={...(v.ports46||{})};state.yards46={...(v.yards46||{})}
 state.designs46=Array.isArray(v.designs46)?[...new Set([0,...v.designs46.filter((i:number)=>i===1||i===2)])]:[0]
 state.ship46=state.designs46.includes(v.ship46)?v.ship46:0
 state.navy45=Math.max(1,Math.min(5,Math.trunc(v.navy45)||1))
 state.hull45=typeof v.hull45==='number'?Math.max(0,Math.min(100,v.hull45)):100
 ensureFleet(state)
 syncHarborShips(state, Number(state.levels?.keep)||0, true)
 state.notifyPrefs={raids:true,march:true,build:true,train:true,daily:true,quietHours:true,...(v.notifyPrefs||{})}
 state.entitlements={...defaultEntitlements(),...(v.entitlements||{})}
 state.delivery93=[0,1,2,3].map(i=>Math.max(0,Math.trunc(Number(v.delivery93?.[i])||0)))
 state.speedCredits93=Math.max(0,Number(v.speedCredits93)||0)
 if(v?.buildSpeedDaily&&typeof v.buildSpeedDaily==='object'&&v.buildSpeedDaily.day===rewardDay91()){
  const sites={...(v.buildSpeedDaily.sites||{})}
  const rawTotal=Math.max(0,Math.trunc(Number(v.buildSpeedDaily.total)||0))
  const sumSites=Object.values(sites).reduce((acc:number,n:any)=>acc+Math.max(0,Math.trunc(Number(n)||0)),0)
  state.buildSpeedDaily={day:v.buildSpeedDaily.day,total:Math.min(5,Math.max(rawTotal,sumSites)),sites}
 }else{
  state.buildSpeedDaily={day:rewardDay91(),total:0,sites:{}}
 }
 state.travelCredits93=Math.max(0,Number(v.travelCredits93)||0)
 state.video93={shown:0,requested:0,completed:0,delivered:0,free:0,...v.video93}
 state.rewardLimits91=normalizeRewards91(v.rewardLimits91)
 state.uprising=normalizeUprisingState(v?.uprising)
 state.fatihFinaleSeen=Boolean(v?.fatihFinaleSeen)
 if(!Array.isArray(state.warHistory))state.warHistory=[]
 if(!Array.isArray(state.regionsAwarded))state.regionsAwarded=[]
 if(state.march2&&Array.isArray(state.march2.troops)){state.march2.queue95=true;state.march2.troops=Array.from({length:ARMY_ROSTER.length},(_,i)=>Number(state.march2!.troops[i])||0)}
 else state.march2=null
 state.projects44={...(v.projects44||{})}
 state.auto44=Boolean(v?.auto44)
 state.autoUnit44=Number.isInteger(v?.autoUnit44)&&v.autoUnit44>=0&&v.autoUnit44<ARMY_ROSTER.length?v.autoUnit44:0
 state.record44={defended:0,tactics:0,quizRight:0,navalWins:0,bestStreak:0,islandsWon:0,ambushSurvived:0,maxMen:0,diplomaticWins:0,...(v.record44||{})}
 if(!Array.isArray(state.medals44))state.medals44=[]
 if(!Array.isArray(state.awarded43))state.awarded43=[]
 state.firstCrowned=[...new Set([...(Array.isArray(v?.firstCrowned)?v.firstCrowned:[]),...(Array.isArray(state.crowned)?state.crowned:[]),...(Array.isArray(state.awarded43)?state.awarded43:[])])]
 if(!state.crowned.includes(state.flag43))state.flag43=0
 if(!state.origin42)state.origin42=district(state.owned[0])?.province_id||1
 if(isExisting&&v.founded===undefined)state.founded=true
 state.tourDone=typeof v?.tourDone==='boolean'?v.tourDone:isExisting
 state.castleTheme=(v?.castleTheme==='classic'||v?.castleTheme==='voyager'||v?.castleTheme==='palace')?v.castleTheme:''
 const rawCoach=v?.coachFlags&&typeof v.coachFlags==='object'?v.coachFlags:null
 state.coachFlags={
  keep0:rawCoach?Boolean(rawCoach.keep0):(isExisting&&(v?.levels?.keep||0)>=1),
  keep1Workers:rawCoach?Boolean(rawCoach.keep1Workers):(isExisting&&(v?.levels?.keep||0)>=1),
  autoTrain:rawCoach?Boolean(rawCoach.autoTrain):isExisting,
 }
 if(!state.capital||!district(state.capital))state.capital=state.owned[0]||home
 if(typeof state.capitalMoveDay!=='number')state.capitalMoveDay=-1
 if(typeof state.xp!=='number'||!Number.isFinite(state.xp))state.xp=Math.max(0,(state.owned.length-1)*35)
 if(typeof state.commander!=='number'||state.commander<0||state.commander>=COMMANDER_CLASSES.length)state.commander=0
 if(typeof state.adWorkers!=='number'||state.adWorkers<0)state.adWorkers=0
 if(!Array.isArray(state.askedQuiz))state.askedQuiz=[]
 if(!Array.isArray(state.correctQuiz))state.correctQuiz=[]
 state.quizPending=typeof v?.quizPending==='string'?v.quizPending:''
 state.quizTicket=v?.quizTicket===true
 state.quizExtras=Array.isArray(v?.quizExtras)?v.quizExtras.filter((id:unknown)=>typeof id==='string').slice(-20):[]
 state.quizCycle=Math.max(0,Math.min(1,Math.trunc(Number(v?.quizCycle)||0)))
 state.quizDefer=(v?.quizDefer&&typeof v.quizDefer==='object'&&!Array.isArray(v.quizDefer))?Object.fromEntries(Object.entries(v.quizDefer).filter(([k,val])=>typeof k==='string'&&Number.isFinite(Number(val))).map(([k,val])=>[k,Number(val)])):{}
 if(!Array.isArray(state.envoys))state.envoys=[]
 state.buyoutSeed=typeof v?.buyoutSeed==='string'&&v.buyoutSeed?v.buyoutSeed:(state.refCode||('seed-'+(state.origin42||home)))
 state.buyoutRejected=Array.isArray(v?.buyoutRejected)?[...new Set<number>(v.buyoutRejected.map(Number).filter((n:number)=>n>0))]:[]
 const rawOffers=(v?.goldBuyoutOffers&&typeof v.goldBuyoutOffers==='object')?v.goldBuyoutOffers:{}
 const cleanOffers:Record<number,EnvoyOutcome&{expiresAt:number}>={}
 const nowMigOffer=Date.now()
 for(const [k,val] of Object.entries(rawOffers)){
  const id=Number(k),o=val as any
  if(id>0&&o&&o.goldOffer&&o.expiresAt>nowMigOffer&&!state.owned.includes(id)&&!state.buyoutRejected.includes(id)){
   cleanOffers[id]=o
  }
 }
 state.goldBuyoutOffers=cleanOffers
 state.botBuyoutsCount=Math.max(0,Math.trunc(Number(v?.botBuyoutsCount)||0))
 state.nextBotBribeAt=Number.isFinite(Number(v?.nextBotBribeAt))?Math.max(0,Number(v.nextBotBribeAt)):0
 const rawExp=(v?.envoyExpiry&&typeof v.envoyExpiry==='object')?v.envoyExpiry:{}
 const expMap:Record<number,number>={}
 const migNow=Date.now()
 const migTrDay=Math.floor((migNow+10800000)/86400000)
 const rawStart=Number(v?.startedAt)||Number(v?.world?.startedAt)||0
 state.startedAt=rawStart>1600000000000?rawStart:(isExisting?(Number(v?.last)||migNow):migNow)
 state.istanbulConqueredAt=Number(v?.istanbulConqueredAt)>1600000000000?Number(v.istanbulConqueredAt):0
 const prevLoginDay=Math.max(0,Math.floor(Number(v?.lastLoginDay)||0))
 const prevLoginDays=Math.max(1,Math.floor(Number(v?.loginDays)||Number(v?.chain)||1))
 if(prevLoginDay&&prevLoginDay!==migTrDay){
  state.loginDays=prevLoginDays+1
  state.lastLoginDay=migTrDay
 }else{
  state.loginDays=prevLoginDays
  state.lastLoginDay=prevLoginDay||migTrDay
 }
 const migOwned=new Set<number>(state.owned)
 const migUp=new Set<number>(allUprisingDistrictIds(state.uprising))
 const cleanEnvoys:number[]=[]
 for(const eid of state.envoys){
  const nId=Number(eid)
  if(!nId||migOwned.has(nId)||cleanEnvoys.includes(nId))continue
  if(migUp.has(nId)){cleanEnvoys.push(nId);continue}
  const ex=Number(rawExp[nId])
  const expiresAt=Number.isFinite(ex)&&ex>0?ex:(migNow+ENVOY_DURATION_MS)
  if(expiresAt>migNow){
   cleanEnvoys.push(nId)
   expMap[nId]=expiresAt
  }
 }
 // Enforce max 5 active non-uprising envoys cleanly on legacy saves (keep newest 5)
 const nonUpEnvoys=cleanEnvoys.filter(id=>!migUp.has(id))
 if(nonUpEnvoys.length>MAX_ACTIVE_ENVOYS){
  const drop=new Set(nonUpEnvoys.slice(0,nonUpEnvoys.length-MAX_ACTIVE_ENVOYS))
  state.envoys=cleanEnvoys.filter(id=>!drop.has(id))
  for(const did of drop)delete expMap[did]
 }else{
  state.envoys=cleanEnvoys
 }
 state.envoyExpiry=expMap
 if(!Array.isArray(state.scoutedIds))state.scoutedIds=[]
 if(typeof state.scoutTargetId!=='number')state.scoutTargetId=0
 if(!state.refCode)state.refCode=genRefCode()
 if(typeof state.invitedCount!=='number')state.invitedCount=0
 if(typeof state.chestsEarned!=='number')state.chestsEarned=Math.min(state.owned.length,state.chests||0)
 if(v.troops?.length===4&&!v.founded&&v.founded!==false){
  const roster=(a:number[])=>[a[0],a[2],a[1],0,a[3],0,0,0,0,0]
  const old=[0,2,1,4]
  v.troops=roster(v.troops)
  if(state.march?.troops.length===4)state.march.troops=roster(state.march.troops)
  for(const item of state.training)item.type=old[item.type]??item.type
  for(const unit of state.war?.board.soldiers||[])unit.type=old[unit.type]??unit.type
 }
 state.troops=Array.from({length:ARMY_ROSTER.length},(_,i)=>Number(v?.troops?.[i])||0)
 if(state.march&&Array.isArray(state.march.troops))state.march.troops=Array.from({length:ARMY_ROSTER.length},(_,i)=>Number(state.march!.troops[i])||0)
 if(state.war){
  if(!Array.isArray(state.war.usedOrders))state.war.usedOrders=[]
  if(!Array.isArray(state.war.orderHistory))state.war.orderHistory=[]
 }
 if(!v.world){
   state.world=newRealm(state.owned,Date.now())
   if(v.job&&sites[v.job])state.jobs=[{site:v.job,start:Date.now()-1000,end:v.end}]
   if(state.war){
     state.war.next=Date.now()+6000
     state.war.board.tier='akin20'
     if(state.war.status==='active')state.troops=zeroTroops()
   }
   delete (state as any).job;delete (state as any).end
 }
 if(state.commander===4&&state.levels.keep<60)state.commander=0
 if(!state.firstCrowned.length&&state.world.raid){state.world.raid=null;state.world.attackAt=(Math.floor(Date.now()/3600000)+1)*3600000}
 if(!state.world.raid&&(state.world.attackAt%3600000!==0||state.world.attackAt>Date.now()+3600000))state.world.attackAt=(Math.floor(Date.now()/3600000)+1)*3600000
 state.appVersion=releaseMeta.versionName
 state.appBuild=releaseMeta.versionCode
 return state
}

const pristine46=JSON.stringify(defaults)
const raw43=localStorage.getItem(key)
if(raw43&&!localStorage.getItem(key+'-pre47'))try{localStorage.setItem(key+'-pre47',raw43)}catch{}
const parsedSaved=raw43?(()=>{try{return JSON.parse(raw43)}catch{return {}}})():{}
const prevBuild=Number(parsedSaved?.appBuild)||0
const updatedFrom=ref(parsedSaved?.founded&&prevBuild<releaseMeta.versionCode?(parsedSaved?.appVersion||'0.47'):'')
if(raw43&&parsedSaved?.founded&&prevBuild<releaseMeta.versionCode){
 try{localStorage.setItem(key+'-backup-prev',raw43)}catch{}
}
scopeRewards93(cloud.uid)
const s=reactive(migrate(parsedSaved))
// Auto-show the epic first-launch cinematic film to brand-new commanders!
if(!s.founded&&!s.introSeen&&!localStorage.getItem('akin20-film')){
 intro.value=true
 startScreen.value=false
}
syncNoAdsToNative(!!s.entitlements.noAds)
if(s.founded&&new URLSearchParams(location.search).get('play')==='1')startScreen.value=false
if((window as any).Akin){
 const deviceBell=localStorage.getItem('deviceBell22')
 if(deviceBell!==null)s.bell=deviceBell==='1'
 localStorage.setItem('deviceBell22',s.bell?'1':'0')
 watch(()=>s.bell,v=>localStorage.setItem('deviceBell22',v?'1':'0'))
}
watch(s,()=>remember(JSON.stringify(s)),{deep:true,flush:'post'})
const native=(window as any).Akin??(window as any).iosRewards93
syncMotionAttribute()
installLanguageEngine()
function finishIntro(){intro.value=false;s.introSeen=true;localStorage.setItem('akin20-film','1')}
function logWar(entry:Omit<WarLogEntry,'at'>){
 s.warHistory.unshift({at:Date.now(),...entry})
 if(s.warHistory.length>150)s.warHistory.length=150
}
function finishSetup(payload:{hanlik:string,districtId:number}){
 s.hanlik=payload.hanlik
 s.capital=payload.districtId
 s.capitalMoveDay=-1
 s.founded=true
 s.origin42=district(payload.districtId).province_id
 s.owned=[payload.districtId]
 s.buyoutSeed=genRefCode()+'-'+Date.now().toString(36)
 s.buyoutRejected=[]
 s.goldBuyoutOffers={}
 const startProvCount=(groups.find(g=>g.id===s.origin42)?.ids.length)||5
 const bonusBag:[number,number,number,number]=startProvCount>=20?[120,100,70,70]:startProvCount>=13?[70,60,40,40]:startProvCount>=7?[30,30,20,20]:[0,0,0,0]
 const bonusAzap=startProvCount>=20?4:startProvCount>=13?2:0
 const bonusChests=startProvCount>=20?3:startProvCount>=13?2:startProvCount>=7?1:0
 s.bag=[50+bonusBag[0],50+bonusBag[1],50+bonusBag[2],50+bonusBag[3]]
 s.troops=zeroTroops();s.troops[0]=9+bonusAzap;s.auto44=true;s.autoUnit44=0
 if(startProvCount>=20){s.edict=2;s.edictUntil=Date.now()+15*60*1000}
 Object.assign(l,starterLevels())
 s.commander=0
 s.adWorkers=0
 s.askedQuiz=[]
 s.quizDefer={}
 s.startedAt=Date.now()
 s.loginDays=1
 s.lastLoginDay=Math.floor((s.startedAt+10800000)/86400000)
 s.istanbulConqueredAt=0
 s.envoys=[]
 s.envoyExpiry={}
 s.envoyTrip=null
 s.scoutProvince42=payload.districtId?district(payload.districtId).province_id:0
 s.scoutedIds=[]
 s.scoutTargetId=0
 s.chests=bonusChests;s.chestsEarned=bonusChests
 quizFails.value=0;quizLockedSession.value=false;ottomanQ.value=null;quizResult.value=null;currentQuizAnswered.value=false;s.quizCycle=0;s.quizPending='';s.quizTicket=false;s.quizExtras=[];s.quiz=0;s.askedQuiz=[];s.correctQuiz=[];s.quizDefer={}
 try{localStorage.removeItem(QUIZ_ASKED_STORE)}catch{}
 s.bank=[0,0,0,0]
 s.last=Date.now()
 s.world=newRealm([payload.districtId],s.last)
 s.crowned=[]
 s.tourDone=false
 s.coachFlags={keep0:false,keep1Workers:false,autoTrain:false}
 coachStep.value=null;coachPending.value=null
 focus.value=0;target.value=0;site.value='keep'
 tell(L(s.hanlik+' '+district(payload.districtId).name+' kalesinde kuruldu!'+(bonusChests?' Başlangıç telafi bonusu eklendi (+'+bonusChests+' sandık'+(bonusAzap?' · +'+bonusAzap+' Azap':'')+(startProvCount>=20?' · 15 dk Talim':'')+').':' 50’şer başlangıç malzemesi eklendi.'), s.hanlik+' founded in '+district(payload.districtId).name+'!'+(bonusChests?' Starter bonus applied (+'+bonusChests+' chest'+(bonusAzap?' · +'+bonusAzap+' Azap':'')+(startProvCount>=20?' · 15m Drill':'')+').':' 50 of each starter resource granted.')))
 window.setTimeout(()=>{if(!modal.value&&!hubOpen.value&&!intro.value&&!startScreen.value)tourOpen.value=true},420)
}

function closeQuiz(){
 modal.value=''
 if(quizResult.value||currentQuizAnswered.value){
  ottomanQ.value=null
  quizResult.value=null
  currentQuizAnswered.value=false
 }
}
function openModal(kind:ModalKind){
 if(hubOpen.value)hubOpen.value=false
 if(kind==='quiz'&&(s.boost||s.march||s.war)){
  playSfx('select')
  return tell(s.boost?'Tarih bonusun hazır · +%15':'Yeni soru için seferin bitmesini bekle')
 }
 playSfx('select')
 if(kind==='quiz'&&modal.value!=='quiz'){
  if(!ottomanQ.value||quizResult.value||currentQuizAnswered.value)nextHistory()
 }
 modal.value=modal.value===kind?'':kind
 if(kind==='army'&&modal.value==='army'&&!s.coachFlags?.autoTrain&&!tourOpen.value&&!coachStep.value){
  window.setTimeout(()=>{
   if(modal.value==='army'&&!s.coachFlags?.autoTrain&&!tourOpen.value)coachStep.value='autotrain'
  },260)
 }
}
function closeTour(stepId?:TourStepId){
 if(stepId){
  if(stepId==='keep')s.coachFlags.keep0=true
  if(stepId==='workers')s.coachFlags.keep1Workers=true
  if(stepId==='autotrain')s.coachFlags.autoTrain=true
  coachStep.value=null
  return
 }
 tourOpen.value=false
 coachStep.value=null
 s.tourDone=true
}
function handleTourAction(stepId:TourStepId){
 if(stepId==='info'){
  hudExpanded.value=true
  resetHudAutoClose()
  return
 }
 if(stepId==='map'){
  modal.value=''
  switchStage('map')
  return
 }
 if(stepId==='envoy'||stepId==='siege'){
  pickRegion(0)
  switchStage('map')
  modal.value='targets'
  return
 }
 if(stepId==='quiz'){
  if(!s.boost&&!s.march&&!s.war)openModal('quiz')
  else tell(s.boost?L('Tarih bonusun zaten hazır (+%15)!','Your History bonus is already active (+15%)!'):L('Sefer bitince yeni tarih sorusu açılır.','A new question unlocks after your march.'))
  return
 }
 if(stepId==='treasury'){
  modal.value='treasury'
  return
 }
 if(stepId==='army'||stepId==='autotrain'){
  modal.value='army'
  return
 }
 if(stepId==='keep'){
  site.value='keep'
  modal.value='build'
  return
 }
 if(stepId==='workers'){
  const pick=Object.keys(sites).find(k=>k!=='keep'&&!lockedSites.value[k]&&!jobs.value[k]&&l[k]<81)||'farm'
  site.value=pick
  modal.value='build'
  return
 }
 if(stepId==='istanbul'){
  modal.value='istanbul'
 }
}
function openBuilding(id:string){
 site.value=id
 playSfx('click')
 modal.value='build'
}
// A dock action replaces the previous panel without changing the expedition itself.
function leaveDockPanel(event:MouseEvent){
 const button=(event.target as Element)?.closest<HTMLButtonElement>('button.dock-tile')
 if(!button||button.disabled)return
 const dest=button.dataset.tour
 if(coachStep.value)closeTour(coachStep.value)
 if(modal.value==='quiz')closeQuiz()
 if(dest==='harbor')modal.value=''
 if(dest!=='meydan')hubOpen.value=false
 if(dest!=='harbor'){
  harborOpen46.value=false
  pendingNavalTargetId.value=0
 }
 medalsOpen44.value=false
 cityOpen44.value=false
 capitalInfoOpen.value=false
 briefTargetId.value=0
 autoMenuOpen.value=false
 infoTip.value=null
 mapCardId.value=0
}
function switchStage(view:'castle'|'map'){
 stageView.value=view
 modal.value=''
 playSfx('select')
}

function grantChests(n:number,guaranteed=false):number{
 const raw=Math.max(0,Math.trunc(n))
 if(raw<=0)return 0
 let add=0
 if(guaranteed){
  add=raw
 }else{
  // Exact -20% chest drop reduction across every gameplay event (80% per chest)
  for(let i=0;i<raw;i++)if(Math.random()<0.80)add++
 }
 if(add>0){s.chests+=add;s.chestsEarned+=add}
 return add
}
function discover(){
 if(now.value<s.cache)return
 s.cache=Date.now()+3*3600000
 const c=grantChests(1)
 const paid=loot([12,9,8,6]);s.xp+=20
 playSfx(c?'chest':'coin')
 tell('Gizli hazine · '+(c?'+1 sandık · ':'')+'+20 XP · +'+paid.join(' / +'))
}
const expeditionDay=()=>Math.floor((Date.now()+10800000)/86400000)
function embark(route:number){
 const x=s.expedition,cost=[15,35,60][route]
 if(x.end||x.day===expeditionDay()||!cost)return
 if(s.bag[1]<cost)return tell('Erzak eksik · Otomatik üretimi bekle veya sandık aç.')
 s.bag[1]-=cost;x.route=route;x.end=Date.now()+[15,45,90][route]*60000
 playSfx('horn');reminders()
}
function recover(){
 const x=s.expedition
 if(!x.end||Date.now()<x.end)return
 const want=[1,2,4][x.route]
 const got=grantChests(want,true)
 const goldSub=(want-got)*45
 if(goldSub>0)gain([goldSub,Math.round(goldSub*.7),Math.round(goldSub*.6),Math.round(goldSub*.5)])
 s.xp+=want*15;x.end=0;x.day=expeditionDay()
 playSfx(got?'chest':'coin')
 tell(got?'Kayıp Sancak · +'+got+' sandık'+(goldSub?' +'+goldSub+'🪙':''):'Kayıp Sancak · +'+goldSub+'🪙')
 reminders()
}

;(window as any).restoreAkin=(raw:string)=>{
 try{
  const input=JSON.parse(raw)
  if(!input||input.war!==null||input.march||!input.levels||!input.owned)throw Error()
  const v=migrate(input)
  const numeric=(x:unknown)=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=Number.MAX_SAFE_INTEGER
  const uint=(x:number)=>Number.isSafeInteger(x)&&numeric(x)
  const ids=(a:number[])=>Array.isArray(a)&&a.length<=973&&a.every(id=>district(id))
  const r=v.world
  if(!v.expedition||![v.expedition.route,v.expedition.end,v.expedition.day,v.istanbul,v.cache].every(uint)||v.expedition.route>2||!ids(v.owned)||!v.owned.length||!v.owned.includes(v.capital)||!Array.isArray(r.lands)||r.lands.length!==4||!r.lands.every(ids)||
    new Set([...v.owned,...r.lands.flat()]).size!==v.owned.length+r.lands.flat().length||
    !Array.isArray(r.log)||!r.log.every(x=>typeof x==='string')||
    (r.raid&&(!v.owned.includes(r.raid.id)||(r.raid.bot!==-1&&!factions[r.raid.bot])||!uint(r.raid.strength)||r.raid.strength>145||!uint(r.raid.end)))||
    !Object.keys(sites).every(k=>uint(v.levels[k])&&v.levels[k]<=81)||
    ![v.bag,v.troops,v.daily,v.bank].every(a=>Array.isArray(a)&&a.length===(a===v.daily?3:a===v.troops?types.length:4)&&a.every(numeric))||
    !v.troops.every(uint)||v.troops.reduce((a,b)=>a+b,0)>504||
    ![r.turn,r.next,r.attackAt,v.helper,v.permits,v.edict,v.edictUntil,v.ads,v.week,v.weekly,v.wins,v.last,v.scout,v.points,v.day,v.chain,v.chests,v.quiz].every(uint)||
    !Array.isArray(v.crowned)||!v.crowned.every(x=>province(x))||
    !Array.isArray(v.jobs)||v.jobs.length>Object.keys(sites).length||!v.jobs.every(j=>Object.keys(sites).includes(j.site)&&uint(j.start)&&uint(j.end))||
    !Array.isArray(v.training)||v.training.length>504||!v.training.every(t=>uint(t.type)&&t.type<types.length&&uint(t.slot)&&t.slot<504&&uint(t.end))||
    ![v.claimed,v.bonus,v.boost].every(k=>typeof k==='boolean'))throw Error()
  const save=Object.fromEntries(Object.keys(defaults).map(k=>[k,v[k as keyof typeof defaults]]))
  localStorage.setItem(key+'-before-restore',JSON.stringify(s))
  remember(JSON.stringify({...save,bell:s.bell}))
  location.reload()
 }catch{tell('Yedek okunamadı. Telefon kaydı korundu.')}
}

const alarms=new Map<number,number>()
function reminders(){
 if(!native?.remind)return
 const np=s.notifyPrefs||{raids:true,march:true,build:true,train:true,daily:true,quietHours:true}
 const muteQuiet=(ts:number)=>{
  if(!ts||!np.quietHours)return ts
  const h=new Date(ts).getHours()
  return (h>=22||h<8)?0:ts
 }
 const date=new Date();date.setHours(33,0,0,0)
 const times=[
  0,
  np.daily?s.scout:0,
  np.daily?date.getTime():0,
  np.march?(s.march?.end||s.march2?.end||0):0,
  np.raids&&s.firstCrowned.length>0?s.world.attackAt:0,
  ...Object.keys(sites).map(k=>np.build?(s.jobs.find(j=>j.site===k)?.end||0):0),
  ...Array.from({length:16},(_,i)=>np.train?(s.training.find(t=>t.slot===i)?.end||0):0),
  np.daily?s.expedition.end:0,
  ...[...coast46].map(id=>np.build?(s.ports46[id]?.end||0):0),
  ...[1,2].map(id=>np.build?(s.yards46[id]||0):0),
  ...Array.from({length:82},(_,id)=>np.build?(s.projects44[id]||0):0)
 ]
 times.forEach((v,i)=>{
  const at=s.bell?muteQuiet(v):0
  if(alarms.get(i)!==at){native.remind(i,at);alarms.set(i,at)}
 })
}
function toggleNotifyPref(key:'raids'|'march'|'build'|'train'|'daily'|'quietHours'){
 s.notifyPrefs[key]=!s.notifyPrefs[key]
 reminders()
 playSfx('click')
}
window.addEventListener('bell-permission',()=>{s.bell=native.allows();reminders();tell(s.bell?'Bildirimler açık':'Telefon ayarlarından bildirim izni verebilirsin')})
function bell(){if(s.bell){s.bell=false;reminders()}else if(native?.optIn){native.optIn()}else{s.bell=true;reminders()}}
let timeout=0
function tell(msg:string){notice.value=translateText(msg);clearTimeout(timeout);timeout=window.setTimeout(()=>notice.value='',2900)}
// Balanced weather cycle changing every 90 seconds (50% sunny, rotating through mist, rain, snow, storm)
const sky=computed(()=>s.war?.board?.sky??WEATHER_SEQUENCE[Math.floor(now.value/90000)%WEATHER_SEQUENCE.length])
const weatherInfo=computed(()=>WEATHER_META[sky.value]||WEATHER_META[0])
provide('sky15',sky)
provide('wear18',computed(()=>{
 const maxT=s.owned.length>=6?'palace':s.owned.length>=3?'voyager':'classic'
 const chosen=s.castleTheme
 if(chosen==='classic')return 'classic'
 if(chosen==='voyager'&&s.owned.length>=3)return 'voyager'
 if(chosen==='palace'&&s.owned.length>=6)return 'palace'
 return maxT
}))

const l=s.levels
function alignBuildings(){
 for(const key of Object.keys(sites)){
  if(key==='keep')continue
  const minK=siteMinKeep[key]||1
  const unlocked=l.keep>=minK
  const saved=Math.max(s.stored42[key]||0,l[key]||0)
  const ceiling=unlocked?l.keep:0
  const floor=unlocked?siteStartLevel(key):0
  l[key]=unlocked?Math.min(ceiling,Math.max(saved,floor)):0
  if(saved>ceiling)s.stored42[key]=saved
  else delete s.stored42[key]
 }
}
alignBuildings()
const total=(a:number[])=>a.reduce((a,b)=>a+b,0)
const army=computed(()=>total(s.troops))
// Expedition army capacity scales up at EVERY castle level! (keep=0 still holds all 9 starter troops)
const armyCapacity91=computed(()=>9+2*l.keep+l.house)
const capacity=computed(()=>armyCapacity91.value*(s.entitlements.secondArmy?2:1))
const deployedCount91=computed(()=>total(s.march?.troops||[])+total(s.march2?.troops||[])+(s.war?.status==='active'&&!s.war.board.defending?s.war.board.soldiers.length:0))
function expeditionTroops91(){
 if(!s.entitlements.secondArmy)return s.troops.slice()
 let room=armyCapacity91.value
 return s.troops.map(n=>{const take=Math.min(n,room);room-=take;return take})
}
const population=computed(()=>18+l.house*8+total(Object.values(l)))
const DISTRICT_POP_MAP=new Map<number,number>(all.map(d=>{
 const area=Number((d as any).area)||400
 return [d.id,Math.min(2500,Math.max(600,Math.round(850+area*0.45)))]
}))
const TOTAL_DISTRICT_POP=all.reduce((sum,d)=>sum+(DISTRICT_POP_MAP.get(d.id)||850),0)
const MAX_CASTLE_POP=18+81*8+11*81
const REALM_POP_MAX=TOTAL_DISTRICT_POP+81*12000+7*45000+250000+MAX_CASTLE_POP
const realmPop=computed(()=>{
 let districts=0
 for(let i=0;i<s.owned.length;i++)districts+=DISTRICT_POP_MAP.get(s.owned[i])||850
 const provinces=s.crowned.length*12000
 const regions=completedRegions(s.crowned).length*45000
 const istanbul=s.owned.includes(istanbulId)?250000:0
 const castle=population.value
 const totalPop=districts+provinces+regions+istanbul+castle
 return {
  total:totalPop,
  districts,
  provinces,
  regions,
  istanbul,
  castle,
  provinceBonus:provinces+regions+istanbul,
  provinceBonusMax:81*12000+7*45000+250000,
  districtMax:TOTAL_DISTRICT_POP,
  castleMax:MAX_CASTLE_POP,
  max:REALM_POP_MAX,
 }
})
const rank=computed(()=>getRank(s.owned.length))
const baseWorkers=computed(()=>Math.min(5,3+Number(l.keep>=3)+Number(l.keep>=5)))
const maxAdWorkers=computed(()=>Math.max(0,5-baseWorkers.value))
const workers=computed(()=>Math.min(5,baseWorkers.value+s.adWorkers))
const edict=computed(()=>s.edictUntil>now.value?s.edict:0)
function reconcileTroops(){
 if(s.war?.status==='active')return
 let slots=Math.max(0,capacity.value-deployedCount91.value-s.training.length)
 for(let i=types.length-1;i>=0;i--){
  const live=isTroopUnlocked(i,l.keep,s.owned.length,s.fatih.sahi)?Math.min(slots,s.troops[i]):0
  s.reserve42[i]+=s.troops[i]-live;s.troops[i]=live;slots-=live
 }
 for(const u of types){
  if(!slots)break
  if(!isTroopUnlocked(u.id,l.keep,s.owned.length,s.fatih.sahi))continue
  const count=Math.min(slots,s.reserve42[u.id])
  s.reserve42[u.id]-=count;s.troops[u.id]+=count;slots-=count
 }
}
function rotateTroop(i:number){
 if(s.war||s.march||!s.troops[i])return tell('Önce seferi tamamla.')
 const alt=s.reserve42.findIndex((n,j)=>j!==i&&n>0&&unlockedUnits.value[j])
 if(alt>=0){
  s.troops[i]--;s.reserve42[i]++;s.troops[alt]++;s.reserve42[alt]--
  tell(L(types[alt].shortName+' göreve katıldı.',translateText(types[alt].shortName)+' joined active duty.'))
 }else{
  s.troops[i]--;gain([Math.floor(scaledTypes.value[i].cost/2),Math.floor(scaledTypes.value[i].food/2)])
  tell(L('Bir asker terhis edildi. Eğitim bedelinin yarısı depoya döndü.','One squad disbanded. Half of training cost refunded.'))
 }
}
const activeCommander=computed(()=>COMMANDER_CLASSES[s.commander]||COMMANDER_CLASSES[0])
const unlockedUnits=computed(()=>types.map((_,i)=>isTroopUnlocked(i,l.keep,s.owned.length,!!s.fatih.sahi)))
const unlockedClassCount=computed(()=>unlockedUnits.value.filter(Boolean).length)
// Strict barracks/army check: if player has NO musketeers or cannons trained, enemy defense/raiders don't use them either!
const playerHasMusket=computed(()=>(s.troops[2]+s.troops[7])>0||((s.march?.troops[2]||0)+(s.march?.troops[7]||0))>0||(s.war?.board.soldiers.some(u=>u.type===2||u.type===7)??false))
const playerHasCannon=computed(()=>(s.troops[4]+s.troops[9])>0||((s.march?.troops[4]||0)+(s.march?.troops[9]||0))>0||(s.war?.board.soldiers.some(u=>u.type===4||u.type===9)??false))
reconcileTroops()
watch(()=>[...s.troops,capacity.value,s.training.length,s.war?.status,s.march?.id,s.march2?.id,l.keep,s.fatih.sahi],reconcileTroops)
const CAPITAL_MAX_KM=300
// Honorifics are derived from the existing conquest record, independent of combat ranks.
const throne=computed(()=>{
 const won=!!(s.fatih.fatih_son||s.istanbulConqueredAt||s.owned.includes(istanbulId))
 const count=new Set(s.firstCrowned.filter(id=>id!==34)).size
 const steps=[
  {min:0,name:L('Bey','Bey')},{min:1,name:L('Gazi','Ghazi')},
  {min:8,name:L('Hüdavendigâr','Hüdavendigâr')},{min:20,name:L('Yıldırım','Thunderbolt')},
  {min:40,name:L('Sultan','Sultan')},{min:60,name:L('Han','Khan')},
  {min:80,name:L('Padişah','Padishah')},{min:81,name:L('Fatih','The Conqueror')}
 ]
 const index=won?steps.length-1:steps.filter(x=>x.min<=count).length-1
 return {won,count,steps,index,title:steps[index].name,next:steps[index+1]}
})
const canMoveCapitalToday=computed(()=>s.capitalMoveDay!==s.day)
const ownedProvinceCapitals=computed(()=>{
 const cap=s.capital||s.owned[0]||home
 const list=groups
  .filter(g=>{const cid=provinceCenterByProvince.get(g.id);return !!cid&&owned.value.has(cid)})
  .map(g=>{
   const cid=provinceCenterByProvince.get(g.id)!
   const km=cid===cap?0:distance(cap,cid)
   return {id:cid,name:district(cid).name,province:g.name,km,isCurrent:cid===cap,inRange:km<=CAPITAL_MAX_KM}
  })
  .sort((a,b)=>Number(b.isCurrent)-Number(a.isCurrent)||a.km-b.km)
 const nearest=list.find(x=>!x.isCurrent&&x.inRange)
 return list.map(x=>({...x,isNearest:!!nearest&&x.id===nearest.id}))
})
const moveNotice=computed(()=>{
 const options=ownedProvinceCapitals.value.filter(c=>!c.isCurrent)
 if(!options.length)return L('Taşınmak için başka bir il merkezi fethet.','Capture another provincial capital to relocate.')
 if(s.world.raid||s.war||s.march||s.march2)return L('Sefer veya kuşatma bitince taşınabilirsin.','Wait until the march or siege ends.')
 if(!canMoveCapitalToday.value)return L('Bugünkü hakkını kullandın. Yarın yeniden açılır.','Daily move used. Available again tomorrow.')
 if(!options.some(c=>c.inRange))return L('300 km içinde başka bir il merkezi fethet.','Capture another provincial capital within 300 km.')
 return ''
})
function requestMoveCapital(id:number){
 const cap=s.capital||s.owned[0]||home
 if(!owned.value.has(id)||!provinceCenterSet.has(id))return tell('Başkent yalnızca fethedilmiş bir il merkezine taşınabilir.')
 if(id===cap)return
 if(s.world.raid||s.war||s.march||s.march2)return tell(L('Sefer veya kuşatma sırasında başkent taşınamaz.','Cannot relocate during a march or siege.'))
 if(s.capitalMoveDay===s.day){playSfx('error');return tell('Başkent günde yalnızca 1 kez taşınabilir. Yarın tekrar deneyebilirsin.')}
 const km=distance(cap,id)
 if(km>CAPITAL_MAX_KM){playSfx('error');return tell('Bu il merkezi '+km+' km uzakta! Başkent en fazla '+CAPITAL_MAX_KM+' km mesafedeki en yakın fethedilmiş il merkezine taşınabilir.')}
 const d=district(id)
 capitalPrompt.value={id,name:d.name,province:province(d.province_id)||''}
}
function moveCapitalTo(id:number){
 const cap=s.capital||s.owned[0]||home
 if(!owned.value.has(id)||!provinceCenterSet.has(id))return tell('Başkent yalnızca fethedilmiş bir il merkezine taşınabilir.')
 if(id===cap)return
 if(s.world.raid||s.war||s.march||s.march2)return tell(L('Sefer veya kuşatma sırasında başkent taşınamaz.','Cannot relocate during a march or siege.'))
 if(s.capitalMoveDay===s.day){playSfx('error');return tell('Başkent günde yalnızca 1 kez taşınabilir. Yarın tekrar deneyebilirsin.')}
 const km=distance(cap,id)
 if(km>CAPITAL_MAX_KM){playSfx('error');return tell('Bu il merkezi '+km+' km uzakta! Başkent en fazla '+CAPITAL_MAX_KM+' km mesafedeki en yakın fethedilmiş il merkezine taşınabilir.')}
 s.capital=id
 s.capitalMoveDay=s.day
 capitalPrompt.value=null
 playSfx('horn')
 tell('Başkent '+district(id).name+' ('+province(district(id).province_id)+') il merkezine taşındı! ('+km+' km · Günde 1 kez)')
}
const fatihDoneCount=computed(()=>istanbulPrepsCount(s.fatih))
const canBesiegeIstanbul=computed(()=>istanbulReady(s.fatih)&&plan.value.completed===80&&(s.uprising.finished||s.uprising.defeated>=UPRISING_REQUIRED_COUNT))
const armyScale=computed(()=>getArmyScale(l.keep))
const totalMenInCastle=computed(()=>headcountOf(army.value,l.keep))
const regionDefPct=computed(()=>regionDefenseBonusPct(s.crowned))
const insignia=computed(()=>s.flag43?banner(s.flag43,s.master43[s.flag43],s.crowned.includes(s.flag43)):null)
const boost43=(art:number)=>insignia.value?.art===art?insignia.value.strength/100:0
const missionOrder=computed(()=>s.day%5)
const missionText=computed(()=>s.mission43===s.day?'Günün emri tamamlandı · 2 sandık alındı':
 'İlk emrin '+['Hücum','Kuleleri sustur','Kalkan düzeni','Baraj / Mehter','Hilal / Kıskaç'][missionOrder.value]+' ile fethet veya kaleni savun · +2 sandık')
function equip43(id:number){
 if(s.war||s.march||!s.crowned.includes(id))return
 settle();s.flag43=id;playSfx('horn');tell(banner(id,s.master43[id]||0,true).title+' kuşanıldı.')
}
function win43(a:War){
 let prize=0
 const id=s.flag43
 if(id){
  const wins=s.master43[id]||0
  if(wins<6){
   s.master43[id]=wins+1
   if(star(wins+1,true)>star(wins,true)){prize++;a.board.ribbon43=banner(id,wins+1,true).title+' · '+star(wins+1,true)+' yıldız'}
  }
 }
 if(s.mission43!==s.day&&(a.board.defending||(a.board.open43??a.orderHistory[0])===missionOrder.value)){
  s.mission43=s.day;prize+=2
  a.board.ribbon43=[a.board.ribbon43,'Günün emri'].filter(Boolean).join(' · ')
 }
 return prize
}
const power=computed(()=>
 Math.min(160,2*l.house)+
 Math.min(180,Math.floor(s.points/60)*2)+
 4*Math.max(0,l.keep-1)+
 rank.value.current.powerBonus+
 activeCommander.value.allPowerBonus+
 (s.fatih.rumeli?8:0)+Math.round(boost43(0)*100)
)
const armor=computed(()=>Math.min(52,Math.round(l.fence*.94+Math.max(0,l.keep-1)*0.45+activeCommander.value.armorBonus)))
// Base Keep defense HP table — strictly positive even at Keep Lv. 0 (0→1200, 1→1600, 2→2100, 5→3500, 10→6000)
function keepBaseDefenseHp(keepLv:number):number{
 const k=Math.max(0,Math.trunc(Number(keepLv)||0))
 if(k===0)return 1200
 if(k===1)return 1600
 if(k===2)return 2100
 if(k<=5)return Math.round(2100+(k-2)*(1400/3))
 return 1000+k*500
}
function structure(k:string,n=l[k]){return k==='keep'?keepBaseDefenseHp(n):(!n?0:(k==='fence'?160:65)*n)}
const deployment=computed(()=>s.march?.troops||zeroTroops())
const defense=computed(()=>total(Object.keys(sites).map(k=>structure(k))))
const jobs=computed(()=>Object.fromEntries(s.jobs.map(j=>[j.site,left(j.end)])))
function selectCommander(id:number){
 const cmd=COMMANDER_CLASSES[id]
 if(!cmd)return
 if(l.keep<cmd.minKeep)return tell(cmd.title+' için İç Kale Sv. '+cmd.minKeep+' gerekli!')
 s.commander=id
 playSfx('select')
 tell(cmd.title+' göreve atandı! ('+cmd.specialty+')')
}
const duration=computed(()=>{
 const n=l[site.value]
 if(site.value==='keep'){
  // ~20-day active conquest curve: raw 0->80 = 604.3h (25.2d); with daily speedups ~20.1d
  // Lv.0->7 brisk (5->140m), Lv.8->80 smooth linear (2.5h->13.7h)
  const mins=n<=0?5:n<=7?Math.round(5*(1.61**n)):Math.min(840,Math.round(140+(n-7)*9.5))
  return mins*60000*(1-boost43(6))
 }
 return Math.round(2*1.72**Math.min(n,7)*1.021**Math.max(0,n-7))*60000*(1-boost43(6))
})
function spanTime(ms:number){
 const m=Math.ceil(ms/60000)
 return [m>=1440?Math.floor(m/1440)+' gün':'',m>=60&&m%1440>=60?Math.floor(m%1440/60)+' sa':'',m%60?m%60+' dk':''].filter(Boolean).join(' ')
}
const lockedSites=computed(()=>Object.fromEntries(Object.keys(sites).map(k=>[k,k!=='keep'&&l[k]===0&&l.keep<(siteMinKeep[k]||1)])))
// Reconcile Keep upgrade permits strictly from FIRST-EVER conquered provinces (no duplicate permits from re-conquest!)
const keepPermits=computed(()=>Math.max(s.permits,Math.max(0,Math.min(81,s.firstCrowned.length)-l.keep-Number(s.jobs.some(j=>j.site==='keep')))))
function syncPermits(){
 const keepBuilding=Number(s.jobs.some(j=>j.site==='keep'))
 const earnedCap=Math.min(81,s.firstCrowned.length)
 const needed=Math.max(0,earnedCap-l.keep-keepBuilding)
 if(s.permits<needed)s.permits=needed
}
function syncScore(){
 s.points=computeGeneralScore(s)
}
const KEEP_MATERIAL_MAX_GAP=2
const keepMinMaterialLevel=computed(()=>Math.max(0,l.keep-KEEP_MATERIAL_MAX_GAP))
const keepLaggingBuildings=computed(()=>{
 const req=keepMinMaterialLevel.value
 if(req<=0)return []
 return Object.keys(sites)
  .filter(k=>k!=='keep'&&l.keep>=(siteMinKeep[k]||1)&&(l[k]||0)<req)
  .map(k=>({id:k,name:sites[k][0],cur:l[k]||0,req}))
  .sort((a,b)=>a.cur-b.cur||a.id.localeCompare(b.id))
})
const blocked=computed(()=>{
 if(jobs.value[site.value])return L('İş sürüyor','In progress')
 if(lockedSites.value[site.value])return L('İç Kale Sv. '+siteMinKeep[site.value]+' gerekli','Keep Lv. '+siteMinKeep[site.value]+' required')
 if(l[site.value]>=81)return L('Son seviye','Max level')
 if(site.value==='keep'&&keepPermits.value<=0)return l.keep===0?L('İlk ili fethet','Conquer 1st province'):L('İl fethet','Conquer a province')
 if(site.value==='keep'&&keepLaggingBuildings.value.length){
  const first=keepLaggingBuildings.value[0]
  return L(`Önce ${first.name} Sv. ${first.req} gerekli (maks. ${KEEP_MATERIAL_MAX_GAP} sv. fark)`,`Need ${translateText(first.name)} Lv. ${first.req} first (max ${KEEP_MATERIAL_MAX_GAP}-lv gap)`)
 }
 if(site.value!=='keep'&&l[site.value]>=l.keep)return L('İç Kale Sv. '+(l.keep+1)+' gerekli','Keep Lv. '+(l.keep+1)+' required')
 if(s.jobs.length>=workers.value)return L('İşçiler meşgul','Workers busy')
 return ''
})
const nextBuildSuggestion=computed(()=>{
 if(l.keep===0){
  if(keepPermits.value>0){
   return {siteId:'keep',action:'focus' as const,text:L('Öneri: İç Kale’yi Sv. 0 → 1 yükselt! Ardından Tarla, Konak ve Taş Ocağı açılır.','Suggestion: Upgrade Keep Lv. 0 → 1 first to unlock Farm, House, and Quarry!')}
  }
  return {siteId:'keep',action:'targets' as const,text:L('Öneri: İlk ilini fethederek İç Kale Sv. 0 → 1 yükseltme hakkını aç!','Suggestion: Conquer your 1st province to unlock the Keep Lv. 0 → 1 upgrade!')}
 }
 if(keepLaggingBuildings.value.length){
  const first=keepLaggingBuildings.value[0]
  return {siteId:first.id,action:'focus' as const,text:L(`Öneri: İç Kale yükseltmesi için önce ${first.name} yapısını Sv. ${first.cur} → ${first.req} yükselt (maks. ${KEEP_MATERIAL_MAX_GAP} sv. fark).`,`Suggestion: Raise ${translateText(first.name)} Lv. ${first.cur} → ${first.req} to unlock Keep upgrade (max ${KEEP_MATERIAL_MAX_GAP}-lv gap).`)}
 }
 if(keepPermits.value>0&&!jobs.value.keep){
  return {siteId:'keep',action:'focus' as const,text:L(`Öneri: İç Kale’yi Sv. ${l.keep} → ${l.keep+1} yükselt (${keepPermits.value} hak hazır).`,`Suggestion: Upgrade Keep Lv. ${l.keep} → ${l.keep+1} (${keepPermits.value} permit ready).`)}
 }
 const candidates=Object.keys(sites).filter(k=>k!=='keep'&&!lockedSites.value[k]&&!jobs.value[k]&&l[k]<l.keep).sort((a,b)=>l[a]-l[b])
 if(candidates.length){
  const best=candidates[0]
  return {siteId:best,action:'focus' as const,text:L(`Öneri: ${sites[best][0]} yapısını Sv. ${l[best]} → ${l[best]+1} yükselt.`,`Suggestion: Upgrade ${translateText(sites[best][0])} Lv. ${l[best]} → ${l[best]+1}.`)}
 }
 return null
})
const panelGuideHidden=ref<Record<string,boolean>>({})
const panelGuideText:Record<string,[string,string]>={
 build:['Yapı Yükseltme: Sol listeden yapı seçip yükselt. İç Kale Sv. 0→1 ilk fetihle açılır; pencere yükseltmeden sonra açık kalır (× ile kapatılır).','Building Upgrades: Pick any building on the left to upgrade. Keep Lv. 0→1 unlocks on your 1st province; window stays open until you press ×.'],
 army:['Kışla: Birlik eğit ve komutan seç. 5+ farklı birlik çeşidi +%30 güç verir; tek çeşit −%10 zayıf kalır.','Barracks: Train troops and pick a commander. 5+ unit types give +30% power; single type suffers −10%.'],
 targets:['Sefer: Elçisi ulaşmış kaleler ilk sırada görünür. Önce Elçi gönder, sonra Kuşat diyerek brifingi aç.','Expeditions: Castles with envoys appear first. Send an Envoy first, then tap Siege to review and launch.'],
 quiz:['Doğru cevap: +%15 güç. Sınırda pusu olmaz, ikinci kademede risk %50’den %25’e iner.','Correct answer: +15% power. No border ambushes. Second-tier risk falls from 50% to 25%.'],
 treasury:['Hazine: Sandıkları tek tek veya Hepsini Aç ile aç, izci gönder ve günlük görev ödüllerini topla.','Treasury: Open chests individually or with Open All, send scouts, and claim daily quest rewards.'],
 divan:['Divan: Ferman ilan et (Siper/Talim/Menzil), geçici işçi ekle ve kazandığın madalyaları al.','Divan: Issue imperial decrees, add temporary workers, and collect earned medals.'],
 istanbul:['İstanbul (81. İl): 80 il sonrası 8 aşamayı tamamla. 26 kıyı ilinde Sv. 3 liman, Sv. 3 gemiler ve Haliç için 41 gemi gerekir; zafer son stratejine bağlıdır!','İstanbul (81st Province): Finish all 8 stages after 80 provinces. Requires Lv. 3 harbors in all 26 coastal provinces, Lv. 3 ships, and 41 ships for Golden Horn; victory depends on final strategy!'],
}
function hidePanelGuide(k:string){panelGuideHidden.value[k]=true}
// Remember the first visit only for this running game, never in the save.
watch(modal,(_,previous)=>{
 if(previous && panelGuideText[previous])hidePanelGuide(previous)
})
// Preserve existing storage capacities; gold support is now capped separately.
const bagCaps=computed(()=>[
 1000+l.keep*110+l.mint*180+l.market*100+l.barn*160,
 200+l.keep*90+l.farm*160+l.wind*160+l.barn*180,
 200+l.keep*90+l.mill*160+l.market*90+l.barn*140,
 200+l.keep*90+l.quarry*160+l.mine*160+l.barn*140,
])
const starterBoost=computed(()=>s.owned.length===1&&total(s.bag)<90?3:1)
// Diminishing returns after Lv.10: early progression stays brisk while late-game resources & ad rewards remain meaningful!
const effProdLv=(lv:number)=>lv<=10?lv:10+Math.pow(lv-10,0.65)
// Rebalanced per-minute production: Gold -10% (1.20 -> 1.08), Food/Wood/Stone -30%, soft diminishing curve above Lv.10
const rate=computed(()=>{
 const raw=[
  3*effProdLv(l.mint)+2*effProdLv(l.market),
  3*effProdLv(l.farm)+4*effProdLv(l.wind),
  3*effProdLv(l.mill)+2*effProdLv(l.market),
  3*effProdLv(l.quarry)+4*effProdLv(l.mine),
 ]
 const resMult=[1.08,0.70,0.70,0.70]
 return raw.map((v,i)=>Number(((v+2+Math.min(l.keep,12))*starterBoost.value*(1+boost43(7))*resMult[i]).toFixed(2)))
})
function buildingHourlyInfo(k:string){
 const lv=l[k]||0
 const nextLv=Math.min(81,lv+1)
 const resMult=[1.08,0.70,0.70,0.70]
 const boost=starterBoost.value*(1+boost43(7))
 const hr=(perLv:number,resIdx:number,level:number)=>Math.round(perLv*effProdLv(level)*boost*resMult[resIdx]*60)
 const meta:Record<string,{purpose:string,nowText:string,nextText:string}>={
  keep:{purpose:'Hanlığının merkezidir; yeni birlik sınıflarını, komutanları, ordu kapasitesini ve tüm yapıların tavan seviyesini açar.',nowText:`Ordu: ${capacity.value} ${armyScale.value.pluralLabel} · Savunma: ${structure('keep')}`,nextText:`Ordu: +2 ${armyScale.value.pluralLabel} · Güç +%4 · Tüm depolar +90/+110`},
  farm:{purpose:'Ordunun ve seferlerin temel gıdası olan Buğday (Erzak) üretir ve erzak deposunu büyütür.',nowText:`Saatlik: +${hr(3,1,lv)} 🌾/saat · Depo +${lv*160}`,nextText:`Saatlik: +${hr(3,1,nextLv)} 🌾/saat (+${hr(3,1,nextLv)-hr(3,1,lv)}) · Depo +160`},
  house:{purpose:'Kaledeki halk nüfusunu, ordu kapasitesini ve saldırı gücünü artırır.',nowText:`Nüfus +${lv*8} · Ordu +${lv} · Güç +%${lv*2}`,nextText:`Nüfus +8 · Ordu +1 ${armyScale.value.pluralLabel} · Güç +%2`},
  quarry:{purpose:'İç Kale, surlar ve büyük kuşatma yapıları için Taş üretir ve taş deposunu genişletir.',nowText:`Saatlik: +${hr(3,3,lv)} 🪨/saat · Depo +${lv*160}`,nextText:`Saatlik: +${hr(3,3,nextLv)} 🪨/saat (+${hr(3,3,nextLv)-hr(3,3,lv)}) · Depo +160`},
  mill:{purpose:'Kale inşaatları, hisar çiti ve savaş gemileri için Odun üretir ve odun deposunu büyütür.',nowText:`Saatlik: +${hr(3,2,lv)} 🪵/saat · Depo +${lv*160}`,nextText:`Saatlik: +${hr(3,2,nextLv)} 🪵/saat (+${hr(3,2,nextLv)-hr(3,2,lv)}) · Depo +160`},
  barn:{purpose:'Tüm malzemelerin azami depo kapasitesini ve çevrimdışı birikim süresini (+1 saat) yükseltir.',nowText:`Altın +${lv*160}, Erzak +${lv*180}, Odun/Taş +${lv*140}`,nextText:`Altın +160 · Erzak +180 · Odun/Taş +140 · Birikim +1 sa`},
  mint:{purpose:'Asker eğitimi, fermanlar ve fetih hazırlıklarının belkemiği olan Altını basar ve hazine kapasitesini büyütür.',nowText:`Saatlik: +${hr(3,0,lv)} 🪙/saat · Depo +${lv*180}`,nextText:`Saatlik: +${hr(3,0,nextLv)} 🪙/saat (+${hr(3,0,nextLv)-hr(3,0,lv)}) · Depo +180`},
  fence:{purpose:'Kuşatmalarda dış savunma çitini kalınlaştırır, kale ateşini ve ordunun zırh korumasını güçlendirir.',nowText:`Zırh Katkısı +%${Math.round(lv*.94)} · Savunma +${lv*160}`,nextText:`Savunma +160 · Kale ateşi ve zırh artar`},
  wind:{purpose:'Yüksek verimli Erzak (Buğday) öğüterek büyük orduların beslenmesini sağlar.',nowText:`Saatlik: +${hr(4,1,lv)} 🌾/saat · Depo +${lv*160}`,nextText:`Saatlik: +${hr(4,1,nextLv)} 🌾/saat (+${hr(4,1,nextLv)-hr(4,1,lv)}) · Depo +160`},
  market:{purpose:'Ticaret kervanlarıyla hem Altın hem Odun üretir ve ikisinin depo kapasitesini artırır.',nowText:`+${hr(2,0,lv)} 🪙 ve +${hr(2,2,lv)} 🪵 /saat`,nextText:`+${hr(2,0,nextLv)-hr(2,0,lv)} 🪙/saat · +${hr(2,2,nextLv)-hr(2,2,lv)} 🪵/saat · Depo +100/+90`},
  mine:{purpose:'Derin taş ve maden damarlarından yüksek miktarda Taş çıkararak kaleyi hızla büyütür.',nowText:`Saatlik: +${hr(4,3,lv)} 🪨/saat · Depo +${lv*160}`,nextText:`Saatlik: +${hr(4,3,nextLv)} 🪨/saat (+${hr(4,3,nextLv)-hr(4,3,lv)}) · Depo +160`},
 }
 return meta[k]||meta.keep
}
function buildingEffectBar(k:string){
 const lv=l[k]||0
 const nextLv=Math.min(81,lv+1)
 const resMult=[1.08,0.70,0.70,0.70]
 const boost=starterBoost.value*(1+boost43(7))
 const hr=(perLv:number,resIdx:number,level:number)=>Math.round(perLv*effProdLv(level)*boost*resMult[resIdx]*60)
 const spec:Record<string,{label:string,unit:string,cur:number,next:number,max:number}>={
  keep:{label:L('Ordu Kapasitesi','Army Cap'),unit:'',cur:9+2*lv+(l.house||0),next:9+2*nextLv+(l.house||0),max:9+162+(l.house||0)},
  farm:{label:L('Erzak Geliri','Grain/hr'),unit:' 🌾/sa',cur:hr(3,1,lv),next:hr(3,1,nextLv),max:hr(3,1,81)},
  wind:{label:L('Erzak Geliri','Grain/hr'),unit:' 🌾/sa',cur:hr(4,1,lv),next:hr(4,1,nextLv),max:hr(4,1,81)},
  mill:{label:L('Odun Geliri','Wood/hr'),unit:' 🪵/sa',cur:hr(3,2,lv),next:hr(3,2,nextLv),max:hr(3,2,81)},
  quarry:{label:L('Taş Geliri','Stone/hr'),unit:' 🪨/sa',cur:hr(3,3,lv),next:hr(3,3,nextLv),max:hr(3,3,81)},
  mine:{label:L('Taş Geliri','Stone/hr'),unit:' 🪨/sa',cur:hr(4,3,lv),next:hr(4,3,nextLv),max:hr(4,3,81)},
  mint:{label:L('Altın Geliri','Gold/hr'),unit:' 🪙/sa',cur:hr(3,0,lv),next:hr(3,0,nextLv),max:hr(3,0,81)},
  market:{label:L('Kervan Geliri','Trade/hr'),unit:' /sa',cur:hr(2,0,lv)+hr(2,2,lv),next:hr(2,0,nextLv)+hr(2,2,nextLv),max:hr(2,0,81)+hr(2,2,81)},
  barn:{label:L('Birikim Süresi','Cap Hours'),unit:' sa',cur:8+lv,next:8+nextLv,max:89},
  house:{label:L('Nüfus Katkısı','Population'),unit:'',cur:lv*8,next:nextLv*8,max:648},
  fence:{label:L('Zırh Katkısı','Armor %'),unit:'%',cur:Math.round(lv*.94),next:Math.round(nextLv*.94),max:Math.round(81*.94)},
 }
 return spec[k]||spec.keep
}
function buildingDetailBars(k:string){
 const lv=l[k]||0
 const nextLv=Math.min(81,lv+1)
 const resMult=[1.08,0.70,0.70,0.70]
 const boost=starterBoost.value*(1+boost43(7))
 const hr=(perLv:number,resIdx:number,level:number)=>Math.round(perLv*level*boost*resMult[resIdx]*60)
 const out:{label:string,unit:string,cur:number,next:number,max:number,tone?:string}[]=[
  {label:L('Dayanım','Durability'),unit:'',cur:structure(k,lv),next:structure(k,nextLv),max:structure(k,81),tone:'dur'},
 ]
 if(k==='keep'){
  out.push({label:L('Ordu Kapasitesi','Army Cap'),unit:'',cur:9+2*lv+(l.house||0),next:9+2*nextLv+(l.house||0),max:9+162+(l.house||0),tone:'eff'})
  out.push({label:L('Saldırı Gücü','Attack Power'),unit:'%',cur:4*Math.max(0,lv-1),next:4*Math.max(0,nextLv-1),max:320,tone:'amber'})
  out.push({label:L('İşçi (Sv.3→4 · Sv.5→5)','Workers (Lv.3→4 · Lv.5→5)'),unit:'',cur:Math.min(5,3+Number(lv>=3)+Number(lv>=5)),next:Math.min(5,3+Number(nextLv>=3)+Number(nextLv>=5)),max:5,tone:'mint'})
 }else if(k==='farm'){
  out.push({label:L('Erzak Geliri','Grain/hr'),unit:' 🌾/sa',cur:hr(3,1,lv),next:hr(3,1,nextLv),max:hr(3,1,81),tone:'eff'})
  out.push({label:L('Erzak Deposu','Grain Cap'),unit:'',cur:lv*160,next:nextLv*160,max:81*160,tone:'amber'})
 }else if(k==='wind'){
  out.push({label:L('Erzak Geliri','Grain/hr'),unit:' 🌾/sa',cur:hr(4,1,lv),next:hr(4,1,nextLv),max:hr(4,1,81),tone:'eff'})
  out.push({label:L('Erzak Deposu','Grain Cap'),unit:'',cur:lv*160,next:nextLv*160,max:81*160,tone:'amber'})
 }else if(k==='mill'){
  out.push({label:L('Odun Geliri','Wood/hr'),unit:' 🪵/sa',cur:hr(3,2,lv),next:hr(3,2,nextLv),max:hr(3,2,81),tone:'eff'})
  out.push({label:L('Odun Deposu','Wood Cap'),unit:'',cur:lv*160,next:nextLv*160,max:81*160,tone:'amber'})
 }else if(k==='quarry'){
  out.push({label:L('Taş Geliri','Stone/hr'),unit:' 🪨/sa',cur:hr(3,3,lv),next:hr(3,3,nextLv),max:hr(3,3,81),tone:'eff'})
  out.push({label:L('Taş Deposu','Stone Cap'),unit:'',cur:lv*160,next:nextLv*160,max:81*160,tone:'amber'})
 }else if(k==='mine'){
  out.push({label:L('Taş Geliri','Stone/hr'),unit:' 🪨/sa',cur:hr(4,3,lv),next:hr(4,3,nextLv),max:hr(4,3,81),tone:'eff'})
  out.push({label:L('Taş Deposu','Stone Cap'),unit:'',cur:lv*160,next:nextLv*160,max:81*160,tone:'amber'})
 }else if(k==='mint'){
  out.push({label:L('Altın Geliri','Gold/hr'),unit:' 🪙/sa',cur:hr(3,0,lv),next:hr(3,0,nextLv),max:hr(3,0,81),tone:'eff'})
  out.push({label:L('Altın Deposu','Gold Cap'),unit:'',cur:lv*180,next:nextLv*180,max:81*180,tone:'amber'})
 }else if(k==='market'){
  out.push({label:L('Altın Geliri','Gold/hr'),unit:' 🪙/sa',cur:hr(2,0,lv),next:hr(2,0,nextLv),max:hr(2,0,81),tone:'eff'})
  out.push({label:L('Odun Geliri','Wood/hr'),unit:' 🪵/sa',cur:hr(2,2,lv),next:hr(2,2,nextLv),max:hr(2,2,81),tone:'mint'})
  out.push({label:L('Depo Katkısı','Storage'),unit:'',cur:lv*190,next:nextLv*190,max:81*190,tone:'amber'})
 }else if(k==='barn'){
  out.push({label:L('Birikim Süresi','Cap Hours'),unit:' sa',cur:8+lv,next:8+nextLv,max:89,tone:'eff'})
  out.push({label:L('Toplam Depo','Total Cap'),unit:'',cur:lv*620,next:nextLv*620,max:81*620,tone:'amber'})
 }else if(k==='house'){
  out.push({label:L('Nüfus Katkısı','Population'),unit:'',cur:lv*8,next:nextLv*8,max:648,tone:'eff'})
  out.push({label:L('Ordu Kapasitesi','Army Cap'),unit:'',cur:lv,next:nextLv,max:81,tone:'mint'})
  out.push({label:L('Saldırı Gücü','Power'),unit:'%',cur:lv*2,next:nextLv*2,max:162,tone:'amber'})
 }else if(k==='fence'){
  out.push({label:L('Zırh Katkısı','Armor'),unit:'%',cur:Math.round(lv*.94),next:Math.round(nextLv*.94),max:Math.round(81*.94),tone:'eff'})
 }
 return out
}
const bank=computed(()=>rate.value.map((v,i)=>Math.min(Math.max(0,bagCaps.value[i]-s.bag[i]),s.bank[i]+v*Math.max(0,Math.min((8+l.barn)*60,(now.value-s.last)/60000)))))
const stock=computed(()=>({gold:0,food:0,wood:0,stone:0}))
const stockSum=computed(()=>0)
function clampBag(){
 for(let i=0;i<4;i++){
  const cap=bagCaps.value[i]
  if(s.bag[i]>cap)s.bag[i]=cap
  if(s.bag[i]>=cap)s.bank[i]=0
 }
}
function autoDeposit(){
 clampBag()
 const tNow=Date.now()
 const elapsedMin=Math.max(0,Math.min((8+l.barn)*60,(tNow-s.last)/60000))
 if(elapsedMin<=0)return
 let deposited=0
 for(let i=0;i<4;i++){
  const room=Math.max(0,bagCaps.value[i]-s.bag[i])
  if(room<=0){
   s.bank[i]=0
   continue
  }
  const acc=(s.bank[i]||0)+rate.value[i]*elapsedMin
  const whole=Math.min(room,Math.floor(acc))
  if(whole>0){
   s.bag[i]=Math.min(bagCaps.value[i],s.bag[i]+whole)
   deposited+=whole
  }
  s.bank[i]=whole>=room?0:Math.max(0,acc-whole)
 }
 s.last=tNow
 if(deposited>0&&s.daily[0]<1)s.daily[0]=1
}
function settle(){autoDeposit()}
autoDeposit()
function loot(items:number[]){
  return items.map((v,i)=>{
    const actual=Math.min(Math.max(0,Math.floor(v)),Math.max(0,bagCaps.value[i]-s.bag[i]))
    if(actual>0)s.bag[i]+=actual
    return actual
  })
}
function gain(items:number[]){
 items.forEach((v,i)=>{
  if(v>=0)s.bag[i]=Math.min(bagCaps.value[i],s.bag[i]+v)
  else s.bag[i]=Math.max(0,s.bag[i]+v)
 })
 clampBag()
}
function collect(){autoDeposit()}

function left(end:number){
 const t=Math.max(0,Math.ceil((end-now.value)/1000))
 return (t>=3600?Math.floor(t/3600)+'∶':'')+String(Math.floor(t/60)%60).padStart(2,'0')+'∶'+String(t%60).padStart(2,'0')
}
// Balanced per-resource upgrade curve: gentle for Sv.0–10, real Wheat/Wood/Stone demand in mid/late game!
const price=computed(()=>{
 const n=1+l[site.value]
 return [
  Math.ceil(24*Math.pow(n,1.24)), // Gold
  Math.ceil(16*Math.pow(n,1.36)), // Wheat
  Math.ceil(30*Math.pow(n,1.31)), // Wood
  Math.ceil(32*Math.pow(n,1.38)), // Stone
 ]
})
function build(){
 if(blocked.value){playSfx('error');return tell(blocked.value)}
 if(price.value.some((v,i)=>v>s.bag[i])){playSfx('error');return tell('Malzeme eksik · Otomatik üretimi bekle veya sandık aç')}
 gain(price.value.map(v=>-v));now.value=Date.now()
 if(site.value==='keep'){
  s.permits=Math.max(0,keepPermits.value-1)
  if(!s.coachFlags.keep0)s.coachFlags.keep0=true
 }else if(l.keep>=1&&!s.coachFlags.keep1Workers){
  s.coachFlags.keep1Workers=true
 }
 // If using a temporary ad-worker, consume 1 contract so they leave automatically when this 1 task finishes!
 const usesTemp=s.jobs.length>=baseWorkers.value&&s.adWorkers>0
 if(usesTemp)s.adWorkers--
 s.jobs.push({site:site.value,start:now.value,end:now.value+duration.value,temp:usesTemp})
 reminders();playSfx('build');tell(sites[site.value][0]+' inşaatı başladı!'+(usesTemp?' (Geçici işçi görevde)':'') )
}
const deployedByType98=computed(()=>{
 const out=zeroTroops()
 for(const m of [s.march,s.march2]){
  if(m?.troops)for(let i=0;i<out.length;i++)out[i]+=m.troops[i]||0
 }
 if(s.war?.status==='active'&&!s.war.board.defending){
  for(const u of s.war.board.soldiers)if(u.hp>0&&u.type<out.length)out[u.type]++
 }
 return out
})
const unitCaps98=computed(()=>types.map((_,i)=>
 unitClassCap(i,capacity.value,unlockedClassCount.value,types,plan.value.completed>=80)
))
const troopTier=computed(()=>troopTierForKeep(l.keep))
const shipTier=computed(()=>shipTierForKeep(l.keep))
const scaledTypes=computed(()=>ARMY_ROSTER.map(u=>scaleTroop(u,l.keep)))
syncFleetTier(s,l.keep)
watch(()=>l.keep,(nextK,prevK)=>{
 if(typeof prevK==='number'&&nextK!==prevK){
  syncFleetTier(s,nextK)
  s.hull45=fleetStatus(s,maxPortLevel.value,nextK).hullPct
  const nt=troopTierForKeep(nextK),ot=troopTierForKeep(prevK)
  if(nt.tier>ot.tier&&!inBattleScreen.value){
   tell(L(`⚡ Kademe ${nt.label}! Tüm birlik ve gemiler otomatik güçlendi (×${nt.power.toFixed(2)})`,`⚡ Tier ${nt.label}! All troops and ships auto-upgraded (×${nt.power.toFixed(2)})`))
  }
 }
})
function train(i:number,auto=false){
 const u=scaledTypes.value[i]
 if(!u)return
 if(!unlockedUnits.value[i]){if(!auto){playSfx('error');tell('Kilitli · '+u.unlockLabel)};return}
 const deployedNow=deployedCount91.value
 if(army.value+s.training.length+deployedNow>=capacity.value){if(!auto){playSfx('error');tell('Garnizon dolu. Birliği değiştir veya bir birliği terhis et.')};return}
 const capForUnit=unitCaps98.value[i]
 const usedForUnit=(s.troops[i]||0)+(deployedByType98.value[i]||0)+s.training.filter(t=>t.type===i).length
 if(usedForUnit>=capForUnit){
  if(!auto){playSfx('error');tell(L(`Bu sınıftan en fazla ${capForUnit} bölük üretilebilir (${usedForUnit}/${capForUnit})!`,`Max ${capForUnit} squads allowed for this class (${usedForUnit}/${capForUnit})!`))}
  return
 }
 const extraMat=troopExtraMaterials(u,l.keep)
 const needFood=u.food+extraMat.extraFood
 if(s.bag[0]<u.cost||s.bag[1]<needFood||s.bag[2]<extraMat.wood||s.bag[3]<extraMat.stone){
  if(!auto){
   playSfx('error')
   const miss=[
    s.bag[0]<u.cost?L('Altın','Gold'):'',
    s.bag[1]<needFood?L('Buğday','Wheat'):'',
    s.bag[2]<extraMat.wood?L('Odun','Timber'):'',
    s.bag[3]<extraMat.stone?L('Taş','Stone'):'',
   ].filter(Boolean).join(', ')
   tell(L('Malzeme eksik: '+miss,'Missing resources: '+miss))
  }
  return
 }
 gain([-u.cost,-needFood,-extraMat.wood,-extraMat.stone])
 // $1 Instant Train package: 0-second instant recruitment straight into castle garrison!
 if(s.entitlements.instantTrain){
  s.troops[i]++
  const menNow=headcountOf(army.value,l.keep)
  if(menNow>(s.record44.maxMen||0))s.record44.maxMen=menNow
  if(!auto||modal.value==='army'){
   playSfx('build')
   tell(auto
    ?L('⚡ Oto Eğitim: +1 '+u.name+' garnizona katıldı!','⚡ Auto-Train: +1 '+translateText(u.name)+' joined the garrison!')
    :L('⚡ Anında Eğitim: +1 '+u.name+' garnizona katıldı!','⚡ Instant Train: +1 '+translateText(u.name)+' joined the garrison!'))
  }
  return
 }
 let slot=0;while(s.training.some(t=>t.slot===slot))slot++
 const start=Math.max(Date.now(),...s.training.filter(t=>t.type===i).map(t=>t.end))
 const dur=Math.ceil(u.sec*(edict.value===2?.65:1)*(1-boost43(2)))
 s.training.push({type:i,end:start+dur*1000,slot,duration:dur})
 reminders();if(!auto||modal.value==='army')playSfx('build')
}
function istLv3PortCount():number{
 let cnt=0
 for(const pid of NON_IST_PORT_PROVINCES){
  const did=provincePortDistrict(s.ports46,pid)
  if(did&&(s.ports46[did]?.level||0)>=3)cnt++
 }
 return cnt
}
function istStageBlocker(st:IstanbulMilestone):string{
 if(s.fatih[st.id])return ''
 const prev=ISTANBUL_STAGES.find(x=>x.step===st.step-1)
 if(prev&&!s.fatih[prev.id])return L('Önce '+prev.title+' tamamlanmalı!','Complete '+translateText(prev.title)+' first!')
 if(plan.value.completed<st.minProvinces)return st.minProvinces+' il tamamlanmalı ('+plan.value.completed+'/'+st.minProvinces+').'
 if(l.keep<st.minKeep)return 'İç Kale Sv. '+st.minKeep+' gerekli.'
 if(st.id==='donanma'){
  const lv3Ports=istLv3PortCount()
  if(lv3Ports<REQUIRED_IST_PORTS){
   return L(`Tüm kıyı illerinde Liman Sv. 3 gerekli (${lv3Ports}/${REQUIRED_IST_PORTS} kıyı ili hazır).`,`Harbor Lv. 3 required in all coastal provinces (${lv3Ports}/${REQUIRED_IST_PORTS} ready).`)
  }
  if(!s.designs46.includes(2))return L('Tersaneden Bombardıman Gemisi (Sv. 3) planı açılmalı.','Unlock the Lv. 3 Bombardment Ship blueprint first.')
  const lv3Ships=myFleet.value.ships.filter(sh=>sh.kind===2).length
  if(myFleet.value.count<REQUIRED_IST_PORTS||lv3Ships<REQUIRED_IST_PORTS){
   return L(`En az ${REQUIRED_IST_PORTS} adet Sv. 3 Bombardıman Gemisi gerekli (Mevcut: ${lv3Ships}/${REQUIRED_IST_PORTS}).`,`At least ${REQUIRED_IST_PORTS} Lv. 3 Bombardment Ships required (Current: ${lv3Ships}/${REQUIRED_IST_PORTS}).`)
  }
  if(myFleet.value.ships.some(sh=>sh.kind<2)){
   return L('Filodaki tüm gemiler Sv. 3 Bombardıman Gemisi seviyesine yükseltilmeli!','All ships in your fleet must be upgraded to Lv. 3 Bombardment Ships!')
  }
  if(!myFleet.value.ready)return L('Filon %100 hasarsız olmalı!','Your fleet must be at 100% hull!')
 }
 if(st.id==='halic'){
  const lv3Ships=myFleet.value.ships.filter(sh=>sh.kind===2).length
  if(myFleet.value.count<HALIC_OVERLAND_SHIPS||lv3Ships<HALIC_OVERLAND_SHIPS||myFleet.value.ships.some(sh=>sh.kind<2)||!myFleet.value.ready){
   return L(`Haliç’e karadan yürütmek için ${HALIC_OVERLAND_SHIPS} adet hasarsız Sv. 3 Bombardıman Gemisi gerekli (Mevcut: ${lv3Ships}/${HALIC_OVERLAND_SHIPS} · %${myFleet.value.hullPct}).`,`${HALIC_OVERLAND_SHIPS} intact Lv. 3 Bombardment Ships required for Golden Horn overland hauling (Current: ${lv3Ships}/${HALIC_OVERLAND_SHIPS} · ${myFleet.value.hullPct}%).`)
  }
 }
 if(st.id==='ic_kale_1'||st.id==='ic_kale_2'||st.id==='fatih_son'){
  const istOthers=groups.find(g=>g.id===34)?.ids.filter(id=>id!==istanbulId)||[]
  const missingIst=istOthers.filter(id=>!owned.value.has(id)).length
  if(missingIst>0)return 'İstanbul’un '+missingIst+' çevre ilçesi elinde değil! Önce kaybedilen/kalan ilçeleri geri al.'
 }
 if(st.id==='fatih_son'&&!s.uprising.finished&&s.uprising.defeated<UPRISING_REQUIRED_COUNT){
  const activeTag=s.uprising.active.length?' — Aktif isyan: '+s.uprising.active[0].name:' — Yeni isyan yakında patlak verecek!'
  return 'Anadolu’daki iç isyanları tamamen bastırmalısın ('+s.uprising.defeated+'/'+UPRISING_REQUIRED_COUNT+')'+activeTag
 }
 if(st.minShips&&(myFleet.value.count<st.minShips||myFleet.value.ships.filter(sh=>sh.kind===2).length<st.minShips||!myFleet.value.ready)){
  const lv3Ships=myFleet.value.ships.filter(sh=>sh.kind===2).length
  return L(`En az ${st.minShips} hasarsız Sv. 3 Bombardıman Gemisi gerekli (Mevcut: ${lv3Ships}/${st.minShips} · %${myFleet.value.hullPct}).`,`At least ${st.minShips} intact Lv. 3 Bombardment Ships required (Current: ${lv3Ships}/${st.minShips} · ${myFleet.value.hullPct}%).`)
 }
 if(st.minDiversity){
  const curDiv=troopDiversityFromCounts(s.troops).kinds
  if(curDiv<st.minDiversity){
   return L(`En az ${st.minDiversity} farklı birlik çeşidi gerekli (Mevcut: ${curDiv}/${st.minDiversity}).`,`At least ${st.minDiversity} distinct unit types required (Current: ${curDiv}/${st.minDiversity}).`)
  }
 }
 if(st.minMen&&totalMenInCastle.value<st.minMen){
  return 'En az '+formatMen(st.minMen)+' kişilik ordu gerekli (Mevcut: '+formatMen(totalMenInCastle.value)+').'
 }
 return ''
}
const finalQuizOpen=ref(false)
const questions98=[
 ['Fetih hangi yılda gerçekleşti?','Which year saw the conquest?','1453','1402','1526'],
 ['Son hücum hangi gündü?','When was the final assault?','29 Mayıs|29 May','23 Nisan|23 April','30 Ağustos|30 August'],
 ['Orduyu hangi padişah yönetti?','Which sultan commanded the siege?','II. Mehmed|Mehmed II','I. Selim|Selim I','Orhan'],
 ['Son Bizans imparatoru kimdi?','Who was the last Byzantine emperor?','XI. Konstantinos|Constantine XI','I. Justinianus|Justinian I','Herakleios|Heraclius'],
 ['Gemiler karadan hangi koya indirildi?','Where were the ships hauled overland to?','Haliç|Golden Horn','İzmit Körfezi|Gulf of Izmit','Sinop'],
 ['Haliç girişini ne kapatıyordu?','What barred the Golden Horn entrance?','Zincir|Chain','Kum seti|Sandbank','Dalgakıran|Breakwater'],
 ['Avrupa yakasına hangi hisar inşa edildi?','Which fortress was built on the European bank?','Rumeli Hisarı','Anadolu Hisarı','Bodrum Kalesi|Bodrum Castle'],
 ['Rumeli Hisarı hangi geçidi denetledi?','Which passage did Rumeli Fortress control?','İstanbul Boğazı|Bosphorus','Çanakkale|Dardanelles','Cebelitarık|Gibraltar'],
 ['Yarımadanın güneyinde hangi deniz var?','Which sea lies south of the historic peninsula?','Marmara','Ege|Aegean','Karadeniz|Black Sea'],
 ['Şahi ne tür bir silahtı?','What type of weapon was the Şahi?','Top|Cannon','Yay|Bow','Mızrak|Spear'],
 ['Batıdaki kara surları hangi isimle anılır?','What are the western land walls called?','Theodosius','Hadrianus|Hadrian','Aurelianus|Aurelian'],
 ['Lağımcıların kuşatmadaki görevi neydi?','What did siege miners do?','Tünel kazmak|Dig tunnels','Yelken dikmek|Sew sails','Ok yapmak|Make arrows'],
 ['Fetihle hangi imparatorluk sona erdi?','Which empire ended with the conquest?','Bizans|Byzantine','Sasani|Sasanian','Batı Roma|Western Roman'],
 ['Fetih hangi yüzyıldaydı?','In which century was the conquest?','15. |15th','14. |14th','16. |16th'],
 ['Fetihten önce Osmanlı başkenti neresiydi?','Which city was the Ottoman capital immediately before the conquest?','Edirne','Bursa','Konya'],
 ['Kuşatma hangi ayda başladı?','In which month did the siege begin?','Nisan|April','Ocak|January','Mart|March'],
 ['II. Mehmed hangi unvanla anılır?','Which epithet is associated with Mehmed II?','Fatih|The Conqueror','Yavuz|The Grim','Kanuni|The Lawgiver'],
 ['Haliç’in kuzeyindeki Ceneviz yerleşimi neresiydi?','Which Genoese settlement lay north of the Golden Horn?','Galata','Kadıköy','Üsküdar'],
 ['Kara surları şehri hangi yönden koruyordu?','Which approach did the land walls protect?','Batı|West','Kuzey|North','Güney|South'],
 ['Boğaz Marmara’yı hangi denize bağlar?','Which sea does the Bosphorus connect to Marmara?','Karadeniz|Black Sea','Adriyatik|Adriatic','Kızıldeniz|Red Sea']
]
const finalQuestion=computed(()=>{
 const row=questions98[s.quiz98]
 if(!row)return null
 const options=row.slice(2).map((v,i)=>{const [tr,en]=v.split('|');return {text:L(tr,en||tr),correct:i===0}})
 const shift=[2,0,1,1,2,1,0,0,2,1,2,0,1,0,2,2,1,0,2,1][s.quiz98]
 return {title:L(row[0],row[1]),options:options.slice(shift).concat(options.slice(0,shift))}
})
function answerFinal98(st:IstanbulMilestone,correct:boolean){
 if(!finalQuizOpen.value||st.id!=='fatih_son'||s.fatih[st.id]||istStageBlocker(st)||s.boost||s.finalBoost98||s.quiz98>=20||s.war||s.march||s.march2)return
 finalQuizOpen.value=false;s.quiz98++;s.finalBoost98=correct
 tell(correct?L('Son kuşatma +%15','Final siege +15%'):L('Yanlış cevap','Incorrect answer'))
}
function completeIstanbulStage(st:IstanbulMilestone){
 if(s.fatih[st.id])return
 const why=istStageBlocker(st)
 if(why){playSfx('error');return tell(why)}
 if(st.cost.some((v,i)=>s.bag[i]<v)){playSfx('error');return tell('Malzeme eksik · Otomatik üretimi bekle veya sandık aç.')}
 if(st.kind==='battle'&&(s.war||s.march||s.march2||!s.troops.some(Boolean)))return tell(L('Önce orduyu kalede hazırla.','Gather your army at the keep first.'))
 const wasSahiUnlocked=isTroopUnlocked(9,l.keep,s.owned.length,!!(s.fatih.sahi||s.fatih.dis_sur))
 gain(st.cost.map(v=>-v))
 if(st.kind==='battle'){
  if(st.id==='dis_sur'){
   s.fatih.sahi=true
  }
  const units=s.troops.slice()
  s.troops=zeroTroops()
  modal.value=''
  battle(istanbulId,units,undefined,{id:istanbulId,from:s.capital||home,sent:Date.now(),end:Date.now(),bounty:false,boost:s.boost||(st.id==='fatih_son'&&s.finalBoost98),troops:units,istanbulStage:st.id})
  if(st.id==='fatih_son'){s.finalBoost98=false;finalQuizOpen.value=false}
  s.boost=false
  tell(st.title+' kuşatması başladı!')
  return
 }
 s.fatih[st.id]=true
 s.xp+=100
 syncScore()
 playSfx('victory')
 if(st.id==='halic'){
  stageView.value='map'
  playSfx('ship_depart')
  tell('Gemiler karadan Haliç’e indirildi! Haritada altın kızak hattı açıldı!')
 }else{
  tell(st.title+' tamamlandı! +100 XP')
 }
}

function scout(){
 if(!s.scout){
  if(scoutReason.value){playSfx('error');return tell(scoutReason.value)}
  if(s.bag[1]<25){playSfx('error');return tell('25 erzak gerekli')}
  const nextD=scoutableDistricts.value[0]
  s.scoutProvince42=nextD.province_id
  s.bag[1]-=25;now.value=Date.now();s.scout=now.value+90000;s.scoutTargetId=nextD.id;reminders();playSfx('horn');tell(nextD.name+' ilçesine izci gönderildi!')
 }else if(s.scout<=Date.now()){
  const sid=s.scoutTargetId||scoutableDistricts.value[0]?.id||0
  const sName=sid?district(sid)?.name:'Komşu ilçe'
  if(sid&&!s.scoutedIds.includes(sid))s.scoutedIds.push(sid)
  s.scout=0;s.scoutTargetId=0
  const got=grantChests(1);if(!got)gain([45,35,30,25]);s.daily[1]++;s.xp+=15;playSfx(got?'chest':'coin')
  tell(got?sName+' keşfinden 1 sandık + 15 XP geldi':sName+' keşfinden ganimet geldi')
  reminders()
 }
}
function chestPayout95(){
 const reward=[8+Math.floor(Math.random()*8),10,7,6]
 const paid=loot(reward)
 reward.forEach((amount,i)=>{s.delivery93[i]+=amount-paid[i]})
 return paid
}
function openChest(){
 if(!s.chests)return
 if(s.bag.every((v,i)=>v>=bagCaps.value[i]))return tell('Depolar dolu · Sandığın saklandı, önce harca veya depo yükselt!')
 const paid=chestPayout95()
 s.chests--
 chestAnim.value={id:Date.now()+Math.random(),rewards:[paid[0]||0,paid[1]||0,paid[2]||0,paid[3]||0],batchCount:1}
 playSfx('select')
 tell('Sandık · +'+paid.join(' / +')+' · Altın / Erzak / Odun / Taş')
}
function openAllChests(){
 if(!s.chests)return
 if(s.bag.every((v,i)=>v>=bagCaps.value[i]))return tell('Depolar dolu · Sandıklar saklandı, önce harca veya depo yükselt!')
 const totalPaid:[number,number,number,number]=[0,0,0,0]
 let opened=0
 while(s.chests>0&&!s.bag.every((v,i)=>v>=bagCaps.value[i])){
  const paid=chestPayout95()
  totalPaid[0]+=paid[0]||0
  totalPaid[1]+=paid[1]||0
  totalPaid[2]+=paid[2]||0
  totalPaid[3]+=paid[3]||0
  s.chests--
  opened++
 }
 if(!opened)return
 chestAnim.value={id:Date.now()+Math.random(),rewards:totalPaid,batchCount:opened}
 playSfx('chest')
 tell(L(`${opened} sandık açıldı · +${totalPaid.join(' / +')}${s.chests?` · Depo dolduğu için ${s.chests} sandık saklandı.`:''}`,`${opened} chests opened · +${totalPaid.join(' / +')}${s.chests?` · ${s.chests} chests saved (storage full).`:''}`))
}
const ready=computed(()=>s.daily.every(Boolean)&&!s.claimed)
function claimVictory47(type:number){
  if(!Number.isInteger(type)||type<0||type>2)return
  const goal=victoryGoals47(s)[type]
  if(goal.score<goal.max)return tell('Görev henüz tamamlanmadı')
  if(type===0){if(s.victory47.bank>0)s.victory47.bank--;if(s.wins>=goal.max)s.victory47.series++}
  else if(type===1)s.victory47.weekly++
  else s.victory47.mission++
  const got=grantChests(goal.amount,true)
  if(!got)gain([45,35,30,25])
  playSfx(got?'chest':'coin');tell((type===0?'Serhat serisi':goal.name)+(got?' · +'+got+' sandık':' · malzeme ödülü')+' · Yeni hedef açıldı')
}
function claim(){
 if(ready.value){
  s.claimed=true
  const want=2+Number(s.chain%7===0)
  const got=grantChests(want,true)
  if(got<want)gain([(want-got)*40,(want-got)*30,(want-got)*25,(want-got)*20])
  s.xp+=30;playSfx(got?'chest':'coin')
  tell(got?'Günlük +'+got+' sandık + 30 XP eklendi':'Günlük malzeme ödülü + 30 XP (Yeni sandık için ilçe fethet!)')
 }
}

const owned=computed(()=>new Set(s.owned))
const uprisingIds=computed(()=>allUprisingDistrictIds(s.uprising))
const plan=computed(()=>campaign(owned.value,s.origin42,s.crowned,istanbulReady(s.fatih)&&(s.uprising.finished||s.uprising.defeated>=UPRISING_REQUIRED_COUNT),s.firstCrowned))
// Always include active uprising-seized castles in the playable frontier so the player can immediately reconquer them!
const front=computed(()=>{
 const base=plan.value.front.slice()
 const seen=new Set(base.map(d=>d.id))
 for(const uid of uprisingIds.value){
  if((!plan.value.closed||district(uid)?.province_id===s.origin42)&&!seen.has(uid)&&!owned.value.has(uid)&&district(uid)){
   base.unshift(district(uid))
   seen.add(uid)
  }
 }
 return base
})
const progress=computed(()=>plan.value.progress)
const nextProvince=computed(()=>progress.value.filter(g=>!s.crowned.includes(g.id)&&border.value.has(g.id)).sort((a,b)=>(a.ids.length-a.have)-(b.ids.length-b.have)||b.have/b.ids.length-a.have/a.ids.length||a.name.localeCompare(b.name,'tr'))[0])
const borderProvincesSorted=computed(()=>
 progress.value
  .filter(x=>border.value.has(x.id))
  .slice()
  .sort((a,b)=>(a.ids.length-a.have)-(b.ids.length-b.have)||b.have/b.ids.length-a.have/a.ids.length||a.name.localeCompare(b.name,'tr'))
)
function crowns(){
 if(!s.founded)return
 for(const id of s.crowned)grant43(s,id,bagCaps.value[0])
 for(const g of progress.value)if(g.have===g.ids.length&&!s.crowned.includes(g.id)){
  s.crowned.push(g.id)
  if(!s.firstCrowned.includes(g.id)){
   const wasFirstEver=s.firstCrowned.length===0
   s.firstCrowned.push(g.id)
   s.permits+=Number(l.keep+s.permits+Number(s.jobs.some(j=>j.site==='keep'))<81)
   s.xp+=60
   grant43(s,g.id,bagCaps.value[0])
   if(wasFirstEver){
    s.world.attackAt=nextHourMark(now.value)
    eventLog(s.world,g.name+' ili fethedildi · Saldırmazlık anlaşması sona erdi, düşman baskınları artık açık!')
    if(!s.coachFlags.keep0)coachPending.value='keep'
   }else{
    eventLog(s.world,g.name+' ili tamamen fethedildi · +1 İç Kale hakkı · +60 XP')
   }
  }else{
   s.xp+=20
   loot([20,15,15,10])
   eventLog(s.world,g.name+' ili yeniden kurtarıldı · +20 XP')
  }
 }
 // Award 7 Geographical Regions ("Bölge Fatihi") title, rewards, and permanent +8% defense bonus!
 for(const reg of completedRegions(s.crowned)){
  if(!s.regionsAwarded.includes(reg.id)){
   s.regionsAwarded.push(reg.id)
   loot([reg.rewardGold,0,0,0])
   const gotRegChests=grantChests(reg.rewardChests,true)
   s.xp+=150
   eventLog(s.world,'★ '+reg.title+' unvanı kazanıldı! (+%'+reg.defenseBonusPct+' Kalıcı Kale Savunması)')
   if(!s.war){
    discovery.value={
     title:reg.title+' Unvanı Kazanıldı!',
     detail:`${reg.name} tamamen fethedildi! +${reg.rewardGold} Altın${gotRegChests?', +'+gotRegChests+' Sandık':''} ve kalıcı +%${reg.defenseBonusPct} Kale Savunma Bonusu kazandın!`,
     badge:'BÖLGE FATİHİ · +%' + reg.defenseBonusPct + ' SAVUNMA',
    }
   }
  }
 }
 syncPermits()
 syncScore()
}
const frontIds=computed(()=>front.value.map(d=>d.id))
// Commit to one province at a time, using the most recent eligible envoy after conquest.
const scoutQuota=computed(()=>Math.min(5,1+Math.ceil(l.keep/2)))
const scoutRemaining=computed(()=>Math.max(0,scoutQuota.value-s.daily[1]))
const scoutArea=computed(()=>{
 if(plan.value.closed)return s.origin42
 if(s.scoutProvince42&&plan.value.progress.some(g=>g.id===s.scoutProvince42&&g.have<g.ids.length))return s.scoutProvince42
 const last=s.envoys.slice().reverse().find(id=>frontIds.value.includes(id))
 return last?district(last).province_id:0
})
const scoutableDistricts=computed(()=>front.value.filter(d=>d.province_id===scoutArea.value&&!s.scoutedIds.includes(d.id)&&(d.province_id===s.origin42||s.envoys.includes(d.id))))
const scoutReason=computed(()=>{
 if(!scoutArea.value)return front.value.length?'Yeni ilde önce elçi gönder.':'Yeni keşif hedefi yok.'
 if(!scoutableDistricts.value.length){
  const needsEnvoy=front.value.some(d=>d.province_id===scoutArea.value&&!s.scoutedIds.includes(d.id))
  return province(scoutArea.value)+(needsEnvoy?' içinde elçi gönder.':' keşfi bitti. Önce ili fethet.')
 }
 if(!scoutRemaining.value)return 'Bugünkü '+scoutQuota.value+' keşif tamamlandı. Yarın yenilenir.'
 return ''
})
const scoutTargetName=computed(()=>{
 if(s.scout&&s.scoutTargetId)return district(s.scoutTargetId)?.name||'Komşu İlçe'
 return scoutableDistricts.value[0]?.name||''
})
const border=computed(()=>new Set(front.value.map(d=>d.province_id)))
const bounty=computed(()=>front.value[Math.floor(now.value/900000)%front.value.length]?.id)
const enemies=computed(()=>new Map(s.world.lands.flatMap((ids,i)=>ids.map(id=>[id,i] as const))))
const botTitleProfiles=computed(()=>factions.map((_,i)=>computeRealmTitles(s.world.lands[i]||[])))
function rivalDisplayName(botIdx:number,sourceName?:string):string{
 if(botIdx<0)return sourceName?L(`${sourceName} Akıncıları`,`${sourceName} Raiders`):L('Sınır Akıncıları','Frontier Raiders')
 const f=factions[botIdx]
 if(!f)return L('Sınır Akıncıları','Frontier Raiders')
 const prof=botTitleProfiles.value[botIdx]
 return prof&&prof.castles>0?`${f.name} ${L('Beyliği','Beylik')} (${prof.shortTag})`:`${f.name} ${L('Beyliği','Beylik')}`
}
const rivalSeat=computed(()=>{
 const id=provinceCenterByProvince.get(34)!
 const bot=enemies.value.get(id)
 return 'Fatih · '+(owned.value.has(id)?s.hanlik+' · 👑 İstanbul Fatihi':bot===undefined?'Bağımsız':rivalDisplayName(bot))
})
function difficulty(id:number){
 const d=district(id)
 const bonus=Number(provinceCenterSet.has(id))+Number(enemies.value.has(id))
 return Math.min(81,l.keep+Math.min(3,Math.floor(Math.sqrt(d.area)/34))+bonus+(d.province_id===34?5:0))
}
const conquestPct=computed(()=>s.owned.length/973)
const provinceCenterIds=provinceCenterSet
function unconqueredSubs(id:number){
 if(!provinceCenterIds.has(id))return 0
 const g=groups.find(x=>x.id===district(id).province_id)
 if(!g)return 0
 return g.ids.filter(x=>x!==id&&!owned.value.has(x)).length
}
function provinceSubTotal(id:number){
 if(!provinceCenterIds.has(id))return 0
 const g=groups.find(x=>x.id===district(id).province_id)
 return g?Math.max(1,g.ids.length-1):0
}
function provinceSupport(id:number){
 if(!provinceCenterIds.has(id))return 1.0
 const rem=unconqueredSubs(id)
 if(rem<=0)return l.keep<=1?1.12:1.3
 // Exact proportional sub-district support: e.g. 5/5 left = +100% (2.0x), 1/5 left = +20% (1.2x)!
 const subTotal=provinceSubTotal(id)
 return 1+rem/Math.max(1,subTotal)
}
function ringResistance(provinceId:number){
 if(provinceId===34)return Math.max(1.25,4.0-conquestPct.value*3.0)
 if(MARMARA_RING.has(provinceId))return 1+Math.min(.35,Math.max(0,l.keep-1)*.035)*(1-conquestPct.value)
 return 1.0
}
function towerBonusFor(id:number){
 const depth=plan.value.hops.get(district(id).province_id)??0
 return depth>=2 ? 0.5 : Math.min(0.5,difficulty(id)/162)
}
const conqueredNonIstCount=computed(()=>s.firstCrowned.filter(pid=>pid!==34).length)
function provinceCenterKeepGate(id:number){
 const d=district(id)
 const pid=d?.province_id||0
 const conquered=conqueredNonIstCount.value
 const maxProvs=maxAllowedProvinces(l.keep)
 const isNewNonIstCenter=!!d&&provinceCenterSet.has(id)&&!owned.value.has(id)&&id!==istanbulId&&!s.firstCrowned.includes(pid)
 if(!isNewNonIstCenter){
  return {locked:false,requiredKeep:0,excess:0,maxProvs,bonusPct:0,conquered}
 }
 const requiredKeep=requiredKeepForProvince(conquered+1)
 const excess=Math.max(0,conquered-l.keep)
 const bonusPct=keepGapDefensePct(conquered,l.keep)
 const locked=conquered>=maxProvs
 return {locked,requiredKeep,excess,maxProvs,bonusPct,conquered}
}
function castle(id:number){
 const f=fort(id,difficulty(id),s.owned.length)
 const rings=Math.max(0,l.keep-1)
 const pid=district(id).province_id
 const isIst=pid===34
 const halicCut=isIst&&s.fatih.halic?0.75:1
 const provMult=provinceSupport(id)
 const ringMult=ringResistance(pid)
 const keepGate=provinceCenterKeepGate(id)
 const keepGapMult=1+keepGate.bonusPct/100
 const kind=theater(id)
 const late=1+Math.min(3.4,rings*.045)
 const capital=kind==='fatih'?2.15:kind==='strait'?1.3:kind==='citadel'||kind==='port'?1.08:1
 const rival=enemies.value.get(id)
 const reinforcement=rival===undefined?1:1.1+Math.min(.18,s.world.lands[rival].length*.001)
 const mult=(1+(stars46(pid)-4)*.025)*ringMult*provMult*keepGapMult*halicCut*late*capital*reinforcement*(kind==='field'?1.07:kind==='fatih'?1.025:1.14)
 // Even a large first province can be taken by the starting garrison.
 const safety=l.keep<=1?Math.min(1,(kind==='field'?1580:1940)/((f.keep+2*f.tower+f.fence)*mult)):1
 // Depth replaces level scaling, so the two tower bonuses never stack.
 const towerMult=1+towerBonusFor(id)
 return {
  ...f,
  ringMult:Number(ringMult.toFixed(2)),
  provMult:Number(provMult.toFixed(2)),
  keepGapPct:keepGate.bonusPct,
  keepGateLocked:keepGate.locked,
  keepGateReq:keepGate.requiredKeep,
  subLeft:unconqueredSubs(id),
  keep:Math.round((f.keep+260*rings)*mult*safety),
  fence:Math.round((f.fence+62*rings)*mult*safety),
  tower:Math.round((f.tower+36*rings)*mult*safety*towerMult)
 }
}
const activeEnvoyIds=computed(()=>s.envoys.filter(id=>!owned.value.has(id)&&!uprisingIds.value.includes(id)))
const envoyLimitReached=computed(()=>activeEnvoyIds.value.length>=MAX_ACTIVE_ENVOYS)
function registerEnvoy(id:number,at=now.value){
 if(!s.envoys.includes(id))s.envoys.push(id)
 s.envoyExpiry[id]=at+ENVOY_DURATION_MS
}
function clearEnvoy(id:number){
 const idx=s.envoys.indexOf(id)
 if(idx>=0)s.envoys.splice(idx,1)
 delete s.envoyExpiry[id]
}
function envoyLeftText(id:number):string{
 const exp=s.envoyExpiry[id]
 if(!exp)return ''
 return left(exp)
}
function pruneExpiredEnvoys(curNow=now.value){
 if(!s.envoys.length)return
 const upSet=new Set(uprisingIds.value)
 const engaged=new Set<number>([s.march?.id||0,s.march2?.id||0,s.war?.id||0].filter(Boolean))
 const expiredNames:string[]=[]
 const keep:number[]=[]
 for(const id of s.envoys){
  if(owned.value.has(id)){delete s.envoyExpiry[id];continue}
  if(upSet.has(id)){keep.push(id);continue}
  if(!s.envoyExpiry[id])s.envoyExpiry[id]=curNow+ENVOY_DURATION_MS
  if(s.envoyExpiry[id]<=curNow&&!engaged.has(id)){
   delete s.envoyExpiry[id]
   const dName=district(id)?.name
   if(dName)expiredNames.push(dName)
  }else{
   keep.push(id)
  }
 }
 if(keep.length!==s.envoys.length){
  s.envoys=keep
  if(expiredNames.length){
   tell(L(`⏳ ${expiredNames.join(', ')} elçi süresi (24 sa) doldu — tekrar elçi göndermelisin.`,`⏳ Envoy mandate at ${expiredNames.join(', ')} expired (24h) — send a new envoy to attack.`))
  }
 }
}
function envoySeconds(id:number){
 const base=Math.min(180,12+Math.ceil(route(id).km*.25))
 const legSec=Math.max(4,Math.ceil(base/2))
 return legSec*2+3
}
function sendEnvoy(id:number){
 now.value=Date.now()
 pruneExpiredEnvoys(now.value)
 if(s.envoys.includes(id))return
 const keepGate=provinceCenterKeepGate(id)
 if(keepGate.locked){
  site.value='keep';modal.value='build';playSfx('error')
  return tell(L(`Yeni il merkezi için önce İç Kale Sv. ${keepGate.requiredKeep} gerekli! İlçe kalelerini almaya devam edebilirsin.`,`Keep Lv. ${keepGate.requiredKeep} is required before sending an envoy to a new province center! Sub-districts remain open.`))
 }
 if(s.envoyTrip){playSfx('error');return tell(L('Elçi şu an '+district(s.envoyTrip.id).name+' yolunda!','Envoy is currently heading to '+district(s.envoyTrip.id).name+'!'))}
 if(activeEnvoyIds.value.length>=MAX_ACTIVE_ENVOYS){
  playSfx('error')
  return tell(L(`En fazla ${MAX_ACTIVE_ENVOYS} ilçeye aynı anda elçi gönderilebilir (${activeEnvoyIds.value.length}/${MAX_ACTIVE_ENVOYS})! Yeni elçi için önce bir hedefi fethet veya 24 saatlik sürenin dolmasını bekle.`,`At most ${MAX_ACTIVE_ENVOYS} districts can have active envoys at once (${activeEnvoyIds.value.length}/${MAX_ACTIVE_ENVOYS})! Conquer an active target first or wait for a 24h mandate to expire.`))
 }
 if(!front.value.some(d=>d.id===id))return
 const r=route(id)
 const sec=envoySeconds(id)
 s.envoyTrip={id,from:r.from,sent:now.value,end:now.value+sec*1000,pauseMs:ENVOY_PAUSE_MS}
 playSfx('scout')
 tell(L(`Atlı elçi ${district(id).name} kalesine yola çıktı! Gidiş-dönüş (${sec} sn · 3 sn görüşme) sonunda yanıt getirecek.`,`Mounted envoy dispatched to ${district(id).name}! Round-trip (${sec}s · 3s talks) before returning with their reply.`))
}
function openEnvoyReturnSiege(){
 const m=envoyReturnModal.value
 envoyReturnModal.value=null
 if(!m)return
 switchStage('map')
 pick(m.id)
 openModal('targets')
}
function openBotBribeOnMap(){
 const m=botBribeModal.value
 botBribeModal.value=null
 if(!m)return
 switchStage('map')
 pick(m.id)
}
function pickRegion(id:number){focus.value=border.value.has(id)?id:0;target.value=0;page.value=0}
function pick(id:number){
 if(!district(id))return
 playSfx('select')
 mapCardId.value=id
 if(owned.value.has(id)||front.value.some(d=>d.id===id)){
  pickRegion(district(id).province_id)
  target.value=id
 }
}
const mapCardInfo=computed(()=>{
 const id=mapCardId.value
 if(!id||!district(id))return null
 const d=district(id)
 const isOwned=owned.value.has(id)
 const isFront=front.value.some(x=>x.id===id)
 const isIsland=isSeaOnly(id)
 const isCoast=coast46.has(id)
 const hasEnvoy=s.envoys.includes(id)||uprisingIds.value.includes(id)
 const envoyBusy=s.envoyTrip?.id===id
 const activeUprising=findUprisingByDistrict(s.uprising,id)
 const rivalIdx=enemies.value.get(id)
 const provName=province(d.province_id)||''
 const km=distance(s.capital||s.owned[0]||home,id)
 const missing=plan.value.remaining.get(d.province_id)||[]
 const isProvCenter=provinceCenterSet.has(id)
 const isCurrentCapital=id===(s.capital||home)
 const capEntry=isOwned&&isProvCenter?ownedProvinceCapitals.value.find(x=>x.id===id):undefined
 const canMoveCapitalHere=Boolean(capEntry&&capEntry.inRange&&canMoveCapitalToday.value&&!s.march&&!s.war&&!s.world.raid)
 const capMoveLabel=isCurrentCapital
  ? L('Mevcut Başkent','Current Capital')
  : !capEntry?.inRange
   ? L(`Başkent (>300 km · ${km} km)`,`Capital (>300 km · ${km} km)`)
   : !canMoveCapitalToday.value
    ? L('Başkent (Bugün Kullanıldı)','Capital (Used Today)')
    : (s.march||s.war||s.world.raid)
     ? L('Başkent (Seferde)','Capital (Busy)')
     : L('Başkent Olarak Ata','Set as Capital')
 let farMsg=''
 if(!isOwned&&!isFront){
  if(d.province_id===34&&provinceCenterSet.has(id)&&!canBesiegeIstanbul.value)farMsg=L('İstanbul 8 aşamalı fetih hazırlıkları tamamlanmadan Fatih’e girilemez!','Complete all 8 İstanbul prep stages before besieging Fatih!')
  else if(plan.value.closed&&d.province_id!==s.origin42)farMsg=L('Önce '+plan.value.first.name+' ilini tamamla.','Complete '+plan.value.first.name+' province first.')
  else if(missing.length&&border.value.has(d.province_id))farMsg=L('İl merkezinden önce '+missing.length+' komşu ilçe fethedilmeli.','Capture '+missing.length+' neighboring district(s) first.')
  else farMsg=L('Bu bölge şu an çok uzak ('+km+' km)! Önce aradaki sınır kalelerini fethetmelisin.','Too far ('+km+' km)! Capture intermediate border castles first.')
 }
 const keepGate=provinceCenterKeepGate(id)
 return {id,name:d.name,provName,isOwned,isFront,isIsland,isCoast,hasEnvoy,envoyBusy,activeUprising,isProvCenter,isCurrentCapital,canMoveCapitalHere,capMoveLabel,rival:rivalIdx!==undefined?factions[rivalIdx]:null,rivalTitles:rivalIdx!==undefined?botTitleProfiles.value[rivalIdx]:null,km,farMsg,level:difficulty(id),hp:castle(id).keep,keepGate}
})
const centerGoal=computed(()=>{
  const p=choices.value[0]?.province_id
  if(!p||choices.value.some(d=>d.province_id!==p))return null
  const id=provinceCenterByProvince.get(p)!
  return {id,name:district(id).name,left:plan.value.remaining.get(p)?.length||0}
})
const targetTab93=ref<'ready'|'road'|'all'>('all')
function envoyReady93(id:number,at=now.value){
 return uprisingIds.value.includes(id)||(s.envoys.includes(id)&&(s.envoyExpiry[id]||0)>at)
}
const available93=computed(()=>front.value.filter(d=>!owned.value.has(d.id)&&d.id!==s.march?.id&&d.id!==s.march2?.id))
const inRegion93=computed(()=>available93.value.filter(d=>!focus.value||d.province_id===focus.value))
const ready93=computed(()=>inRegion93.value.filter(d=>envoyReady93(d.id)&&!uprisingIds.value.includes(d.id)))
const road93=computed(()=>inRegion93.value.filter(d=>s.envoyTrip?.id===d.id))
const revolts93=computed(()=>available93.value.filter(d=>uprisingIds.value.includes(d.id)))
function unavailable93(id:number){
 return Number((isSeaOnly(id)&&(!activePorts46.value.length||myFleet.value.isEmpty||myFleet.value.isDamaged))||
 (district(id).province_id===34&&provinceCenterSet.has(id)&&!canBesiegeIstanbul.value))
}
const options=computed(()=>{
 if(targetTab93.value==='road')return road93.value
 if(targetTab93.value==='ready')return [...ready93.value].sort((a,b)=>unavailable93(a.id)-unavailable93(b.id)||
  s.envoyExpiry[a.id]-s.envoyExpiry[b.id]||route(a.id).km-route(b.id).km||a.id-b.id)
 return [...inRegion93.value].sort((a,b)=>Number(envoyReady93(b.id))-Number(envoyReady93(a.id))||
  Number(b.id===target.value)-Number(a.id===target.value)||Number(b.id===bounty.value)-Number(a.id===bounty.value)||difficulty(a.id)-difficulty(b.id)||a.id-b.id)
})
watch(modal,v=>{if(v==='targets'){focus.value=0;page.value=0;targetTab93.value=ready93.value.length?'ready':'all'}})
watch(targetTab93,()=>page.value=0)
watch(()=>s.envoyTrip?.id,(id,old)=>{if(!id&&old&&modal.value==='targets'&&targetTab93.value==='road'&&envoyReady93(old))targetTab93.value='ready'})
watch(options,list=>{if(page.value*3>=list.length)page.value=0})
const choices=computed(()=>options.value.slice(page.value*3,page.value*3+3))
function route(id:number,naval=false){
 const cap=s.capital||s.owned[0]||home
 const sea=naval||isSeaOnly(id)||isSeaOnly(cap)
 // Ships depart STRICTLY from built ports in Coastal Port Provinces (preferring unblocked sea basin first!)
 const port=sea
  ? (activePorts46.value.slice().sort((a,b)=>{
      const ba=checkSeaCorridor(a,id,s.owned,s.world.lands).blocked?1:0
      const bb=checkSeaCorridor(b,id,s.owned,s.world.lands).blocked?1:0
      return ba-bb||distance(id,a)-distance(id,b)
    })[0]||0)
  : cap
 const from=sea?(port||cap):cap
 // Maritime routes strictly follow open-water coastline anchors & waypoints (never over land!)
 const km=sea&&port?seaRouteKm(computeSeaRoute(port,id),port,id):distance(from,id)
 // $1 Instant Attack package: 0s travel for bordering castles with Envoy sent!
 if(s.entitlements.instantAttack&&!sea&&s.envoys.includes(id)){
  return {km,from,sec:0}
 }
 const pace=sea?(edict.value===3?.34:.44):(edict.value===3?.52:.80)*(1-boost43(5))
 const baseSec=sea?(14+Math.round(km*pace)):(30+Math.round(km*pace))
 const sec=Math.max(sea?18:40,Math.ceil(baseSec*(sea?ships46[s.ship46].speed:1)))
 return {km,from,sec}
}
function clock(sec:number){return Math.floor(sec/60)+'∶'+String(sec%60).padStart(2,'0')}

// Knowledge-based Ottoman & Anatolian history quiz tied to attack target & current capital (province + district)
const quizContext=computed(()=>{
 const tId=target.value||bounty.value||front.value[0]?.id||0
 const hId=s.capital||s.owned[0]||home
 const td=tId?district(tId):null
 const hd=hId?district(hId):null
 return {
  targetProvinceId:td?.province_id,
  targetDistrictName:td?.name,
  targetProvinceName:td?province(td.province_id):undefined,
  homeProvinceId:hd?.province_id,
  homeDistrictName:hd?.name,
  homeProvinceName:hd?province(hd.province_id):undefined,
 }
})
const QUIZ_ASKED_STORE='akin-asked-quiz-v1'
function allAskedQuiz():string[]{
 const set=new Set<string>(Array.isArray(s.askedQuiz)?s.askedQuiz:[])
 try{
  const stored=JSON.parse(localStorage.getItem(QUIZ_ASKED_STORE)||'[]')
  if(Array.isArray(stored))stored.forEach((id:string)=>{if(typeof id==='string')set.add(id)})
 }catch{}
 return [...set]
}
function recordAskedQuiz(id:string){
 if(!id)return
 if(!s.askedQuiz.includes(id))s.askedQuiz.push(id)
 try{
  const merged=allAskedQuiz()
  if(!merged.includes(id))merged.push(id)
  localStorage.setItem(QUIZ_ASKED_STORE,JSON.stringify(merged))
 }catch{}
}
const ottomanQ=ref<ReturnType<typeof pickOttomanQuestion>>(null)
const currentQuizAnswered=ref(false)
const returnToBriefId=ref(0)
function finishQuizToBrief(){
 const tid=returnToBriefId.value
 returnToBriefId.value=0
 quizResult.value=null
 ottomanQ.value=null
 currentQuizAnswered.value=false
 modal.value=''
 if(tid&&front.value.some(d=>d.id===tid)&&!s.march&&!s.war){
  briefTargetId.value=tid
 }
}
const quizCorrectCount=computed(()=>new Set(Array.isArray(s.correctQuiz)?s.correctQuiz:[]).size)
const canRefreshQuiz=computed(()=>quizCorrectCount.value>=QUIZ_BANK_SIZE&&(s.quizCycle||0)<1)
const historyComplete=computed(()=>s.quizCycle===1&&quizCorrectCount.value>=QUIZ_BANK_SIZE)
function refreshQuizRound(){
 if(!canRefreshQuiz.value)return
 s.quizCycle=1;s.quizPending=''
 s.askedQuiz=[]
 s.correctQuiz=[]
 s.quizDefer={}
 try{localStorage.removeItem(QUIZ_ASKED_STORE)}catch{}
 playSfx('chest')
 tell(L(`Sorular yenilendi! 2. ve son tur başladı (0/${QUIZ_BANK_SIZE}).`,`Questions refreshed! Round 2 of 2 has begun (0/${QUIZ_BANK_SIZE}).`))
 if(!s.boost&&!s.march&&!s.war)nextHistory()
}
function nextHistory(){
 quizResult.value=null
 currentQuizAnswered.value=false
 if(s.boost||s.march||s.war||quizLockedSession.value){
  if(s.boost&&returnToBriefId.value){finishQuizToBrief();return}
  ottomanQ.value=null;modal.value='';return
 }
 const extra=historyComplete.value
 if(quizCorrectCount.value>=QUIZ_BANK_SIZE&&(!extra||!s.quizTicket)){
  ottomanQ.value=null;return
 }
 const seed=s.day*17+s.quiz*31+Date.now()%97
 const pick=(excluded:string[])=>pickOttomanQuestion(quizContext.value,seed,excluded)
 const only=(id:string)=>pick(OTTOMAN_QUESTIONS_ALL.map(q=>q.id).filter(k=>k!==id))
 let picked=s.quizPending&&(extra||!s.correctQuiz.includes(s.quizPending))?only(s.quizPending):null
 if(!picked&&extra)picked=pick(s.quizExtras)
 if(!picked&&!extra){
  const missed=Object.entries(s.quizDefer).filter(([id])=>!s.correctQuiz.includes(id)).sort((a,b)=>a[1]-b[1])
  // Retry the oldest due mistake after ten other answers. Only shorten the gap when no alternatives remain.
  if(missed.length&&missed[0][1]<=s.quiz)picked=only(missed[0][0])
  const avoid=[...s.correctQuiz,...missed.map(([id])=>id)]
  picked??=pick([...avoid,...s.askedQuiz])
  picked??=pick(avoid)
  if(!picked&&missed.length)picked=only(missed[0][0])
 }
 ottomanQ.value=picked
 s.quizPending=picked?.question.id||''
}
const shuffledChoices=computed(()=>ottomanQ.value?ottomanQ.value.shuffled:[])
function answerOttoman(choiceIdx:number){
 if(s.march||s.war||s.boost||quizResult.value||quizLockedSession.value||!ottomanQ.value)return
 const q=ottomanQ.value.question
 currentQuizAnswered.value=true
 const extra=historyComplete.value
 if(extra&&!s.quizTicket)return
 s.quizPending='';s.quiz++
 if(extra){
  s.quizTicket=false
  s.quizExtras=[...s.quizExtras,q.id].slice(-20)
 }else recordAskedQuiz(q.id)
 const ok=choiceIdx===q.correct
 quizResult.value={ok,fact:q.fact}
 if(ok){
  s.boost=true
  s.xp+=25
  if(s.quizDefer&&q.id in s.quizDefer)delete s.quizDefer[q.id]
  if(!Array.isArray(s.correctQuiz))s.correctQuiz=[]
  if(!s.correctQuiz.includes(q.id))s.correctQuiz.push(q.id)
  s.record44.quizRight=(s.record44.quizRight||0)+1
  quizFails.value=0
  playSfx('coin')
  tell(L(`Doğru! (${quizCorrectCount.value}/${QUIZ_BANK_SIZE}) · Sıradaki 1 seferde +%15 güç · +25 XP`,`Correct! (${quizCorrectCount.value}/${QUIZ_BANK_SIZE}) · +15% power next siege · +25 XP`))
 }else{
  // Defer missed question by 10 questions so it does not reappear right away!
  if(!extra)s.quizDefer={...(s.quizDefer||{}),[q.id]:s.quiz+10}
  s.askedQuiz=(s.askedQuiz||[]).filter(id=>id!==q.id)
  try{
   const stored=JSON.parse(localStorage.getItem(QUIZ_ASKED_STORE)||'[]')
   if(Array.isArray(stored))localStorage.setItem(QUIZ_ASKED_STORE,JSON.stringify(stored.filter((id:string)=>id!==q.id)))
  }catch{}
  quizFails.value++
  playSfx('error')
  if(quizFails.value>=3){
   quizLockedSession.value=true
   tell('3 yanlış hak doldu! Yeniden giriş yapana kadar tarih meydanı kapalı.')
  }else{
   tell('Yanlış! Kalan hak: '+(3-quizFails.value)+' · Doğru: '+q.choices[q.correct])
  }
 }
}

const battleAway46=ref(false)
let busyAt46=0
const w=computed(()=>s.war),turn=ref<InstanceType<typeof Battlefield>['$props']['turn']>(),play=ref(0),busy=ref(false)
// True during active attack, defense, or naval battle screens (keeps them free of troop & tip notifications)
watch(()=>[w.value,modal.value,hubOpen.value,intro.value,startScreen.value,tourOpen.value,coachStep.value] as const,([warOn,modOn,hubOn,intOn,stOn,tOn,cOn])=>{
 if(!warOn&&!modOn&&!hubOn&&!intOn&&!stOn&&!tOn&&!cOn&&coachPending.value){
  const nextId=coachPending.value
  coachPending.value=null
  if(nextId==='keep'&&!s.coachFlags.keep0){
   coachStep.value='keep'
  }else if(nextId==='workers'&&!s.coachFlags.keep1Workers){
   coachStep.value='workers'
  }
 }
})
const inBattleScreen=computed(()=>Boolean(s.war?.status==='active'||s.march?.sea45))
watch(inBattleScreen,active=>{
 if(active){
  activeTip.value=''
  notice.value=''
  clearTimeout(timeout)
  clearTimeout(tipHideTimer)
 }
})
const briefTargetId=ref(0),seaPlan46=ref(false)

function routeRisk(from:number,id:number,sea:boolean,boost:boolean){
 const hop=plan.value.hops.get(district(id).province_id)??0
 const deep=hop>=2
 const cross=routeCrossesEnemy(from,id,s.world.lands)
 const risk=sea ? 0 : deep ? (boost ? 0.25 : 0.5) : (cross.crosses&&!boost ? 0.25 : 0)
 return {hop,deep,risk,entry:cross.crosses?cross.entry:.75,bot:cross.bot}
}
function ambushSurvivors(counts:number[]){
 const remaining=counts.slice()
 let lost=Math.ceil(total(counts)/2)
 for(let i=0;i<remaining.length&&lost;i++){
  const n=Math.min(lost,remaining[i]);remaining[i]-=n;lost-=n
 }
 return remaining
}
function minimumLoss(count:number){return count>1?Math.min(count-1,Math.ceil(count*.15)):0}
const siegeBrief=computed(()=>{
 const expedition=expeditionTroops91()
 const expeditionCount=total(expedition)
 const expeditionCap=s.entitlements.secondArmy?armyCapacity91.value:capacity.value
 const id=briefTargetId.value
 if(!id||!district(id))return null
 const d=district(id)
 const c=castle(id)
 const r=route(id,seaPlan46.value)
 const cmd=activeCommander.value
 const layers=buildCastleLayers(c.keep,c.tower,c.fence,c.level,theater(id))
 const totalHp=layers.hp.reduce((a,b)=>a+b,0)+layers.outerWall+layers.innerWall
 const might=power.value+(s.boost?15:0)+(s.prepared44.includes(d.province_id)?8:0)
 const critChance=(rank.value.current.critBonus+cmd.critBonus)/100
 const critAvg=1+critChance*0.45
 const troopRows:{name:string,count:number}[]=[]
 types.forEach((u,i)=>{
  const cnt=expedition[i]||0
  if(cnt)troopRows.push({name:u.name,count:cnt})
 })

 // Accurate deterministic multi-layer combat projection mirroring stage() & non-İstanbul province center defense
 const isNonIstCenter=provinceCenterSet.has(id)&&id!==istanbulId
 const simulate=(unitCounts:number[],extraMight=0)=>{
  const ordered=types.map((_,i)=>i).sort((a,b)=>types[a].marchOrder-types[b].marchOrder)
  const units=ordered.flatMap(type=>Array.from({length:unitCounts[type]||0},()=>({type,hp:scaledTypes.value[type].hp,x:0})))
  const startCount=units.length
  if(!startCount)return {won:false,survRatio:0,dmgRatio:0,chance:0,estLost:0,lossPct:0}
  const hp=layers.hp.slice()
  let fence=layers.outerWall
  let wall2=layers.innerWall
  const simMight=might+extraMight
  const scene=theater(id)
  const rifles=c.level>=4
  const artillery=c.level>=7
  const subLeft=c.subLeft
  const subTotal=provinceSubTotal(id)
  const ringFire=subLeft>0?(1+subLeft/Math.max(1,subTotal))*Math.min(2.6,c.ringMult):Math.min(2.6,c.ringMult*Math.min(2.4,c.provMult))
  // Mirror average defensive posture on fortified province centers (excluding İstanbul)
  const centerDefAtkMult=isNonIstCenter?(subLeft>0?0.90:0.95):1
  const centerDefFireMult=isNonIstCenter?(subLeft>0?1.12:1.05):1
  const depth=startCount>24?Math.max(.25,Math.sqrt(24/startCount)):1
  const effArm=1-armor.value/100

  const simMaxRounds=(id===istanbulId||(cities44.includes(d.province_id)&&provinceCenterSet.has(id)))?8:6
  for(let round=1;round<=simMaxRounds;round++){
   const hasStructs=fence>0||wall2>0||hp.slice(1).some(h=>h>0)
   const o=hasStructs?1:0
   let wallShock=false
   for(let j=0;j<5;j++){
    const divMult=troopDiversityFromSoldiers(units,unlockedClassCount.value).mult
    const extraT=(hp[3]||0)>0?3:(hp[4]||0)>0?4:0
    const mainT=hp[1]>0?1:hp[2]>0?2:0
    const tower=extraT||mainT
    const aim=fence>0?6:wall2>0?5:tower?tower:0
    for(let idx=0;idx<units.length;idx++){
     const u=units[idx]
     if(!u.hp)continue
     const spec=scaledTypes.value[u.type]||scaledTypes.value[0]
     u.x=Math.min(spec.stopX,u.x+spec.speed)
     if(u.x<spec.rangeX||(spec.slowFire&&(j+round-1)%2))continue
     const mult=[1.2,aim?1.28:1,.85,1.2,1.15][o]
     const wallBonus=aim?spec.wallMult:([1.06,.92,1.12,.82,1.23,.96,.94,1.18,1.08,1.32][u.type]||1)
     const cmdBonus=cmd.archetypeBonus?.includes(spec.archetype)&&(cmd.id!==2||aim)?cmd.dmgMult:1
     const lagimBonus=s.fatih.lagimci&&aim>0?1.2:1
     const sahiBonus=s.fatih.sahi&&spec.archetype==='cannon'?1.4:1
     const mancinikBonus=s.fatih.mancinik&&aim>0?1.15:1
     const bannerHit=(aim?1+boost43(3):1)*(insignia.value&&classes[insignia.value.side-4]===spec.archetype?1.12:1)
     const tactical=scene==='gate'&&!aim?1.12:1
     const dmg=Math.max(1,Math.round(1.0*bannerHit*depth*tactical*spec.damage*mult*wallBonus*cmdBonus*lagimBonus*sahiBonus*mancinikBonus*critAvg*divMult*centerDefAtkMult*(1+simMight/100)*(!aim&&!tower?1.12:1)))
     if(aim===6){const prevV=fence;fence=Math.max(0,fence-dmg);if(prevV>0&&fence===0)wallShock=true}
     else if(aim===5){const prevV=wall2;wall2=Math.max(0,wall2-dmg);if(prevV>0&&wall2===0)wallShock=true}
     else{const prevV=hp[aim];hp[aim]=Math.max(0,hp[aim]-dmg);if(aim>0&&prevV>0&&hp[aim]===0)wallShock=true}
    }
    if(!hp[0])break
    const counter=c.sortie&&!fence&&!wall2&&j%2===0
    const extraPorts=[...((hp[3]||0)>0&&j%2===0?[6]:[]),...((hp[4]||0)>0&&j%2===1?[7]:[])]
    const ports=[0,1,2,...extraPorts,...(rifles?[3+j%2]:[]),...(artillery&&(j===2||(j===4&&!hp.slice(1).some(h=>h>0)))?[5]:[])]
    for(const k of ports){
     if(!hp[0])break
     if(k<3&&!hp[k])continue
     if(k===6&&!(hp[3]||0))continue
     if(k===7&&!(hp[4]||0))continue
     const pri=(u:{type:number,hp:number,x:number})=>u.x+(types[u.type]?.archetype==='infantry'?8:types[u.type]?.archetype==='cavalry'?5:0)
     let best=-1
     for(let idx=0;idx<units.length;idx++){
      const u=units[idx]
      if(u.hp&&(best<0||pri(u)>pri(units[best])))best=idx
     }
     if(best<0)break
     const u=units[best]
     const shockMult=wallShock?0.85:1
     const strength=(1-boost43(8))*(12+Math.min(62,c.level*1.05))*ringFire*shockMult*centerDefFireMult
     const factor=(o===0?1.2:1)*effArm
     const stIdx=['infantry','cavalry','musket','sapper','cannon'].indexOf(types[u.type].archetype)
     const impact=(k===5?[1.05,.84,1.18,1.21,1.55]:k>=3&&k<=4?[1.02,1.45,1.08,1.25,.72]:[1.16,.97,1.2,1.08,.7])[stIdx]||1
     const volley=round===1&&j===0&&k===0?Math.ceil(scaledTypes.value[u.type].hp*.42):0
     const portScale=[.92,1,1,.74,.74,1.4,.62,.62][k]??.8
     const shot=volley+strength*factor*impact*portScale*(counter&&k>=3&&k<=4?1.5:1)
     u.hp=Math.max(0,u.hp-Math.max(1,Math.round(shot)))
    }
    if(!units.some(u=>u.hp))break
   }
   if(!hp[0]||!units.some(u=>u.hp))break
  }
  const remHp=hp.reduce((a,b)=>a+b,0)+fence+wall2
  const dmgRatio=Math.max(0,Math.min(1,(totalHp-remHp)/Math.max(1,totalHp)))
  const rawAlive=units.filter(u=>u.hp>0).length
  const won=hp[0]<=0
  const minDead=minimumLoss(startCount)
  const estLost=won?Math.max(startCount-rawAlive,minDead):Math.max(startCount-rawAlive,Math.ceil(startCount*0.75))
  const alive=Math.max(won?1:0,startCount-estLost)
  const survRatio=alive/startCount
  const lossPct=Math.round((estLost/startCount)*100)
  // On non-İstanbul province centers still backed by sub-districts, scale narrow wins honestly with real defense
  const winBase=isNonIstCenter&&subLeft>0?42:58
  let ch=won
   ? Math.round(Math.min(90,winBase+(Math.min(0.75,survRatio)/0.75)*(90-winBase)))
   : Math.round(Math.max(5,Math.min(52,5+dmgRatio*47)))
  return {won,survRatio,dmgRatio,chance:ch,estLost,lossPct}
 }

 const isIstanbul=id===istanbulId
 const expSoldiers=expedition.flatMap((cnt,type)=>Array.from({length:cnt||0},()=>({type})))
 const istFit=isIstanbul?evaluateIstanbulArmyFit(expSoldiers,types,myFleet.value.count,myFleet.value.ready,5):null
 const diversity=troopDiversityFromCounts(expedition,unlockedClassCount.value)
 const isSeaPlan=seaPlan46.value||isSeaOnly(id)
 const {hop,risk}=routeRisk(r.from,id,isSeaPlan,s.boost)
 function forecast(counts:number[]){
  const full=simulate(counts,0)
  if(!risk)return {...full,fullChance:full.chance,afterChance:full.chance}
  const remaining=ambushSurvivors(counts)
  const hit=simulate(remaining,0)
  const lost=total(counts)-total(remaining)
  const estLost=Math.round(full.estLost*(1-risk)+(hit.estLost+lost)*risk)
  return {...full,fullChance:full.chance,afterChance:hit.chance,chance:Math.round(full.chance*(1-risk)+hit.chance*risk),estLost,lossPct:Math.round(100*estLost/Math.max(1,total(counts)))}
 }
 const sim=forecast(expedition)
 let navalInfo:null|{
  corridor:SeaCorridorInfo
  portId:number
  portName:string
  portLevel:number
  seaWinPct:number
  landChance:number
  estShipsLost:number
  enemyShips:number
  fleetCount:number
  fleetHullPct:number
  fleetReady:boolean
  blocked:boolean
  reason:string
 }=null
 if(isSeaPlan){
  const portId=r.from
  const pSum=portFleetSummary(s,portId)
  const corridor=checkSeaCorridor(portId,id,s.owned,s.world.lands,(bi)=>rivalDisplayName(bi))
  const fleetList=pSum.ships
  const fleetReady=pSum.ready
  const blocked=corridor.blocked||!fleetReady
  const odds=estimateNavalWinPct(fleetList,s.navy45,s.ship46,difficulty(id),corridor.blocked||!fleetReady,corridor.enemyMult,l.keep)
  const pName=district(portId)?.name||''
  const reason=corridor.blocked?corridor.reason:!fleetReady?L(`${pName} limanındaki filo hasarlı veya boş! Önce Tersane’de onar/inşa et.`,`Fleet at ${pName} harbor is damaged or empty! Repair or build ships first.`):corridor.reason
  navalInfo={corridor,portId,portName:pName,portLevel:pSum.portLevel,seaWinPct:odds.seaWinPct,landChance:sim.chance,estShipsLost:odds.estShipsLost,enemyShips:odds.enemyShips,fleetCount:odds.fleetCount,fleetHullPct:pSum.hullPct,fleetReady,blocked,reason}
 }
 const chance=navalInfo
  ? (navalInfo.blocked?0:Math.max(3,Math.min(96,Math.round((navalInfo.seaWinPct/100)*(navalInfo.landChance/100)*100))))
  : sim.chance
 const estLost=sim.estLost
 const lossPct=sim.lossPct
 const subLeft=c.subLeft
 const freeSlots=Math.max(0,expeditionCap-expeditionCount)
 const isFull=freeSlots<=0
 // If barracks has free slots and chance < 75, compute exact extra squads (>=1) needed within capacity
 let needMore=0
 if(!isFull&&subLeft===0&&!navalInfo?.blocked&&chance<75){
  const bestUnlocked=types.reduce((best,u,i)=>unlockedUnits.value[i]?i:best,0)
  for(let add=1;add<=freeSlots;add++){
   const trial=expedition.slice()
   trial[bestUnlocked]=(trial[bestUnlocked]||0)+add
   if(forecast(trial).chance>=75){needMore=add;break}
  }
  if(!needMore)needMore=freeSlots
 }
 const tier:'high'|'mid'|'low'=chance>=75?'high':chance>=50?'mid':'low'
 let advice=''
 const unitLbl=armyScale.value.pluralLabel
 const totalMenNow=headcountOf(expeditionCount,l.keep)
 if(isIstanbul){
  advice=L(
   'Kostantiniyye’nin fethi hiçbir önceden hesaplanan orana sığmaz Hünkârım! Tüm görevler tamamlansa bile zafer tamamen birlik dengesine, donanmaya ve savaş meydanındaki son stratejine bağlıdır.',
   'The conquest of Constantinople cannot be reduced to odds! Even with all tasks completed, victory depends entirely on your army balance, fleet, and final battlefield strategy.',
  )
 }else if(navalInfo?.blocked){
  advice=navalInfo.reason
 }else if(subLeft>0){
  const supPct=Math.round(100*subLeft/Math.max(1,provinceSubTotal(id)))
  advice=`${province(d.province_id)} il merkezine bağlı ${subLeft}/${provinceSubTotal(id)} ilçe hâlâ düşman elinde (+%${supPct} savunma desteği). Doğrudan saldırabilir veya önce ilçeleri alıp bu desteği düşürebilirsin.`
 }else if(navalInfo&&navalInfo.seaWinPct<55){
  advice=L(`Deniz hattı çok riskli (Filo şansı ${odds98(navalInfo.seaWinPct)}, ~${navalInfo.estShipsLost} gemi kaybı). Limanı/filonu güçlendirip daha büyük bir donanmayla açıl!`,`Sea crossing is risky (Fleet odds ${odds98(navalInfo.seaWinPct)}, ~${navalInfo.estShipsLost} ships lost). Upgrade your harbor and build more ships first!`)
 }else if(tier==='high'){
  advice=`Hünkârım, ${expeditionCount} ${unitLbl} (${formatMen(totalMenNow)} nefer) ${d.name} surlarını aşacak güçte! Seferi hemen başlatabiliriz.`
 }else if(isFull){
  if(!s.boost){
   advice=`Ordumuz tam kadro (${expeditionCount}/${expeditionCap} ${unitLbl}), fakat hedef kale çetin. Tarih Meydanı’ndan +%15 güç bonusu alabilir, İç Kale’yi yükselterek ordu kapasitesini artırabilir veya daha güçlü birlik sınıflarına geçebilirsin.`
  }else{
   advice=`Ordumuz tam kadro (${expeditionCount}/${expeditionCap} ${unitLbl}) ve +%15 tarih bonusu etkin. Zafer şansını artırmak için İç Kale’yi yükseltip kapasiteyi genişlet, daha güçlü sınıflar aç veya önce daha kolay bir komşu ilçeyi fethet.`
  }
 }else if(tier==='mid'){
  advice=`Çetin bir kuşatma olacak, zayiat verebiliriz. Kışladan ${needMore} ${unitLbl} daha eğitip ${expeditionCount+needMore}/${expeditionCap} ${unitLbl} gücüne ulaşmanı${!s.boost?' veya Tarih bonusu (+%15) almanı':''} tavsiye ederim.`
 }else{
  advice=`Tehlike büyük! Mevcut ${expeditionCount} ${unitLbl} bu kaleye yetmez, ordumuz dağılabilir. Önce Kışla’dan ${needMore} ${unitLbl} daha eğitip (${expeditionCount+needMore}/${expeditionCap}) kaleni güçlendirmeni öneririm.`
 }
 if(!isIstanbul&&!navalInfo?.blocked&&subLeft===0&&diversity.pct<0){
  advice+=L(' (Tek çeşit birlik −%10 güç verir; farklı sınıflar ekleyerek +%30’a kadar bonus alabilirsin.)',' (Single unit type suffers −10% power; mix classes for up to +30% bonus.)')
 }
 return {risk,towerBonus:Math.round(100*towerBonusFor(id)),fullChance:sim.fullChance,afterChance:sim.afterChance,id,name:d.name,prov:province(d.province_id)||'',level:c.level,fortTier:layers.tier,totalHp,keep:layers.hp[0],towers:layers.hp.slice(1).reduce((a,b)=>a+b,0),towerCount:layers.hp.length-1,fence:layers.outerWall,wall2:layers.innerWall,subLeft,ringMult:c.ringMult,keepGapPct:c.keepGapPct,sec:r.sec,km:r.km,troopRows,armyCount:expeditionCount,totalMenNow,unitLbl,isFull,needMore,chance,estLost,lossPct,tier,advice,diversity,navalInfo,isIstanbul,istFit,hop}
})

function attack(id:number,naval=false){
 mapCardId.value=0
 // Strictly enforce sea-only conquest for island districts (NO land bridge!)
 if(isSeaOnly(id)&&!naval){
  playSfx('error')
  return tell(district(id).name+' için karadan geçiş yok! Yalnızca hasarsız savaş gemisiyle Denizden Kuşatma yapılabilir.')
 }
 const useSea=naval||isSeaOnly(id)
 seaPlan46.value=useSea
 if(!front.value.some(d=>d.id===id))return tell(L('Önce sınırındaki açık ilçeleri fethet.','Conquer open border districts first.'))
 if(!envoyReady93(id,Date.now())&&!uprisingIds.value.includes(id)){
  playSfx('error')
  return tell('Önce '+district(id).name+' ilçesine Elçi göndermelisin!')
 }
 if(district(id).province_id===34&&provinceCenterSet.has(id)&&!canBesiegeIstanbul.value){
  modal.value='istanbul'
  playSfx('horn')
  return tell(L('İstanbul için 8 Aşamalı Fetih görevlerini tamamla! ('+fatihDoneCount.value+'/8)','Complete all 8 İstanbul Conquest stages first! ('+fatihDoneCount.value+'/8)'))
 }
 const keepGate=provinceCenterKeepGate(id)
 if(keepGate.locked){
  site.value='keep';modal.value='build';playSfx('error')
  return tell(L(
   `Yeni il merkezi için İç Kale Sv. ${keepGate.requiredKeep} gerekli! (Mevcut: Sv. ${l.keep} · İl sınırı ${keepGate.conquered}/${keepGate.maxProvs}). İlçe kalelerini almaya devam edebilirsin.`,
   `Keep Lv. ${keepGate.requiredKeep} is required to conquer a new province center! (Current: Lv. ${l.keep} · Limit ${keepGate.conquered}/${keepGate.maxProvs}). You may still capture sub-districts.`
  ))
 }
 // Strict port-province & fleet readiness check: ships start ONLY from built coastal ports and stop ONLY at coastal port targets!
 if(useSea){
  if(!coast46.has(id)&&!isSeaOnly(id)){
   playSfx('error')
   return tell('Gemiler yalnızca denize kıyısı olan liman illerine ve adalara sefer yapabilir!')
  }
  if(maxPortLevel.value<1||!activePorts46.value.length){
   pendingNavalTargetId.value=id
   harborOpen46.value=true;playSfx('error')
   return tell(L('Denizden kuşatma için önce kıyı ilinde Liman Sv. 1 kurmalısın!','Build a Lv. 1 Harbor in a coastal province first!'))
  }
  const nearPort=route(id,true).from
  const pSum=portFleetSummary(s,nearPort)
  const pName=district(nearPort)?.name||''
  if(pSum.isEmpty){
   pendingNavalTargetId.value=id
   harborOpen46.value=true;playSfx('error')
   return tell(L(`${pName} limanında aktif savaş gemisi yok! Önce Tersane’den yeni gemi inşa et.`,`No active warships at ${pName} harbor! Build a ship in the Shipyard first.`))
  }
  if(pSum.isDamaged){
   pendingNavalTargetId.value=id
   harborOpen46.value=true;playSfx('error')
   return tell(L(`${pName} limanındaki filo hasarlı (%${pSum.hullPct})! Hasarlı gemilerle kuşatmaya çıkılamaz — önce Tersane’de tamir et.`,`Fleet at ${pName} harbor is damaged (${pSum.hullPct}%)! Repair in the Shipyard first.`))
  }
 }
 if(!army.value){modal.value='army';playSfx('error');return tell(L('Önce kışladan birlik eğit!','Train troops in the Barracks first!'))}
 const canUseSecond=!!s.entitlements.secondArmy&&!!s.march&&!s.march2&&s.march.id!==id
 if(s.war||(s.march&&!canUseSecond)||!front.value.some(d=>d.id===id))return tell(s.march?L('Ordu zaten seferde! (2. Ordu paketiyle aynı anda 2. cephe açabilirsin)','Army already marching! (2nd Army pack opens a 2nd front)'):L('Sefer şu an başlatılamıyor.','Cannot launch campaign right now.'))
 playSfx('select')
 briefTargetId.value=id
}
function applyTroopLossRatio(troops:number[],ratio:number):number{
 const before=total(troops)
 if(!before)return 0
 let toLose=Math.min(before,Math.max(1,Math.ceil(before*ratio)))
 const lost=toLose
 for(let i=0;i<troops.length&&toLose>0;i++){
  const n=Math.min(toLose,troops[i])
  troops[i]-=n;toLose-=n
 }
 return lost
}
const encounter=ref<{target:string,player:number[],hulls:number[],kinds:number[],losses:number,sunk:number,hits:NavalHit[]}|null>(null)
const navalHits=ref<NavalHit[]>([])
let encounterTimer=0
function dismissEncounter(){window.clearTimeout(encounterTimer);encounter.value=null}
function marchShips(m:March):FleetShip[]{
 const fleet=ensureFleet(s)
 if(Array.isArray(m.shipIds)&&m.shipIds.length){
  const wanted=new Set(m.shipIds)
  return fleet.filter(sh=>wanted.has(sh.id))
 }
 const pid=m.port46||m.from
 if(pid&&s.ports46?.[pid]?.level){
  const atPort=shipsAtPort(s,pid)
  if(atPort.length)return atPort
 }
 return fleet
}
function marchHullPct(m?:March|null):number{
 if(!m||!m.seaRoute45)return Math.max(0,Math.min(1,s.hull45/100))
 const ships=marchShips(m)
 if(!ships.length)return 0
 return Math.max(0,Math.min(1,ships.reduce((a,sh)=>a+Math.max(0,sh.hp),0)/Math.max(1,ships.reduce((a,sh)=>a+Math.max(1,sh.maxHp),0))))
}
function checkMarchAmbush(m:March,notifyModal=true):boolean{
 if(m.ambushChecked||m.seaDone45||m.sea45)return false
 if(m.seaRoute45){
  if(notifyModal&&now.value<m.sent+(m.end-m.sent)*0.45)return false
  m.ambushChecked=true
  const cor=checkSeaCorridor(m.from,m.id,s.owned,s.world.lands,(bi)=>rivalDisplayName(bi))
  const km=seaRouteKm(computeSeaRoute(m.from,m.id),m.from,m.id)
  const risk=seaAmbushChance(km,cor.enemyMult||1,!!m.boost)
  if(Math.random()>=risk)return false
  const fleet=marchShips(m)
  if(!fleet.length)return false
  let sunk=0
  const hits:NavalHit[]=[]
  for(const [index,sh] of fleet.entries()){
   const cut=Math.max(12,Math.round(sh.maxHp*(0.16+Math.random()*0.16)))
   hits.push({enemy:true,from:index%3,to:index,amount:Math.min(sh.hp,cut)})
   sh.hp=Math.max(0,sh.hp-cut)
   if(sh.hp===0)sunk++
  }
  const deadIds=new Set(fleet.filter(sh=>sh.hp<=0).map(sh=>sh.id))
  s.fleet70=ensureFleet(s).filter(sh=>!deadIds.has(sh.id))
  s.hull45=fleetStatus(s,maxPortLevel.value,l.keep).hullPct
  m.ambushed=true
  const allSunk=fleet.every(sh=>sh.hp<=0)
  const lostSquads=allSunk?applyTroopLossRatio(m.troops,0.70):0
  const lostMen=headcountOf(lostSquads,l.keep)
  const msg=L(
   `⚓ Deniz pususu! ${district(m.id).name} yolunda düşman korsanlar filomuza saldırdı`+(sunk?` (${sunk} gemi battı)`:'')+(allSunk?` · Tüm gemiler battı, ordunun %70’i (−${formatMen(lostMen)} nefer) kaybedildi!`:` · Kalan dayanım %${s.hull45}`),
   `⚓ Sea ambush! Enemy raiders struck our fleet en route to ${district(m.id).name}`+(sunk?` (${sunk} ship(s) sunk)`:'')+(allSunk?` · All ships sank — 70% of troops (−${formatMen(lostMen)}) lost!`:` · Hull ${s.hull45}%`)
  )
  eventLog(s.world,msg)
  logWar({castle:district(m.id).name,province:province(district(m.id).province_id)||'',kind:'ambush',menSent:allSunk?headcountOf(lostSquads+total(m.troops),l.keep):0,menLost:lostMen,note:msg})
  if(notifyModal&&!document.hidden&&!inBattleScreen.value&&!intro.value&&!startScreen.value){
   dismissEncounter()
   encounter.value={target:district(m.id).name,player:fleet.map(sh=>sh.hp),hulls:fleet.map(sh=>sh.maxHp),kinds:fleet.map(sh=>sh.kind),losses:lostSquads,sunk,hits}
   playSfx('ship_broadside')
   encounterTimer=window.setTimeout(dismissEncounter,3800)
  }else if(!inBattleScreen.value){playSfx('alarm');tell(msg)}
  return allSunk
 }
 const cross=routeRisk(m.from,m.id,false,!!m.boost)
 const risk=m.riskAtDeparture??cross.risk
 const isDeep=m.deepAtDeparture??cross.deep
 if(!risk){m.ambushChecked=true;return false}
 if(notifyModal&&now.value<m.sent+(m.end-m.sent)*(m.entryAtDeparture??cross.entry))return false
 m.ambushChecked=true
 if(Math.random()>=risk)return false
 const beforeTotal=total(m.troops)
 if(!beforeTotal)return false
 m.troops=ambushSurvivors(m.troops)
 const killed=beforeTotal-total(m.troops)
 m.ambushed=true;m.ambushLoss=killed
 if(m.afterAmbushChance!==undefined)m.estChance=m.afterAmbushChance
 const lostMen=headcountOf(killed,l.keep)
 const rivalName=cross.bot>=0&&factions[cross.bot]?rivalDisplayName(cross.bot):(isDeep?L('Derin Bölge Pususu','Deep Territory Ambush'):'Düşman Akıncıları')
 const wiped=total(m.troops)<=0
 const activeNow=!document.hidden&&!startScreen.value&&!intro.value
 logWar({
  castle:district(m.id).name,
  province:province(district(m.id).province_id)||'',
  kind:'ambush',
  menSent:headcountOf(beforeTotal,l.keep),
  menLost:lostMen,
  note:isDeep
   ? L('2. il derinliklerinde büyük pusu (%50 kayıp)! '+formatMen(lostMen)+' nefer şehit oldu.','Deep 2nd-province ambush (50% loss)! '+formatMen(lostMen)+' troops lost.')
   : L(rivalName+' pususu! '+formatMen(lostMen)+' nefer şehit oldu.',rivalName+' ambush! '+formatMen(lostMen)+' troops lost.'),
 })
 // Show ambush popup ONLY while the player is actively watching BEFORE the battle starts/ends!
 if(notifyModal&&activeNow&&!s.war&&now.value<m.end){
  playSfx('alarm')
  ambushModal.value={targetName:district(m.id).name,rivalName,lostUnits:killed,lostMen,wiped,deep:isDeep}
 }else if(activeNow&&!wiped){
  playSfx('alarm')
  tell(isDeep
   ? L(`Derin bölge pususu! ${district(m.id).name} yolunda ordunun %50’si (${formatMen(lostMen)} nefer) şehit oldu.`,`Deep territory ambush! 50% of your army (${formatMen(lostMen)} troops) fell en route to ${district(m.id).name}.`)
   : L(`${rivalName} pususu! ${district(m.id).name} yolunda ${formatMen(lostMen)} nefer şehit oldu.`,`${rivalName} ambush! ${formatMen(lostMen)} troops fell en route to ${district(m.id).name}.`))
 }
 return wiped
}
function confirmAttack(){
 const id=briefTargetId.value
 const canUseSecond=!!s.entitlements.secondArmy&&!!s.march&&!s.march2&&s.march.id!==id
 if(!id||id===s.march2?.id||!army.value||!envoyReady93(id,Date.now())||s.war||(s.march&&!canUseSecond)||!front.value.some(d=>d.id===id)){briefTargetId.value=0;return}
 const keepGate=provinceCenterKeepGate(id)
 if(keepGate.locked){briefTargetId.value=0;site.value='keep';modal.value='build';playSfx('error');return tell(L(`İç Kale Sv. ${keepGate.requiredKeep} gerekli! Önce kaleni yükselt.`,`Keep Lv. ${keepGate.requiredKeep} required! Upgrade your Keep first.`))}
 const useSea=seaPlan46.value||isSeaOnly(id)
 const r=route(id,useSea)
 const departPortSum=useSea?portFleetSummary(s,r.from):null
 if(useSea&&(!activePorts46.value.length||(!coast46.has(id)&&!isSeaOnly(id))||!departPortSum?.ready)){briefTargetId.value=0;harborOpen46.value=true;return tell(L('Gemiler yalnızca en yakın limandan sağlam filoyla kalkabilir!','Ships can only depart from the nearest harbor with an intact fleet!'))}
 if(useSea){
  const cor=checkSeaCorridor(r.from,id,s.owned,s.world.lands,(bi)=>rivalDisplayName(bi))
  if(cor.blocked){playSfx('error');return tell(cor.reason)}
 }
 now.value=Date.now()
 const forecast=siegeBrief.value?.id===id?siegeBrief.value:null
 const estChance=useSea?forecast?.chance:forecast?.fullChance
 // Departure Army Lock: snapshot exact troops leaving now; newly trained troops stay in castle garrison!
 const departing=expeditionTroops91()
 const departure=routeRisk(r.from,id,useSea,s.boost)
 const marchObj:March={afterAmbushChance:forecast?.afterChance,riskAtDeparture:departure.risk,entryAtDeparture:departure.entry,deepAtDeparture:departure.deep,ship46:s.ship46,coastal46:useSea,port46:useSea?r.from:undefined,shipIds:useSea&&departPortSum?departPortSum.ships.map(sh=>sh.id):undefined,seaRoute45:useSea,id,from:r.from,sent:now.value,end:now.value+r.sec*1000,boost:s.boost,troops:departing,bounty:id===bounty.value,estChance}
 s.troops=s.troops.map((n,i)=>n-departing[i]);s.boost=false;target.value=id
 briefTargetId.value=0;modal.value='';stageView.value='map'
 // $1 Instant Attack package: 0s travel -> immediate ambush check (no post-battle modal!) & siege launch!
 if(r.sec===0&&!useSea){
  const wiped=checkMarchAmbush(marchObj,false)
  if(wiped){reminders();return tell(L('Ordu pusuda imha oldu!','Army was wiped out in an ambush!'))}
  battle(marchObj.id,marchObj.troops,undefined,marchObj)
  reminders()
  return
 }
 if(!s.march)s.march=marchObj
 else {marchObj.queue95=true;s.march2=marchObj}
 scheduleMarchInterstitial()
 reminders()
 if(useSea){
  playSfx('ship_depart')
  tell(L(district(id).name+' kıyısına '+(s.march2===marchObj?'2. Filo ':'')+'donanma seferi başladı!','Naval expedition launched toward '+district(id).name+(s.march2===marchObj?' (2nd Fleet)':'')+'!'))
 }else{
  playSfx('horn');window.setTimeout(()=>playSfx('march'),450)
  tell(L(district(id).name+' üzerine '+(s.march2===marchObj?'2. Ordu ':'')+'yürüyüş başladı!','March launched toward '+district(id).name+(s.march2===marchObj?' (2nd Army)':'')+'!'))
 }
}
function recall(second=false){
 const m=second?s.march2:s.march
 if(!m||m.end<=Date.now())return
 s.troops=s.troops.map((v,i)=>v+(m.troops[i]||0));s.boost ||= m.boost
 if(second)s.march2=null
 else s.march=null
 reminders()
}
function estimateDefenseEnemyWinPct(
 id:number,
 units:number[]|{type:number,hp:number,x:number}[],
 castleHp:number[],
 fenceHp:number,
 ownerPresent:boolean,
 roundsLeft=6,
 wall2Hp=0
):number{
 const f=fort(id,l.keep,s.owned.length)
 const list=Array.isArray(units)&&units.length&&typeof units[0]==='object'
  ? (units as {type:number,hp:number,x:number}[]).filter(u=>u.hp>0).map(u=>({...u}))
  : (units as number[]).flatMap((cnt,type)=>Array.from({length:cnt||0},()=>({type,hp:types[type]?.hp||100,x:0})))
 if(!list.length)return 2
 const hp=castleHp.slice()
 let fence=fenceHp
 let wall2=wall2Hp
 const totalWall=Math.max(1,hp.reduce((a,b)=>a+b,0)+fence+wall2)
 const might=Math.floor(Math.sqrt(s.owned.length)*7+l.keep*4+s.world.turn%12)
 const depth=list.length>24?Math.max(.25,Math.sqrt(24/list.length)):1
 const fireMult=ownerPresent?1.32:1
 const wallTakenMult=ownerPresent?0.74:1

 for(let r=1;r<=roundsLeft;r++){
  for(let j=0;j<5;j++){
   const extraT=(hp[3]||0)>0?3:(hp[4]||0)>0?4:0
   const mainT=hp[1]>0?1:hp[2]>0?2:0
   const tower=extraT||mainT
   const aim=fence>0?6:wall2>0?5:tower?tower:0
   for(let idx=0;idx<list.length;idx++){
    const u=list[idx]
    if(!u.hp)continue
    const spec=scaledTypes.value[u.type]||scaledTypes.value[0]
    u.x=Math.min(spec.stopX,u.x+spec.speed)
    if(u.x<spec.rangeX||(spec.slowFire&&(j+r-1)%2))continue
    const wallBonus=aim?spec.wallMult:1
    const dmg=Math.max(1,Math.round(depth*spec.damage*wallBonus*(1+might/100)*wallTakenMult*(edict.value===1?.75:1)*(s.allyShield>now.value?.75:1)))
    if(aim===6)fence=Math.max(0,fence-dmg)
    else if(aim===5)wall2=Math.max(0,wall2-dmg)
    else hp[aim]=Math.max(0,hp[aim]-dmg)
   }
   if(!hp[0])break
   const extraPorts=[...((hp[3]||0)>0&&j%2===0?[6]:[]),...((hp[4]||0)>0&&j%2===1?[7]:[])]
   const ports=[0,1,2,...extraPorts,...(playerHasMusket.value?[3+j%2]:[]),...(playerHasCannon.value&&(j===2||(j===4&&!hp.slice(1).some(h=>h>0)))?[5]:[])]
   for(const k of ports){
    if(k<3&&!hp[k])continue
    if(k===6&&!(hp[3]||0))continue
    if(k===7&&!(hp[4]||0))continue
    let best=-1
    for(let idx=0;idx<list.length;idx++){
     if(list[idx].hp&&(best<0||list[idx].x>list[best].x))best=idx
    }
    if(best<0)break
    const u=list[best]
    const strength=(1+boost43(4))*(12+Math.min(62,f.level*1.05)+army.value*.24+l.fence*.35)*fireMult
    const portScale=[.92,1,1,.74,.74,1.4,.62,.62][k]??.8
    const shot=strength*portScale
    u.hp=Math.max(0,u.hp-Math.max(1,Math.round(shot)))
   }
   if(!list.some(u=>u.hp))break
  }
  if(!hp[0]||!list.some(u=>u.hp))break
 }
 if(hp[0]<=0){
  const aliveRatio=list.filter(u=>u.hp>0).length/Math.max(1,list.length)
  return Math.round(Math.min(96,60+aliveRatio*36))
 }
 const dealtRatio=(totalWall-(hp.reduce((a,b)=>a+b,0)+fence+wall2))/totalWall
 return Math.round(Math.max(4,Math.min(55,4+dealtRatio*51)))
}

function buildRaidUnits(strength:number):number[]{
 const size=Math.min(145,strength)
 const units=zeroTroops()
 const allowed=[0]
 if(unlockedUnits.value[1])allowed.push(1)
 if(playerHasMusket.value)allowed.push(2)
 if(unlockedUnits.value[3])allowed.push(3)
 if(playerHasCannon.value)allowed.push(4)
 for(let i=0;i<size;i++)units[allowed[i%allowed.length]]++
 return units
}

function buildPlayerDefenseLayers(id:number){
 const {level,keep,tower,fence}=fort(id,l.keep,s.owned.length)
 const bonus=Math.max(0,defense.value-structure('keep'))
 const extraFort=Math.max(0,keep-960-120*level)
 const baseKeep=Math.max(1200,Math.round((keepBaseDefenseHp(l.keep)+Math.floor(bonus*.58)+extraFort)*(1+boost43(1))))
 const baseTower=Math.max(0,tower+Math.floor(bonus*.12))
 const baseWall=Math.max(0,fence+Math.floor(.18*bonus)+135+l.fence*35)
 return {level,layers:buildCastleLayers(baseKeep,baseTower,baseWall,level,theater(id))}
}
const raidThreat=computed(()=>{
 const raid=s.world.raid
 if(!raid)return null
 const {layers}=buildPlayerDefenseLayers(raid.id)
 const units=buildRaidUnits(raid.strength)
 const enemyWinAuto=estimateDefenseEnemyWinPct(raid.id,units,layers.hp,layers.outerWall,false,6,layers.innerWall)
 const enemyWinActive=estimateDefenseEnemyWinPct(raid.id,units,layers.hp,layers.outerWall,true,6,layers.innerWall)
 return {
  squads:Math.min(145,raid.strength),
  enemyWinAuto,
  enemyWinActive,
 }
})

function battle(id:number,units:number[],bot?:number,march?:March){
 const defending=bot!==undefined
 const defBuild=defending?buildPlayerDefenseLayers(id):null
 const atkCastle=!defending?castle(id):null
 const level=defending?defBuild!.level:atkCastle!.level
 const sortie=defending?fort(id,l.keep,s.owned.length).sortie:atkCastle!.sortie
 const scen=theater(id)
 const layers=defending?defBuild!.layers:buildCastleLayers(atkCastle!.keep,atkCastle!.tower,atkCastle!.fence,level,scen,march?.istanbulStage)
 const max=layers.hp.slice()
 const wall=layers.outerWall
 const wall2=layers.innerWall
 // Logical tactical marching order: 0 Vanguard Azap -> 1 Sipahi Cavalry -> 2 Lağımcı/Humbaracı -> 3 Yeniçeri/Solak -> 4 Balyemez/Şahi Topu
 const orderedTypes=types.map((_,i)=>i).sort((a,b)=>types[a].marchOrder-types[b].marchOrder)
 const soldiers=orderedTypes.flatMap(type=>Array.from({length:units[type]||0},()=>({type,hp:scaledTypes.value[type].hp,x:0})))
 const might=defending?Math.floor(Math.sqrt(s.owned.length)*7+l.keep*4+s.world.turn%12):power.value+(march?.boost?15:0)+(s.prepared44.includes(district(id).province_id)?8:0)
 const hasStructs=wall>0||wall2>0||max.slice(1).some(h=>h>0)
 const firstPosture=defending?nextEnemyRaidIntent(1,id+s.world.turn):nextEnemyCastlePosture(1,id+s.owned.length,hasStructs)
 const initEnemyWinPct=defending?estimateDefenseEnemyWinPct(id,soldiers,max,wall,false,6,wall2):undefined
 const lowOddsPenalty=!defending&&id!==istanbulId&&typeof march?.estChance==='number'&&march.estChance<55
 const initMaxRounds=(!defending&&(id===istanbulId||(cities44.includes(district(id).province_id)&&provinceCenterSet.has(id))))?8:6
 s.war={id,bot,round:0,start:now.value,next:now.value+6500,status:'active',order:1,usedOrders:[],orderHistory:[],lastCombo:'',bounty:!!march?.bounty,ambushLoss:march?.ambushLoss,ambushed:!!march?.ambushed,istanbulStage:march?.istanbulStage,
 board:{tier:'akin20',max_rounds:initMaxRounds,low_odds_penalty:lowOddsPenalty,naval46:march?.seaDone45?{kind:march.ship46||0,charges:2,queued:false,hull:s.hull45}:undefined,flag43:s.flag43,scenario:scen,level,sortie,defending,max,hp:max.slice(),soldiers,fence:wall,fence_max:wall,wall2,wall2_max:wall2,fort_tier:layers.tier.id,istanbul_stage:march?.istanbulStage,wall_shock:false,power:might,sky:sky.value,march:true,hits:[],shots:[],enemy_posture:firstPosture,tactic_feedback:null,enemy_win_pct:initEnemyWinPct,owner_present:false}}
 battleAway46.value=false;modal.value='';ambushModal.value=null;turn.value=undefined;busy.value=false;intro.value=false;realm.value=false;playSfx('horn')
 if(defending)playVoice('koruyun',true)
 else playVoice((id+s.owned.length)%2===0?'allah':'hucum',true)
}
function repel(manualJoin=true){
 const raid=s.world.raid
 if(!raid||s.war)return
 if(!manualJoin){
  resolveExpiredRaid(raid)
  return
 }
 const units=buildRaidUnits(raid.strength)
 battle(raid.id,units,raid.bot)
 const activeWar=s.war as War|null
 if(activeWar)activeWar.defended46=true
 s.world.raid=null
 s.world.attackAt=nextHourMark(Math.max(now.value,raid.startedAt||now.value))
 reminders()
}
function downgradeTwoStructures(seedVal:number):string[]{
 // Include Inner Keep down to Lv.0; other buildings drop down to Lv.0 as well (earned permits & stored42 preserved!)
 const eligible=Object.keys(sites).filter(k=>k==='keep'?l.keep>=1:l[k]>=2)
 const dropped:string[]=[]
 const picks:string[]=[]
 const pool=eligible.slice()
 let seed=Math.abs(Math.trunc(seedVal))
 while(pool.length&&picks.length<2){
  const idx=seed%pool.length
  picks.push(pool.splice(idx,1)[0])
  seed=Math.abs(Math.imul(seed+17,2654435761))
 }
 let keepDropped=false
 for(const k of picks){
  l[k]=Math.max(0,l[k]-1)
  if(k==='keep'){
   s.permits++
   keepDropped=true
  }else{
   delete s.stored42[k]
  }
  dropped.push(`${sites[k][0]} Sv.${l[k]}`)
 }
 if(keepDropped)alignBuildings()
 return dropped
}
const BOT_BUYOUT_COOLDOWN_MS=24*3600*1000
const BOT_BUYOUT_MAX_CATCHUP=15
function tryBotGoldBribe(){
 // Stops permanently once İstanbul is conquered (game finished)!
 if(!s.founded||!s.firstCrowned.length||s.fatih.fatih_son||s.owned.includes(istanbulId))return
 if(s.war||inBattleScreen.value||startScreen.value||intro.value)return
 // Continues until only the very last castle remains (Keep can fall all the way down to Lv.0!)
 if(s.owned.length<=1)return
 if(!s.nextBotBribeAt){
  s.nextBotBribeAt=now.value+BOT_BUYOUT_COOLDOWN_MS
  return
 }
 if(now.value<s.nextBotBribeAt)return
 let processed=0
 let lastEvent:{id:number,castleName:string,provinceName:string,rivalName:string,lootSummary:string}|null=null
 while(now.value>=s.nextBotBribeAt&&s.owned.length>1&&processed<BOT_BUYOUT_MAX_CATCHUP){
  const cap=s.capital||s.owned[0]||home
  const busyIds=new Set([s.march?.id||0,s.march2?.id||0,s.world.raid?.id||0])
  // STRICT rule: only bots sharing a DIRECT border with a player castle can buy it with gold!
  const botPairs:{bot:number,targets:number[]}[]=[]
  for(let bi=0;bi<s.world.lands.length;bi++){
   const land=s.world.lands[bi]
   if(!land?.length)continue
   const adjIds=new Set<number>()
   for(const id of s.owned){
    if(isSeaOnly(id)||busyIds.has(id))continue
    const nbrs=around.get(id)||[]
    if(nbrs.some(n=>land.includes(n)))adjIds.add(id)
   }
   if(adjIds.size)botPairs.push({bot:bi,targets:[...adjIds]})
  }
  // No bordering bot -> NO castle can be taken! Check again in 1 hour.
  if(!botPairs.length){
   s.nextBotBribeAt=now.value+3600000
   break
  }
  // Pick a bordering bot randomly (all 4 rival bots eligible if bordering!)
  const chosenBot=botPairs[Math.floor(Math.random()*botPairs.length)]
  // Prefer non-capital first, then capital/province center if needed
  const nonCapCands=chosenBot.targets.filter(id=>id!==cap)
  const usePool=nonCapCands.length?nonCapCands:chosenBot.targets
  const pickId=usePool[Math.floor(Math.random()*usePool.length)]
  const pick={id:pickId,bot:chosenBot.bot}
  const isCap=pick.id===cap
  const castleName=district(pick.id)?.name||''
  const provId=district(pick.id)?.province_id||0
  const provName=province(provId)||''
  const rivalName=rivalDisplayName(pick.bot)
  const isProvCenter=provinceCenterSet.has(pick.id)
  // Transfer castle to rival bot without battle; earned rights (permits, firstCrowned, stored42) stay 100% intact!
  s.owned=s.owned.filter(t=>t!==pick.id)
  if(!s.world.lands[pick.bot].includes(pick.id))s.world.lands[pick.bot].push(pick.id)
  if(isCap&&s.owned.length){
   s.capital=s.owned.slice().sort((x,y)=>distance(pick.id,x)-distance(pick.id,y))[0]
  }
  s.crowned=s.crowned.filter(pid=>pid!==provId)
  s.botBuyoutsCount=(s.botBuyoutsCount||0)+1
  s.nextBotBribeAt+=BOT_BUYOUT_COOLDOWN_MS
  processed++
  // Pillage 30% of ALL stored resources (Gold, Wheat, Wood, Stone)
  const stolen=s.bag.map(v=>Math.floor(v*0.30))
  s.bag=s.bag.map((v,idx)=>Math.max(0,v-stolen[idx]))
  // Downgrade 2 structures (including Keep down to Lv.0; earned permits preserved!)
  const dropped=downgradeTwoStructures(now.value+pick.id+s.botBuyoutsCount+processed)
  syncPermits()
  syncScore()
  const dmgNote=dropped.length?` · ${dropped.join(', ')}`:''
  const kindTag=isProvCenter?L('il merkezi','province center'):L('sınır ilçesi','border district')
  const lootSummary=L(
   `−${stolen[0]}🪙 −${stolen[1]}🌾 −${stolen[2]}🪵 −${stolen[3]}🪨 yağmalandı${dmgNote} · Kazanılmış haklar korundu`,
   `−${stolen[0]}🪙 −${stolen[1]}🌾 −${stolen[2]}🪵 −${stolen[3]}🪨 looted${dmgNote} · Earned rights preserved`
  )
  eventLog(s.world,L(`🪙 ${rivalName}, ${castleName} (${kindTag}) kalesini savaşsız altınla aldı! ${lootSummary}`,`🪙 ${rivalName} bought ${castleName} (${kindTag}) via gold without battle! ${lootSummary}`))
  logWar({
   castle:castleName,
   province:provName,
   kind:'castle_lost',
   menSent:0,
   menLost:0,
   note:L(`${rivalName} altınla satın aldı (${kindTag}, savaşsız): ${lootSummary}`,`${rivalName} bought via gold bribe (${kindTag}, no battle): ${lootSummary}`),
  })
  lastEvent={id:pick.id,castleName,provinceName:provName,rivalName,lootSummary}
 }
 if(s.nextBotBribeAt<=now.value)s.nextBotBribeAt=now.value+BOT_BUYOUT_COOLDOWN_MS
 if(processed>0&&lastEvent){
  playSfx('alarm')
  const extraMsg=processed>1?` (+${processed-1} ${L('ek kale daha devroldu','more castles lost while away')})`:''
  botBribeModal.value={
   id:lastEvent.id,
   castleName:lastEvent.castleName,
   provinceName:lastEvent.provinceName,
   rivalName:lastEvent.rivalName,
   lootSummary:lastEvent.lootSummary+extraMsg,
   count:s.botBuyoutsCount||processed,
   lostCount:processed,
  }
  tell(L(`🪙 ${lastEvent.rivalName}, ${lastEvent.castleName} kalesini savaşsız altınla aldı!${extraMsg}`,`🪙 ${lastEvent.rivalName} bought ${lastEvent.castleName} via gold!${extraMsg}`))
  reminders()
 }
}
// Resolves a missed raid (5-minute join window expired while player was offline/busy)
// strictly according to actual castle defenses, outer/inner walls, and stationed garrison strength!
function resolveExpiredRaid(raid:{bot:number,id:number,end:number,strength:number,sourceName?:string,startedAt?:number}){
 const castleName=district(raid.id)?.name||''
 const provName=province(district(raid.id)?.province_id||0)||''
 const foeName=raid.bot>=0&&factions[raid.bot]?factions[raid.bot].name:L('Sınır Akıncıları','Frontier Raiders')
 const {layers}=buildPlayerDefenseLayers(raid.id)
 const units=buildRaidUnits(raid.strength)
 const enemyWinPct=estimateDefenseEnemyWinPct(raid.id,units,layers.hp,layers.outerWall,false,6,layers.innerWall)
 const stationed=total(s.troops)
 const shieldBonus=s.allyShield>now.value?18:0
 const edictBonus=edict.value===1?15:0
 const garrisonBonus=Math.min(28,stationed*2)
 // Real situational outcome: strong castle/garrison/shield/edict holds; weak undefended castle falls!
 const effectiveEnemyWin=Math.max(8,Math.min(95,enemyWinPct-shieldBonus-edictBonus-garrisonBonus))
 const seed=Math.abs(Math.floor((raid.startedAt||raid.end)/60000)+raid.id+s.world.turn)%100
 const lost=seed<effectiveEnemyWin

 // Realistic defending garrison casualties on missed raid
 let garrisonLost=0
 if(stationed>0){
  const lossFrac=lost?0.50:0.15
  let toLose=Math.min(stationed,Math.max(1,Math.ceil(stationed*lossFrac)))
  const orderDrop=types.map((_,i)=>i).sort((x,y)=>types[x].marchOrder-types[y].marchOrder)
  for(const ti of orderDrop){
   if(toLose<=0)break
   const take=Math.min(s.troops[ti],toLose)
   s.troops[ti]-=take;toLose-=take;garrisonLost+=take
  }
 }
 const whenStr=new Date(raid.startedAt||Math.max(0,raid.end-RAID_JOIN_WINDOW_MS)).toLocaleTimeString(L('tr-TR','en-US'),{hour:'2-digit',minute:'2-digit'})

 if(lost){
  const cap=s.capital||s.owned[0]||home
  const isCap=raid.id===cap
  if(isCap){
   if(s.neglect46.day!==s.day)s.neglect46={day:s.day,count:0,penalized:false}
   s.neglect46.count++
   if(s.neglect46.count>=6&&!s.neglect46.penalized){
    s.neglect46.penalized=true
    if(l.keep>0){l.keep--;s.permits++;alignBuildings();eventLog(s.world,L('Altı savunmasız baskın · İç Kale bir seviye düştü. Yeniden yükseltme hakkın korundu.','Six undefended raids · Inner Keep dropped 1 level. Your earned upgrade permit is preserved.'))}
   }
  }
  const stolen=s.bag.map(v=>Math.floor(v*0.30))
  s.bag=s.bag.map((v,idx)=>Math.max(0,v-stolen[idx]))
  const dropped=downgradeTwoStructures(s.owned.length+seed+raid.id)
  const damagedNote=dropped.length?' · '+L(dropped.join(', ')+'’e düştü!','dropped to '+dropped.join(', ')+'!'):''
  const canLoseCastle=s.owned.length>1
  if(canLoseCastle){
   s.owned=s.owned.filter(t=>t!==raid.id)
   if(raid.bot>=0&&s.world.lands[raid.bot])s.world.lands[raid.bot].push(raid.id)
   if(isCap&&s.owned.length){
    const nextCap=s.owned.slice().sort((x,y)=>distance(raid.id,x)-distance(raid.id,y))[0]
    s.capital=nextCap
   }
   const lostProv=district(raid.id).province_id
   s.crowned=s.crowned.filter(pid=>pid!==lostProv)
  }
  syncPermits()
  syncScore()
  const lootSummary=L(
   `−${stolen[0]}🪙 −${stolen[1]}🌾 −${stolen[2]}🪵 −${stolen[3]}🪨 yağmalandı${garrisonLost?` · −${formatMen(headcountOf(garrisonLost,l.keep))} nefer şehit`:''}${canLoseCastle?' · Kale rakibe geçti!':''}${damagedNote} · Kazanılmış haklar korundu`,
   `−${stolen[0]}🪙 −${stolen[1]}🌾 −${stolen[2]}🪵 −${stolen[3]}🪨 looted${garrisonLost?` · −${formatMen(headcountOf(garrisonLost,l.keep))} troops lost`:''}${canLoseCastle?' · Castle lost!':''}${damagedNote} · Earned rights kept`
  )
  eventLog(s.world,`${whenStr} ${castleName} (5 dk doldu): ${foeName} savunmayı aştı! ${lootSummary}`)
  logWar({castle:castleName,province:provName,kind:'castle_lost',menSent:headcountOf(stationed,l.keep),menLost:headcountOf(garrisonLost,l.keep),note:`${whenStr} ${foeName} (${L('katılımsız baskın','missed raid')}): ${lootSummary}`})
  playSfx('defeat')
  tell(L(`${whenStr} ${castleName} baskınına 5 dk içinde katılınmadı — savunma aşıldı! ${lootSummary}`,`${whenStr} ${castleName} raid missed (5m window expired) — defenses breached! ${lootSummary}`))
 }else{
  s.neglect46={day:s.day,count:0,penalized:s.neglect46.day===s.day&&s.neglect46.penalized}
  s.record44.defended++
  const got=grantChests(1)
  if(!got)gain([40,32,28,24])
  s.xp+=25
  syncScore()
  const lossNote=garrisonLost?` · −${formatMen(headcountOf(garrisonLost,l.keep))} nefer şehit`:''
  eventLog(s.world,`${whenStr} ${castleName} (5 dk doldu): Garnizon ${foeName} saldırısını püskürttü!${lossNote}`)
  logWar({castle:castleName,province:provName,kind:'defense_win',menSent:headcountOf(stationed,l.keep),menLost:headcountOf(garrisonLost,l.keep),note:`${whenStr} ${foeName} (${L('otomatik savunma','auto-defense')})${lossNote}`})
  playSfx('victory')
  tell(L(`${whenStr} ${castleName} baskınına 5 dk içinde katılınmadı ama garnizonun saldırıyı püskürttü!${lossNote}`,`${whenStr} ${castleName} raid missed (5m window expired), but your garrison held the walls!${lossNote}`))
 }
 s.world.raid=null
 s.world.attackAt=nextHourMark(Math.max(now.value,raid.startedAt||now.value))
 reminders()
}
function flag(name:'spring'|'dawn'){const a=s.war;if(a&&!a.board.standard&&!a.board.defending&&a.round>=1)a.board.standard={name,wave:a.round+1}}
const copy=<T,>(v:T):T=>JSON.parse(JSON.stringify(v))
function order(i:number){
 const a=s.war
 if(!a||a.status!=='active'||busy.value)return
 if(!a.board.defending&&(i<0||i>5||a.usedOrders.includes(i)))return tell(L('Emir zaten kullanıldı.','Order already used.'))
 now.value=Date.now()
 if(a.board.defending)a.defended46=true
 const prev=a.orderHistory[a.orderHistory.length-1]
 if(!a.board.defending){
  a.usedOrders.push(i)
  a.orderHistory.push(i)
 }
 a.order=i
 // Trigger authentic studio-mastered Turkish battle & defense commander war cries!
 if(a.board.defending){
  if(i===0){playSfx('oil');playVoice('gecmesin',true)}
  else if(i===1)playVoice('gecmesin',true)
  else if(i===3){playSfx('cavalry');playVoice('saldirin',true)}
  else if(i===4){playSfx('cannon');playVoice('ates',true)}
  else if(i===5){playSfx('shield');playVoice('kalkan',true)}
  else if(a.board.hp[0]<a.board.max[0]*0.5){playSfx('heartbeat');playVoice('koruyun',true)}
  else playVoice('kalkan',true)
 }else if(a.volley!==a.round+1){
  if(i===0)playVoice(a.round%3===0?'allah':a.round%3===1?'saldirin':'hucum',true)
  else if(i===1){
   const hasCannon=a.board.soldiers.some(u=>u.hp>0&&types[u.type]?.archetype==='cannon')
   playVoice(hasCannon?'sahi':'vurun',true)
  }else if(i===2)playVoice('kalkan',true)
  else if(i===3){
   const hasGun=a.board.soldiers.some(u=>u.hp>0&&(types[u.type]?.archetype==='cannon'||types[u.type]?.archetype==='musket'))
   playVoice(hasGun?'ates':'allah',true)
  }else playVoice(a.round%2===0?'vurun':'hucum',true)
 }
 const combo=!a.board.defending?evaluateOrderCombo(prev,i):null
 a.lastCombo=combo?combo.name:''
 if(combo){playSfx('combo');tell('⚡ KOMBİNASYON: '+combo.name+' · '+combo.desc)}
 stage(a,true,combo,true)
}
function endAnimation(){
 busy.value=false
 if(pendingOutcome.value){
  const out=pendingOutcome.value
  pendingOutcome.value=null
  if(out.sfx)playSfx(out.sfx)
  if(out.toast)tell(out.toast)
  if(out.finale){
   s.war=null
   fatihFinaleOpen.value=true
   return
  }
  if(out.disc)discovery.value=out.disc
  if(out.cap)capitalPrompt.value=out.cap
 }
 if(s.war?.status==='active')s.war.next=Date.now()+6000
}
function stage(a:War,show=true,combo:ReturnType<typeof evaluateOrderCombo>=null,manual=false){
 if(!manual&&!a.board.defending){
  const next=[1,0,2,3,4,5].find(i=>!a.usedOrders.includes(i))
  a.order=next??6 // Metropolitan overtime uses ordinary attacks with no tactical bonus.
  if(next!==undefined)a.usedOrders.push(next)
 }
 const b=a.board,before=copy(b),frames:Board[]=[],def=b.defending,o=def?1:a.order
 b.wall_shock=false
 if(a.round===0)b.open43=a.order
 const buff=b.standard?.wave===++a.round?b.standard.name:''
 const hasStructsStart=(b.fence||0)>0||(b.wall2||0)>0||b.hp.slice(1).some(h=>h>0)
 const activePosture=b.enemy_posture||(def?nextEnemyRaidIntent(a.round,a.id):nextEnemyCastlePosture(a.round,a.id,hasStructsStart))
 const atkEval=!def?evaluateAttackTactic(activePosture.id,o,manual):null
 const defEval=def?evaluateDefenseTactic(activePosture.id,a.order,manual):null
 b.owner_present=manual
 b.tactic_feedback=atkEval
  ? {verdict:atkEval.verdict,label:atkEval.label||(manual?'👑 Komutan Meydanda':''),ownerBonus:manual}
  : defEval
   ? {verdict:defEval.verdict,label:defEval.label||(manual?'👑 Kale Sahibi Surlarda':''),ownerBonus:manual}
   : null
 if(!def&&atkEval&&atkEval.castleRepair>0){
  const firstT=b.hp.findIndex((h,idx)=>idx>0&&h>0)
  const targetPart=firstT>0?firstT:0
  b.hp[targetPart]=Math.min(b.max[targetPart],b.hp[targetPart]+Math.ceil(b.max[targetPart]*atkEval.castleRepair))
 }
 if(!def&&b.naval46?.queued&&b.naval46.charges){
  const firstT=(b.hp[3]||0)>0?3:(b.hp[4]||0)>0?4:b.hp[1]>0?1:b.hp[2]>0?2:0
  const aim=(b.fence||0)>0?6:(b.wall2||0)>0?5:firstT
  const maxVal=aim===6?(b.fence_max||1):aim===5?(b.wall2_max||1):b.max[aim]
  const damage=Math.ceil(maxVal*[.10,.15,.22][b.naval46.kind]*(.7+b.naval46.hull*.003))
  b.navalAim46=aim;b.navalDamage46=damage;b.navalWave46=a.round
  if(aim===6)b.fence=Math.max(0,(b.fence||0)-damage)
  else if(aim===5)b.wall2=Math.max(0,(b.wall2||0)-damage)
  else b.hp[aim]=Math.max(0,b.hp[aim]-damage)
  b.naval46.charges--;b.naval46.queued=false
 }
 if(def&&a.order===2){
  const repScale=defEval?defEval.repairMult:1
  if(b.fence&&b.fence_max)b.fence=Math.min(b.fence_max,b.fence+Math.ceil(b.fence_max*.16*repScale))
  else if(b.wall2&&b.wall2_max)b.wall2=Math.min(b.wall2_max,b.wall2+Math.ceil(b.wall2_max*.16*repScale))
  else{
   const firstT=b.hp.findIndex((h,idx)=>idx>0&&h>0)
   const part=firstT>0?firstT:0
   b.hp[part]=Math.min(b.max[part],b.hp[part]+Math.ceil(b.max[part]*(part?.14:.07)*repScale))
  }
 }
 if(def&&a.order===5){
  // Nöbet & Tahkimat: reinforces outer fence / 2nd wall / keep by +5%
  const fortScale=defEval?Math.max(1,defEval.repairMult*0.95):1
  if(b.fence&&b.fence_max)b.fence=Math.min(b.fence_max,b.fence+Math.ceil(b.fence_max*.05*fortScale))
  else if(b.wall2&&b.wall2_max)b.wall2=Math.min(b.wall2_max,b.wall2+Math.ceil(b.wall2_max*.05*fortScale))
  else{
   const firstT=b.hp.findIndex((h,idx)=>idx>0&&h>0)
   const part=firstT>0?firstT:0
   b.hp[part]=Math.min(b.max[part],b.hp[part]+Math.ceil(b.max[part]*.05*fortScale))
  }
 }
 const scene=b.scenario||'field'
 if(!def&&scene==='port'&&a.round===2&&o!==1){
  for(let k=1;k<b.hp.length;k++)if(b.hp[k])b.hp[k]=Math.min(b.max[k],b.hp[k]+Math.ceil(b.max[k]*.2))
 }
 const cmd=activeCommander.value
 const critChance=def?0:(rank.value.current.critBonus+cmd.critBonus)/100
 const comboDmg=combo?combo.dmgMult:1
 const comboTaken=combo?combo.takenMult:1
 const tacDmgMult=def?(defEval?.wallTakenMult??1):(atkEval?.dmgMult??1)
 const tacTakenMult=def?(defEval?.fireMult??1):(atkEval?.takenMult??1)
 const oilScale=def?(defEval?.oilMult??1):1
 const hasRangedAlive=b.soldiers.some(u=>u.hp>0&&(types[u.type]?.archetype==='cannon'||types[u.type]?.archetype==='musket'))
 const hasSapperAlive=b.soldiers.some(u=>u.hp>0&&types[u.type]?.archetype==='sapper')
 const isIstBattle=!def&&a.id===istanbulId
 const istStratMult=isIstBattle?(manual?(atkEval?.verdict==='counter'?1.25:1.05):0.78)*(new Set(a.orderHistory).size>=3?1.15:1):1
 let wallShock=false
 for(let j=0;j<5;j++){
  // Dynamically recalculate troop diversity & Istanbul balance using ONLY surviving (hp > 0) soldiers!
  const attDivMult=!def?troopDiversityFromSoldiers(b.soldiers,unlockedClassCount.value).mult:1
  const istFitMult=isIstBattle?evaluateIstanbulArmyFit(b.soldiers,types,myFleet.value.count,myFleet.value.ready,5).mult:1
  b.hits=[];b.shots=[]
  const extraTower=(b.hp[3]||0)>0?3:(b.hp[4]||0)>0?4:0
  const mainTower=b.hp[1]>0?1:b.hp[2]>0?2:0
  const tower=extraTower||mainTower
  // STRICT MULTI-LAYER ORDER: 1. Outer Fence/1st Wall (6) -> 2. 2nd Inner Wall (5) -> 3. Extra & Main Towers (3,4,1,2) -> 4. Keep (0)!
  const aim=(b.fence||0)>0?6:(b.wall2||0)>0?5:tower?tower:0
  b.soldiers.forEach((u,i)=>{
   if(!u.hp)return
   const spec=scaledTypes.value[u.type]||scaledTypes.value[0]
   if(!j&&buff==='spring')u.hp=Math.min(spec.hp,u.hp+35)
   const close=spec.archetype==='infantry'||spec.archetype==='cavalry'||spec.archetype==='sapper'
   u.x=Math.min(spec.stopX,u.x+spec.speed)
   if(u.x<spec.rangeX||(spec.slowFire&&(j+a.round-1)%2))return

   const order3Mult=hasRangedAlive?(close?1:1.35):hasSapperAlive?(spec.archetype==='sapper'&&aim>0?1.35:1.1):1.25
   const mult=[1.2,aim?1.28:1,.85,order3Mult,close?1.3:1,1.1,1][o]
   const wallBonus=aim?spec.wallMult:([1.06,.92,1.12,.82,1.23,.96,.94,1.18,1.08,1.32][u.type]||1)
   const cmdBonus=!def&&cmd.archetypeBonus?.includes(spec.archetype)&&(cmd.id!==2||aim)?cmd.dmgMult:1
   const lagimBonus=!def&&s.fatih.lagimci&&aim>0?1.2:1
   const sahiBonus=!def&&s.fatih.sahi&&spec.archetype==='cannon'?1.4:1
   const mancinikBonus=!def&&s.fatih.mancinik&&aim>0?1.15:1
   const crit=(!def&&((a.round*17+j*13+i*7)%100)/100<critChance)?1.45:1
   const tactical=def?1:scene==='citadel'&&a.round<=2&&aim>=1&&aim<=4&&o!==1?.7:
    scene==='fatih'&&o===3&&aim?1.55:scene==='gate'&&!aim?1.12:1
   const depth=b.soldiers.length>24?Math.max(.25,Math.sqrt(24/b.soldiers.length)):1
   const bannerHit=def?1:(aim?1+boost43(3):1)*(insignia.value&&classes[insignia.value.side-4]===spec.archetype?1.12:1)
   const lowOddsAtkMult=!def&&b.low_odds_penalty?0.88:1
   const dmg=Math.max(1,Math.round((.86+((i*13+a.round*11+j*7+a.id)%29)/100)*bannerHit*depth*tactical*spec.damage*(spec.archetype==='cannon'&&a.volley===a.round?2:1)*mult*wallBonus*cmdBonus*comboDmg*tacDmgMult*lagimBonus*sahiBonus*mancinikBonus*crit*attDivMult*istFitMult*istStratMult*lowOddsAtkMult*(1+(b.power||0)/100+(buff==='dawn'?.25:0))*(!aim&&!tower?1.12:1)*(def&&edict.value===1?.75:1)*(def&&s.allyShield>now.value?.75:1)))
   if(aim===6){const prevV=b.fence||0;b.fence=Math.max(0,prevV-dmg);if(prevV>0&&b.fence===0){wallShock=true;b.wall_shock=true}}
   else if(aim===5){const prevV=b.wall2||0;b.wall2=Math.max(0,prevV-dmg);if(prevV>0&&b.wall2===0){wallShock=true;b.wall_shock=true}}
   else{const prevV=b.hp[aim];b.hp[aim]=Math.max(0,prevV-dmg);if(aim>0&&prevV>0&&b.hp[aim]===0){wallShock=true;b.wall_shock=true}}
   b.hits.push([i,aim])
  })
  const counter=b.sortie&&!b.fence&&!b.wall2&&j%2===0
  const rifles=def?playerHasMusket.value:(b.level||1)>=4
  const artillery=def?playerHasCannon.value:(b.level||1)>=7
  const extraPorts=[...((b.hp[3]||0)>0&&j%2===0?[6]:[]),...((b.hp[4]||0)>0&&j%2===1?[7]:[])]
  const ports=[0,1,2,...extraPorts,...(rifles?[3+j%2]:[]),...(artillery&&(j===2||j===4&&!b.hp.slice(1).some(h=>h>0))?[5]:[])]
  for(const k of ports){
   if(!b.hp[0])break
   if(k<3&&!b.hp[k])continue
   if(k===6&&!(b.hp[3]||0))continue
   if(k===7&&!(b.hp[4]||0))continue
   // Frontline-first defense priority: distant cannons stay shielded while vanguard infantry/cavalry stand!
   const priority=(u:typeof b.soldiers[number])=>u.x+(types[u.type]?.archetype==='infantry'?8:types[u.type]?.archetype==='cavalry'?5:0)
   const i=b.soldiers.reduce((best,u,i)=>u.hp&&(best<0||priority(u)>priority(b.soldiers[best]))?i:best,-1)
   if(i<0)break
   const u=b.soldiers[i]
   const subLeft=!def?unconqueredSubs(a.id):0
   const earlyDef=1
   const ringFire=!def?(subLeft>0?(1+subLeft/Math.max(1,provinceSubTotal(a.id)))*Math.min(2.6,ringResistance(district(a.id).province_id)):Math.min(2.6,ringResistance(district(a.id).province_id)*Math.min(2.4,provinceSupport(a.id)))):(1+regionDefPct.value/100)
   const flanking=!def&&(scene==='strait'||scene==='fatih')&&o===4?.5:1
   const shockMult=!def&&wallShock?0.85:1
   const lowOddsDefMult=!def&&b.low_odds_penalty?1.22:1
   const strength=(def?1+boost43(4):1-boost43(8))*flanking*shockMult*lowOddsDefMult*(12+Math.min(62,(b.level||1)*1.05)+(def?army.value*.24+l.fence*.35:0))*earlyDef*ringFire
   const factor=def?(a.order===0&&u.x>=70?1.9:a.order===1&&k!==0?1.5:1)*tacTakenMult:(o===2?.55:o===0?1.2:1)*comboTaken*tacTakenMult*(1-armor.value/100)
   const style=types[u.type].archetype
   const index=['infantry','cavalry','musket','sapper','cannon'].indexOf(style)
   const impact=(k===5?[1.05,.84,1.18,1.21,1.55]:k>=3&&k<=4?[1.02,1.45,1.08,1.25,.72]:[1.16,.97,1.2,1.08,.7])[index]||1
   const volley=a.round===1&&j===0&&k===0?Math.ceil(scaledTypes.value[u.type].hp*.42):0
   const portScale=[.92,1,1,.74,.74,1.4,.62,.62][k]??.8
   const shot=volley+strength*factor*impact*portScale*(counter&&k>=3&&k<=4?1.5:1)
   u.hp=Math.max(0,u.hp-Math.max(1,Math.round(shot)))
   b.shots.push([k,i])
  }
  if(def&&a.order===0){
   const targets=b.soldiers.map((u,i)=>({u,i})).filter(x=>x.u.hp>0).sort((a,b)=>b.u.x-a.u.x).slice(0,3)
   for(const {u,i} of targets){
    const burn=(u.x>=65?.115:.04)*(types[u.type].archetype==='cannon'?.65:1)*oilScale
    u.hp=Math.max(0,u.hp-Math.ceil(scaledTypes.value[u.type].hp*burn+l.fence*.45*oilScale))
    b.shots.push([0,i])
   }
  }
  if(def&&a.order===3){
   // Hurûç Baskını: hits up to 4 frontline attackers and pushes them back
   const alive=b.soldiers.map((u,i)=>({u,i})).filter(x=>x.u.hp>0)
   const front=alive.filter(x=>x.u.x>=35).sort((x,y)=>y.u.x-x.u.x)
   const targets=(front.length?front:alive.sort((x,y)=>y.u.x-x.u.x)).slice(0,4)
   const sortieScale=defEval?Math.max(0.85,defEval.fireMult):1
   for(const {u,i} of targets){
    const hit=Math.ceil(scaledTypes.value[u.type].hp*(u.x>=55?.095:.065)*sortieScale+l.fence*.35*sortieScale)
    u.hp=Math.max(0,u.hp-hit)
    if(j===0)u.x=Math.max(0,u.x-14)
    b.shots.push([1,i])
   }
  }
  if(def&&a.order===4){
   // Karşı Topçu: precision barrage targeting up to 3 rear cannon/musket units
   const alive=b.soldiers.map((u,i)=>({u,i})).filter(x=>x.u.hp>0)
   const ranged=alive.filter(x=>types[x.u.type]?.archetype==='cannon'||types[x.u.type]?.archetype==='musket').sort((x,y)=>y.u.x-x.u.x)
   const targets=(ranged.length?ranged:alive.sort((x,y)=>y.u.x-x.u.x)).slice(0,3)
   const counterScale=defEval?Math.max(0.9,defEval.fireMult):1
   for(const {u,i} of targets){
    const isGun=types[u.type]?.archetype==='cannon'||types[u.type]?.archetype==='musket'
    const dmg=Math.ceil(scaledTypes.value[u.type].hp*(isGun?.12:.06)*counterScale+l.keep*.45*counterScale)
    u.hp=Math.max(0,u.hp-dmg)
    b.shots.push([5,i])
   }
  }
  frames.push(copy(b))
  if(!b.hp[0]||!b.soldiers.some(u=>u.hp))break
 }
 // Metropolitan cities & İstanbul get longer 8-wave battles for richer tactical depth
 const maxRounds=(!def&&(a.id===istanbulId||(cities44.includes(district(a.id).province_id)&&provinceCenterSet.has(a.id))))?8:6
 // Prepare next wave's enemy tactical posture & live defense threat %
 if(b.hp[0]&&a.round<maxRounds&&b.soldiers.some(u=>u.hp)){
  const hasStructsEnd=(b.fence||0)>0||(b.wall2||0)>0||b.hp.slice(1).some(h=>h>0)
  b.enemy_posture=def
   ? nextEnemyRaidIntent(a.round+1,a.id+s.world.turn)
   : nextEnemyCastlePosture(a.round+1,a.id+s.owned.length,hasStructsEnd)
  if(def){
   b.enemy_win_pct=estimateDefenseEnemyWinPct(a.id,b.soldiers,b.hp,b.fence||0,manual,Math.max(1,maxRounds-a.round),b.wall2||0)
  }
 }
 if(show){turn.value={before,frames};busy.value=true;busyAt46=Date.now();play.value++}
 a.next=now.value+10500
  if(!b.hp[0]||a.round>=maxRounds||!b.soldiers.some(u=>u.hp)){
   // If player joined defense battle and stopped giving orders, resolve honestly based on remaining HP
   if(def&&!a.defended46&&a.unattended&&s.owned.length>1&&b.hp[0]>0){
    const pctLeft=b.hp[0]/Math.max(1,b.max[0])
    if(pctLeft<0.35){
     b.hp[0]=0
     if(frames.length)frames[frames.length-1]=copy(b)
    }
   }
   a.status=(def?!!b.hp[0]:!b.hp[0])?'won':'lost'
   // Apply the same casualty floor as the briefing.
   const startSquads=b.soldiers.length
   if(startSquads>1){
    const minFallen=minimumLoss(startSquads)
    let fallen=b.soldiers.filter(u=>!u.hp).length
    if(fallen<minFallen){
     for(let idx=0;idx<b.soldiers.length&&fallen<minFallen;idx++){
      if(b.soldiers[idx].hp>0){b.soldiers[idx].hp=0;fallen++}
     }
     if(frames.length)frames[frames.length-1]=copy(b)
    }
   }
   const earned43=a.status==='won'?win43(a):0
   const deferred:{sfx?:'victory'|'defeat',toast?:string,disc?:CastleDiscovery|null,cap?:{id:number,name:string,province:string}|null,finale?:boolean}={sfx:a.status==='won'?'victory':'defeat'}
   if(def){
    // Stationed defending garrison also suffers realistic casualties (>=15% on victory, 45-70% on breach)
    const wallMax=b.max.reduce((x,y)=>x+y,0)+(b.fence_max||0)+(b.wall2_max||0)
    const wallRem=b.hp.reduce((x,y)=>x+y,0)+(b.fence||0)+(b.wall2||0)
    const wallDmgRatio=Math.max(0,Math.min(1,(wallMax-wallRem)/Math.max(1,wallMax)))
    const stationed=total(s.troops)
    let garrisonLost=0
    if(stationed>0){
     const lost=a.status==='lost'
     const lossFrac=lost?Math.min(0.70,0.45+wallDmgRatio*0.25):Math.min(0.55,0.15+wallDmgRatio*0.25)
     let toLose=Math.min(stationed,Math.max(1,Math.ceil(stationed*lossFrac)))
     const orderDrop=types.map((_,i)=>i).sort((x,y)=>types[x].marchOrder-types[y].marchOrder)
     for(const ti of orderDrop){
      if(toLose<=0)break
      const take=Math.min(s.troops[ti],toLose)
      s.troops[ti]-=take;toLose-=take;garrisonLost+=take
     }
    }
    const lost=a.status==='lost'
    if(lost){
     const cap=s.capital||s.owned[0]||home
     const isCap=a.id===cap
     if(isCap){
      if(s.neglect46.day!==s.day)s.neglect46={day:s.day,count:0,penalized:false}
      if(a.defended46)s.neglect46.count=0
      else s.neglect46.count++
      if(s.neglect46.count>=6&&!s.neglect46.penalized){
       s.neglect46.penalized=true
       if(l.keep>0){l.keep--;s.permits++;alignBuildings();eventLog(s.world,L('Altı savunmasız baskın · İç Kale bir seviye düştü. Yeniden yükseltme hakkın korundu.','Six undefended raids · Inner Keep dropped 1 level. Your earned upgrade permit is preserved.'))}
      }
     }
     const stolen=s.bag.map(v=>Math.floor(v*0.30))
     s.bag=s.bag.map((v,idx)=>Math.max(0,v-stolen[idx]))
     const dropped=downgradeTwoStructures(a.round+s.owned.length+now.value)
     const damagedNote=dropped.length?' · '+L(dropped.join(', ')+'’e düştü!','dropped to '+dropped.join(', ')+'!'):''
     const canLoseCastle=s.owned.length>1
     if(canLoseCastle){
      s.owned=s.owned.filter(t=>t!==a.id)
      if(a.bot!==undefined&&s.world.lands[a.bot])s.world.lands[a.bot].push(a.id)
      if(isCap&&s.owned.length){
       const nextCap=s.owned.slice().sort((x,y)=>distance(a.id,x)-distance(a.id,y))[0]
       s.capital=nextCap
      }
      const lostProv=district(a.id).province_id
      s.crowned=s.crowned.filter(pid=>pid!==lostProv)
     }
     syncPermits()
     syncScore()
     const lootSummary=L(
   `−${stolen[0]}🪙 −${stolen[1]}🌾 −${stolen[2]}🪵 −${stolen[3]}🪨 yağmalandı${garrisonLost?` · −${formatMen(headcountOf(garrisonLost,l.keep))} nefer şehit`:''}${canLoseCastle?' · Kale rakibe geçti!':''}${damagedNote} · Kazanılmış haklar korundu`,
   `−${stolen[0]}🪙 −${stolen[1]}🌾 −${stolen[2]}🪵 −${stolen[3]}🪨 looted${garrisonLost?` · −${formatMen(headcountOf(garrisonLost,l.keep))} troops lost`:''}${canLoseCastle?' · Castle lost!':''}${damagedNote} · Earned rights kept`
  )
     ;(b as any).raidDamage=lootSummary
     eventLog(s.world,district(a.id).name+(canLoseCastle?' rakibe geçti: ':' yağmalandı: ')+lootSummary)
     logWar({castle:district(a.id).name,province:province(district(a.id).province_id)||'',kind:'castle_lost',menSent:headcountOf(stationed,l.keep),menLost:headcountOf(garrisonLost,l.keep),note:(a.bot!==undefined&&a.bot>=0&&factions[a.bot]?factions[a.bot].name:L('Sınır Akıncıları','Frontier Raiders'))+' '+L('saldırısı: ','raid: ')+lootSummary})
     deferred.toast='Savunma aşıldı! '+lootSummary
    }else{
     s.neglect46={day:s.day,count:0,penalized:s.neglect46.day===s.day&&s.neglect46.penalized}
     s.record44.defended++
     const got=grantChests(1+earned43)
     b.spoils={gold:0,food:0,wood:0,stone:0,league:25,chests:got}
     if(!got)gain([50,40,35,30])
     s.xp+=35;syncScore()
     const lossNote=garrisonLost?` · −${formatMen(headcountOf(garrisonLost,l.keep))} nefer şehit`:''
     if(garrisonLost)(b as any).raidDamage=`Garnizon kaybı: −${formatMen(headcountOf(garrisonLost,l.keep))} nefer`
     eventLog(s.world,district(a.id).name+(got?' korundu · +'+got+' sandık · +35 XP':' korundu · +50🪙 · +35 XP')+lossNote)
     logWar({castle:district(a.id).name,province:province(district(a.id).province_id)||'',kind:'defense_win',menSent:headcountOf(stationed,l.keep),menLost:headcountOf(garrisonLost,l.keep),note:L('Savunma zaferi! Baskıncılar püskürtüldü','Defense victory! Raiders repelled')+lossNote})
     deferred.toast=L('Savunma zaferi! '+district(a.id).name+' korundu','Defense victory! '+district(a.id).name+' held')+lossNote
    }
   }else{
    const sentTotal=b.soldiers.length
    const survivedTotal=b.soldiers.filter(u=>u.hp>0).length
    const lostTotal=Math.max(0,sentTotal-survivedTotal)
    s.troops=types.map((_,i)=>s.troops[i]+b.soldiers.filter(u=>u.type===i&&u.hp).length)
    if(a.status==='lost'){
     s.wins=0;s.victory47.series=0;s.xp+=15
     const pid=district(a.id).province_id
     const subLeft=unconqueredSubs(a.id)
     if(subLeft>0)b.overwhelmed=true
     const isRing=pid===34||MARMARA_RING.has(pid)
     logWar({castle:district(a.id).name,province:province(pid)||'',kind:'siege_loss',menSent:headcountOf(sentTotal,l.keep),menLost:headcountOf(lostTotal,l.keep),note:L('Kuşatma püskürtüldü · '+formatMen(headcountOf(lostTotal,l.keep))+' nefer şehit','Siege repelled · '+formatMen(headcountOf(lostTotal,l.keep))+' troops lost')})
     deferred.toast=L(`Kuşatma püskürtüldü: ${district(a.id).name} alınamadı · ${formatMen(headcountOf(lostTotal,l.keep))} nefer şehit`,`Siege repelled: ${district(a.id).name} held · ${formatMen(headcountOf(lostTotal,l.keep))} fallen`)
     ;(b as any).lossAdvice=subLeft>0
      ? `${province(pid)} il merkezine bağlı ${subLeft} ilçe hâlâ düşman elinde! Önce o ilçeleri fethederek il merkezinin savunmasını zayıflat.`
      : isRing
       ? `İstanbul / Marmara kuşağı çok güçlü (Harita %${Math.round(conquestPct.value*100)})! Anadolu’daki diğer ilçeleri fethederek gücünü artırıp tekrar dene.`
       : 'Diğer komşu ilçeleri fethederek birliklerini ve kaleni güçlendirip tekrar saldır!'
    }
    if(a.status==='won'){
     s.spoilsDoubled=false
     s.wins++;s.weekly++;if(s.wins%3===0)s.victory47.bank++
     s.record44.bestStreak=Math.max(s.record44.bestStreak||0,s.wins)
     if(b.naval46)s.record44.navalWins=(s.record44.navalWins||0)+1
     if(isSeaOnly(a.id))s.record44.islandsWon=(s.record44.islandsWon||0)+1
     if(a.ambushed)s.record44.ambushSurvived=(s.record44.ambushSurvived||0)+1
     if(new Set(a.orderHistory).size>=3)s.record44.tactics++
     // Handle multi-stage Istanbul siege milestones (stages 4, 5, 6 don't finish Istanbul until stage 7!)
     if(a.istanbulStage&&a.istanbulStage!=='fatih_son'){
      s.fatih[a.istanbulStage]=true
      s.xp+=150;s.points+=80
      const stTitle=ISTANBUL_STAGES.find(x=>x.id===a.istanbulStage)?.title||'İstanbul Aşaması'
      logWar({castle:stTitle,province:'İstanbul',kind:'conquest',menSent:headcountOf(sentTotal,l.keep),menLost:headcountOf(lostTotal,l.keep),note:stTitle+' zaferle tamamlandı!'})
      deferred.toast='ZAFER! '+stTitle+' tamamlandı! Sıradaki İstanbul kuşatma aşaması açıldı!'
      deferred.disc={title:stTitle+' Tamamlandı!',detail:'Surlarda dev gedikler açıldı! İstanbul’un fethine bir adım daha yaklaştın (+150 XP).',badge:'İSTANBUL AŞAMASI'}
     }else{
      const isFatihFinal=a.istanbulStage==='fatih_son'||(a.id===istanbulId&&istanbulReady(s.fatih)&&(s.uprising.finished||s.uprising.defeated>=UPRISING_REQUIRED_COUNT))
      if(isFatihFinal){
       s.fatih.fatih_son=true
       if(!s.istanbulConqueredAt)s.istanbulConqueredAt=Date.now()
       s.fatihFinaleSeen=true
       deferred.finale=true
      }
      const prevRankTitle=getRank(s.owned.length).current.title
      settle();if(!s.owned.includes(a.id))s.owned.push(a.id);clearEnvoy(a.id);s.daily[2]++
      const upRes=onDistrictReconquered(s.uprising,a.id,now.value)
      const newRankObj=getRank(s.owned.length).current
      if(newRankObj.title!==prevRankTitle){
       eventLog(s.world,'Yeni Hanlık Rütbesi: '+newRankObj.title+'! (+1 Kalıcı İşçi · +%'+newRankObj.powerBonus+' Güç)')
      }
      const xpGain=35+Math.min(45,(b.level||1)*3)
      s.xp+=xpGain
      removeFromBotLands(a.id)
      const equipped=insignia.value
      const goldBefore=s.bag[0]
      const previous=s.crowned.length;crowns()
      const curCap=s.capital||s.owned[0]||home
      if(isFatihFinal){
       deferred.toast='TEBRİKLER HÜNKÂRIM! Kostantiniyye fethedildi — FATİH unvanı kazanıldı!'
       eventLog(s.world,'👑 BÜYÜK ZAFER! Kostantiniyye fethedildi — FATİH unvanı kazanıldı!')
      }else if(upRes.wasUprising&&upRes.allDone){
       eventLog(s.world,'★ Tüm 10 iç isyan tamamen bastırıldı! İstanbul’a son taarruz yolu açıldı!')
       deferred.toast='ZAFER! Son isyan ('+upRes.uprisingName+') ezildi (10/10)! Artık yeni isyan çıkmayacak — İstanbul seni bekliyor Hünkârım!'
      }else if(upRes.wasUprising&&upRes.crushed){
       eventLog(s.world,upRes.uprisingName+' tamamen bastırıldı ('+upRes.defeatedCount+'/'+UPRISING_REQUIRED_COUNT+')')
       deferred.toast='ZAFER! '+upRes.uprisingName+' bastırıldı ('+upRes.defeatedCount+'/'+UPRISING_REQUIRED_COUNT+') · Kale geri alındı!'
      }else if(s.crowned.length>previous){
       const provName=province(district(a.id).province_id)||''
       b.crowned_province=provName
       const centerId=provinceCenterByProvince.get(district(a.id).province_id)||a.id
       if(centerId!==curCap&&s.capitalMoveDay!==s.day&&distance(curCap,centerId)<=CAPITAL_MAX_KM){
        deferred.cap={id:centerId,name:district(centerId).name,province:provName}
       }
       deferred.toast='ZAFER! '+provName+' ili fethedildi — '+provName+' Kalesi artık Hanlığımızın sancağı altındadır! (+1 İç Kale hakkı)'
      }else if(provinceCenterIds.has(a.id)&&a.id!==curCap){
       if(s.capitalMoveDay!==s.day&&distance(curCap,a.id)<=CAPITAL_MAX_KM){
        deferred.cap={id:a.id,name:district(a.id).name,province:province(district(a.id).province_id)||''}
       }
       deferred.toast='ZAFER! '+district(a.id).name+' Kalesi fethedildi ve topraklarımıza katıldı!'
      }else{
       deferred.toast='ZAFER! '+district(a.id).name+' Kalesi artık Hanlığımıza bağlıdır!'
      }
      logWar({castle:district(a.id).name,province:province(district(a.id).province_id)||'',kind:b.naval46?'naval':'conquest',menSent:headcountOf(sentTotal,l.keep),menLost:headcountOf(lostTotal,l.keep),note:isFatihFinal?L('👑 KOSTANTİNİYYE FETHEDİLDİ · FATİH UNVANI KAZANILDI!','👑 CONSTANTINOPLE CONQUERED · CONQUEROR TITLE EARNED!'):upRes.wasUprising?L('İsyan bastırıldı ('+upRes.uprisingName+')','Uprising suppressed ('+upRes.uprisingName+')'):L('Kale fethedildi · '+formatMen(headcountOf(lostTotal,l.keep))+' nefer şehit','Castle conquered · '+formatMen(headcountOf(lostTotal,l.keep))+' troops lost')})
      b.standardPrize=!!b.standard&&!s.bonus
      if(b.standardPrize)s.bonus=true
      const flankPrize=a.round<=5&&!b.standard&&a.orderHistory.length>=3&&new Set(a.orderHistory).size>=3?1:0
      const chests=grantChests(1+flankPrize+earned43)
      if(flankPrize&&!isFatihFinal)deferred.toast='Usta komutan · Üç farklı emirle erken fetih · +1 sandık'
      const goods=raidPay(b.level||1)
      if(equipped&&equipped.side<4)goods[equipped.side]+=8
      const paid=loot(goods);syncScore()
      b.spoils={gold:s.bag[0]-goldBefore,food:paid[1],wood:paid[2],stone:paid[3],chests,league:30}
      if(upRes.wasUprising&&upRes.allDone){
       deferred.disc={title:'Tüm İç İsyanlar Bastırıldı! (10/10)',detail:'Anadolu’da türeyen son yapı da yok edildi. Bir daha iç isyan çıkmayacak — artık Kostantiniyye’nin nihai fethine yürüyebilirsin Hünkârım!',badge:'ANADOLU HUZURDA · 10/10'}
      }else{
       const disc=rollCastleDiscovery(s.owned.length,district(a.id).name,l.keep,!!(s.fatih.sahi||s.fatih.dis_sur))
       if(disc.bag){
        const found=loot(disc.bag.map(v=>Math.ceil(v*.24)))
        disc.detail='Bulunan altın / erzak / odun / taş · '+found.join(' / ')
        b.spoils.gold+=found[0];b.spoils.food+=found[1];b.spoils.wood+=found[2];b.spoils.stone+=found[3]
       }
       if(disc.xp)s.xp+=disc.xp
       if(disc.chests)grantChests(disc.chests)
       if(disc.freeUnit!==undefined)s.troops[disc.freeUnit]++
       deferred.disc=disc
      }
     }
    }
    // Preserve unfinished questions across sieges without advancing the answer counter.
    quizResult.value=null
    ottomanQ.value=null
    currentQuizAnswered.value=false
   }
   // NEVER show victory/defeat toast, SFX, or discovery popups BEFORE the battle animation finishes!
   if(show){
    pendingOutcome.value=deferred
   }else{
    if(deferred.toast)tell(deferred.toast)
    if(deferred.finale){s.war=null;fatihFinaleOpen.value=true}
    else{
     if(deferred.disc)discovery.value=deferred.disc
     if(deferred.cap)capitalPrompt.value=deferred.cap
    }
   }
  }
}
function leaveBattle46(){if(busy.value)endAnimation();battleAway46.value=true}
function newGame46(){confirmResetOpen.value=true}
function executeNewGame(){
 confirmResetOpen.value=false
 try{localStorage.setItem(key+'-manual-backup46',JSON.stringify(s))}catch{return tell('Yedek kaydedilemedi. Yeni oyun başlatılmadı.')}
 clearInterval(timer);turn.value=undefined;busy.value=false;pendingOutcome.value=null
 const keepEntitlements={...s.entitlements}
 const fresh=migrate(JSON.parse(pristine46));Object.assign(l,fresh.levels);fresh.levels=l;fresh.bell=s.bell;fresh.entitlements=keepEntitlements
 Object.assign(s,fresh);battleAway46.value=false;startScreen.value=false;modal.value='';realm.value=false;hubOpen.value=false
 remember(JSON.stringify(s));resume()
}
function dismiss(){
 battleAway46.value=false
 if(adBusy.value)return
 s.war=null;pickRegion(0)
 maybeShowInterstitial(!!s.entitlements.noAds)
 tick()
}

function removeFromBotLands(id:number){
 for(let bi=0;bi<s.world.lands.length;bi++){
  const land=s.world.lands[bi]
  const idx=land.indexOf(id)
  if(idx>=0){
   land.splice(idx,1)
   if(land.length===0){
    if(!Array.isArray(s.world.eliminated))s.world.eliminated=[]
    if(!s.world.eliminated.includes(bi)){
     s.world.eliminated.push(bi)
     const msg=L(
      `⚔️ ${factions[bi].name} Beyliği tarihten silindi! (${district(id)?.name||''} son kalesi alındı)`,
      `⚔️ ${factions[bi].name} Beylik has been wiped from history! (last castle ${district(id)?.name||''} captured)`
     )
     eventLog(s.world,msg)
     if(!inBattleScreen.value)tell(msg)
    }
   }
  }
 }
}
function applyDiplomaticAnnex(neg:EnvoyOutcome,goldPaid=0){
 const prevRankTitle=getRank(s.owned.length).current.title
 settle()
 if(goldPaid>0)gain([-goldPaid,0,0,0])
 for(const aid of neg.acquiredIds){
  if(!s.owned.includes(aid))s.owned.push(aid)
  removeFromBotLands(aid)
  clearEnvoy(aid)
 }
 // Diplomatic conquests count 100% as real conquests (wins, weekly, streak, chests, crowns, permits, score)!
 const count=neg.acquiredIds.length
 s.wins+=count
 s.weekly+=count
 if(s.wins%3===0)s.victory47.bank++
 s.daily[2]+=count
 s.record44.bestStreak=Math.max(s.record44.bestStreak||0,s.wins)
 s.record44.diplomaticWins=(s.record44.diplomaticWins||0)+count
 const gotDiploChest=grantChests(1)
 const newRankObj=getRank(s.owned.length).current
 if(newRankObj.title!==prevRankTitle){
  eventLog(s.world,'Yeni Hanlık Rütbesi: '+newRankObj.title+'!')
 }
 const paid=loot(neg.tribute)
 if(!gotDiploChest)loot([25,20,15,10])
 s.xp+=neg.xp
 const prevCrowned=s.crowned.length
 crowns()
 syncPermits()
 syncScore()
 const crownedNow=s.crowned.length>prevCrowned
 eventLog(s.world,'🕊️ Elçi görüşmesi: '+neg.headline)
 logWar({
  castle:count>1?neg.provinceName+' ('+count+' kale)':neg.targetName,
  province:neg.provinceName,
  kind:'diplomacy',
  menSent:0,
  menLost:0,
  note:goldPaid>0?('Altın anlaşmasıyla ('+goldPaid+'🪙) savaşsız alındı · +'+neg.xp+' XP'):('Elçi görüşmesiyle savaşsız teslim oldu · +'+neg.xp+' XP'),
 })
 playSfx('victory')
 window.setTimeout(()=>playSfx('coin'),320)
 if(!s.war){
  diplomacyModal.value={outcome:neg,paid,crownedNow,totalDiplomatic:s.record44.diplomaticWins}
 }
 tell('🕊️ '+neg.headline)
}
function pruneExpiredBuyouts(curNow=now.value){
 if(!s.goldBuyoutOffers)return
 for(const k of Object.keys(s.goldBuyoutOffers)){
  const id=Number(k),o=s.goldBuyoutOffers[id]
  if(!o||owned.value.has(id)||o.expiresAt<=curNow||s.buyoutRejected?.includes(id)){
   delete s.goldBuyoutOffers[id]
   if(goldBuyoutModal.value?.acquiredIds?.[0]===id)goldBuyoutModal.value=null
  }
 }
}
function activeBuyoutFor(id:number){
 const o=s.goldBuyoutOffers?.[id]
 if(!o||o.expiresAt<=now.value||owned.value.has(id)||s.buyoutRejected?.includes(id))return null
 return o
}
function openActiveBuyout(id:number){
 const o=activeBuyoutFor(id)
 if(!o)return
 mapCardId.value=0
 goldBuyoutModal.value=o
}
function acceptGoldBuyout(){
 const offer=goldBuyoutModal.value
 if(!offer||!offer.goldOffer)return
 const eid=offer.acquiredIds[0]
 if(offer.expiresAt&&offer.expiresAt<=now.value){
  if(eid)delete s.goldBuyoutOffers[eid]
  goldBuyoutModal.value=null
  return tell(L('Teklif süresi (24 sa) doldu. Yeni elçi gönderebilirsin.','Offer expired (24h). You can send a new envoy.'))
 }
 if(s.bag[0]<offer.goldOffer){playSfx('error');return tell(L('Yeterli altının yok! 24 saat içinde '+offer.goldOffer+' Altın biriktirip teklifi kabul edebilirsin.','Not enough gold! Save '+offer.goldOffer+' Gold within 24 hours to accept.'))}
 const keepGate=eid?provinceCenterKeepGate(eid):null
 if(keepGate?.locked){
  goldBuyoutModal.value=null;site.value='keep';modal.value='build';playSfx('error')
  return tell(L(`İl merkezini devralmak için İç Kale Sv. ${keepGate.requiredKeep} gerekli! Teklifin 24 saat boyunca saklandı.`,`Keep Lv. ${keepGate.requiredKeep} required to annex this province center! Your 24h offer is saved.`))
 }
 if(eid)delete s.goldBuyoutOffers[eid]
 goldBuyoutModal.value=null
 applyDiplomaticAnnex(offer,offer.goldOffer)
}
function deferGoldBuyout(){
 goldBuyoutModal.value=null
 tell(L('Teklif 24 saat boyunca saklandı. Altının hazır olunca harita veya sefer listesinden kabul edebilirsin.','Offer saved for 24 hours. Accept it from the map or targets list once ready.'))
}
function rejectGoldBuyout(){
 const offer=goldBuyoutModal.value
 if(!offer)return
 const eid=offer.acquiredIds[0]
 if(eid){
  delete s.goldBuyoutOffers[eid]
  if(!Array.isArray(s.buyoutRejected))s.buyoutRejected=[]
  if(!s.buyoutRejected.includes(eid))s.buyoutRejected.push(eid)
  registerEnvoy(eid,now.value)
 }
 goldBuyoutModal.value=null
 playSfx('horn')
 tell(L('Teklif kesin olarak reddedildi! '+offer.targetName+' kalesine bir daha teklif sunulmaz; 24 saat içinde savaş açabilirsin.','Offer permanently rejected! No further offer will come from '+offer.targetName+'; you have 24 hours to besiege.'))
}

function launchWaiting95(m:March){
 if(s.war||s.march?.sea45||document.hidden||startScreen.value||intro.value||!m.queue95||m.end>Date.now())return
 if(s.march2===m){const first=s.march;s.march=m;s.march2=first}
 if(s.march!==m)return
 m.queue95=false
 m.end=Date.now()
 tick()
}
function tick(){
 now.value=Date.now()
 if(s.war&&s.march&&!s.march.sea45&&s.march.end<=now.value)s.march.queue95=true
 if(s.delivery93.some(n=>n>0)){
  const received=loot(s.delivery93)
  received.forEach((n,i)=>{if(n)s.delivery93[i]-=n})
 }
 autoDeposit()
 if(busy.value&&now.value-busyAt46>15000)endAnimation()
 if(s.war&&s.war.status!=='active'&&s.war.board.defending&&(battleAway46.value||startScreen.value))s.war=null
 const d=new Date(),day=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000
 const week=Math.floor((day+3)/7)
 if(week>s.week){s.week=week;s.weekly=0;s.victory47.weekly=0}
 if(day>s.day){s.chain=s.day===day-1?s.chain+1:1;s.day=day;s.daily=[0,0,0];s.claimed=false;s.bonus=false;s.ads=0;reminders()}
 if(s.jobs.some(j=>j.end<=now.value)){
  settle()
  for(const j of s.jobs)if(j.end<=now.value){
   const prevKeep=l.keep
   l[j.site]++
   alignBuildings()
   if(j.site==='keep'){
    if(l.keep===1&&!s.coachFlags.keep1Workers){
     coachPending.value='workers'
    }
    syncFleetTier(s,l.keep)
    const unlockedByKeep=types.find(u=>u.id>0&&!isTroopUnlocked(u.id,prevKeep,s.owned.length,!!s.fatih.sahi)&&isTroopUnlocked(u.id,l.keep,s.owned.length,!!s.fatih.sahi))
    const newCmd=COMMANDER_CLASSES.find(c=>c.minKeep===l.keep)
    const newSites=Object.keys(sites).filter(k=>k!=='keep'&&siteMinKeep[k]===l.keep&&prevKeep<l.keep)
    const newSiteNote=newSites.length?' · '+L('Yeni yapı: ','New building: ')+newSites.map(k=>`${translateText(sites[k][0])} (Sv.${l[k]})`).join(', '):''
    if(unlockedByKeep){
     s.troops[unlockedByKeep.id]++
     const disc=makeUnitUnlockDiscovery(unlockedByKeep.id,'İç Kale Sv. '+l.keep,false)
     if(!s.war)discovery.value=disc
     tell(L('İç Kale Sv.'+l.keep+'! Yeni birlik açıldı: '+translateText(unlockedByKeep.name)+(newCmd?' · Yeni Komutan: '+translateText(newCmd.title):'')+newSiteNote,'Keep Lv.'+l.keep+'! New unit unlocked: '+translateText(unlockedByKeep.name)+(newCmd?' · New Commander: '+translateText(newCmd.title):'')+newSiteNote))
    }else if(newCmd){
     tell(L('İç Kale Sv.'+l.keep+' tamamlandı! Yeni Komutan açıldı: '+translateText(newCmd.title)+newSiteNote,'Keep Lv.'+l.keep+' complete! New Commander unlocked: '+translateText(newCmd.title)+newSiteNote))
    }else if(newSites.length){
     tell(L('İç Kale Sv.'+l.keep+' tamamlandı!'+newSiteNote,'Keep Lv.'+l.keep+' complete!'+newSiteNote))
    }else{
     tell(L(sites[j.site][0]+' Sv.'+l[j.site]+' tamamlandı!',translateText(sites[j.site][0])+' Lv.'+l[j.site]+' complete!'))
    }
   }else{
    if(!inBattleScreen.value)tell(sites[j.site][0]+' Sv.'+l[j.site]+' tamamlandı!')
   }
  }
  s.jobs=s.jobs.filter(j=>j.end>now.value);if(!inBattleScreen.value)playSfx('build');reminders()
 }
 if(s.training.some(t=>t.end<=now.value)){
  for(const t of s.training)if(t.end<=now.value){
   s.troops[t.type]++
   const menNow=headcountOf(army.value,l.keep)
   if(menNow>(s.record44.maxMen||0))s.record44.maxMen=menNow
   if(!inBattleScreen.value)tell(types[t.type].name+' garnizona katıldı!')
  }
  s.training=s.training.filter(t=>t.end>now.value);reminders()
 }
 if(s.envoyTrip&&!front.value.some(d=>d.id===s.envoyTrip!.id))s.envoyTrip=null
 pruneExpiredEnvoys(now.value)
 pruneExpiredBuyouts(now.value)
 if(s.scout&&s.scoutTargetId&&!owned.value.has(s.scoutTargetId)&&!front.value.some(d=>d.id===s.scoutTargetId)){
  s.scout=0;s.scoutTargetId=0;gain([0,25]);reminders()
 }
 if(s.envoyTrip&&s.envoyTrip.end<=now.value){
  const eid=s.envoyTrip.id
  s.envoyTrip=null
  const totalForceSquads=army.value+total(s.march?.troops||[])+total(s.march2?.troops||[])
  const neg=evaluateEnvoyNegotiation({
   districtId:eid,
   owned:s.owned,
   originProvinceId:s.origin42,
   uprisingIds:uprisingIds.value,
   totalForceSquads,
   currentGold:s.bag[0],
   goldCap:bagCaps.value[0],
   buyoutSeed:s.buyoutSeed||s.refCode,
   buyoutRejected:s.buyoutRejected||[],
  })
  if(neg.goldOffer&&neg.acquiredIds.length){
   const timed={...neg,expiresAt:now.value+ENVOY_DURATION_MS}
   s.goldBuyoutOffers={...(s.goldBuyoutOffers||{}),[eid]:timed}
   registerEnvoy(eid,now.value)
   if(mapCardId.value===eid)mapCardId.value=0
   playSfx('coin')
   goldBuyoutModal.value=timed
   tell(L('🪙 '+neg.targetName+' kalesinden 24 saatlik altın teklifi geldi ('+neg.goldOffer+' Altın)!','🪙 24h gold offer from '+neg.targetName+' ('+neg.goldOffer+' Gold)!'))
  }else if(neg.surrendered&&neg.acquiredIds.length){
   if(mapCardId.value===eid)mapCardId.value=0
   applyDiplomaticAnnex(neg,0)
  }else{
   registerEnvoy(eid,now.value)
   playSfx('pass')
   const retMsg=L(
    `Atlı elçimiz ${district(eid).name} kalesinden döndü. Kale muhafızları teslim olmayı reddetti — savaş kararı alındı! 24 saat içinde kuşatma başlatabilirsin.`,
    `Our mounted envoy returned from ${district(eid).name}. The garrison refused to yield — war is declared! You have 24 hours to launch a siege.`
   )
   if(!s.war&&!startScreen.value&&!intro.value){
    envoyReturnModal.value={
     id:eid,
     targetName:neg.targetName,
     provinceName:neg.provinceName,
     headline:neg.headline,
     message:retMsg,
    }
   }
   tell(L('🐎 Elçi '+district(eid).name+' kalesinden döndü: Savaş kararı (24 saat açık)!','🐎 Envoy returned from '+district(eid).name+': Refused — 24h siege window open!'))
  }
 }
 if(!s.war&&s.founded){
  if(!s.firstCrowned.length)s.world.raid=null
  const raid=s.world.raid
  const isActivelyPlaying=!document.hidden&&!startScreen.value&&!intro.value
  const lastAct=Number(s.world.lastActiveAt||0)
  const playerScoreNow=computeGeneralScore(s)
  advance(s.world,s.owned,now.value,s.march?.id||0,l.keep,s.capital,{
   active:isActivelyPlaying,
   playerScore:playerScoreNow,
   lastActiveAt:lastAct,
   firstProvinceConquered:s.firstCrowned.length>0,
  })
  if(isActivelyPlaying&&(!lastAct||now.value-lastAct<=180000)){
   s.world.lastActiveAt=now.value
  }
  tryBotGoldBribe()
  if(!raid&&s.world.raid){
   const rNow=s.world.raid
   // If the real 5-minute join window from the scheduled :00 attack has ALREADY expired while offline,
   // resolve immediately according to actual defense strength instead of popping a fake late alert!
   if(rNow.end<=now.value){
    resolveExpiredRaid(rNow)
   }else{
    playSfx('alarm');playVoice('yardim',true);reminders()
    const rCastle=district(rNow.id)?.name||''
    const rFoe=rivalDisplayName(rNow.bot,rNow.sourceName)
    tell(L(`⚔️ ${rCastle} saldırı altında! (${rFoe}) — Katılmak için ${left(rNow.end)} kaldı!`,`⚔️ ${rCastle} is under attack! (${rFoe}) — ${left(rNow.end)} left to join!`))
    if(!startScreen.value&&!intro.value&&!modal.value&&!hubOpen.value&&!notifyBrief.value){
     notifyBrief.value={
      title:L('HAZIRLANIN HÜNKÂRIM! KALEMİZ SALDIRI ALTINDA!','PREPARE, MY SOVEREIGN! OUR CASTLE IS UNDER ATTACK!'),
      body:L(`${rFoe} çok kalabalık bir orduyla ${rCastle} surlarına dayandı! ${left(rNow.end)} içinde surlara çıkıp savunmanın başına geçin; gelmezseniz garnizon kendi gücüne göre savaşacak.`, `${rFoe} has marched on ${rCastle}! Take command within ${left(rNow.end)}, or your garrison will defend on its own.`),
      cta:L('Surlara Çık · Savunmayı Başlat!','Man the Walls · Begin Defense!'),
      action:'raid',
     }
    }
    if(cloud.team)void action('call',{},s).catch(()=>{})
   }
  }
  // Always expire an active raid once its 5-minute window ends — even while an army is marching!
  if(s.world.raid&&s.world.raid.end<=now.value){
   resolveExpiredRaid(s.world.raid)
  }
  // Late-game >=85% conquest & no robot rivals left -> 10-stage New Uprising / Splinter Faction Crisis Engine!
  if(s.founded&&!startScreen.value){
   const upEvent=stepUprisings({
    state:s.uprising,
    owned:s.owned,
    crowned:s.crowned,
    envoys:s.envoys,
    lands:s.world.lands,
    capital:s.capital||home,
    istanbulConquered:!!s.fatih.fatih_son,
    reservedIds:[s.march?.id||0,s.march2?.id||0].filter(Boolean),
    now:now.value,
   })
   if(upEvent){
    eventLog(s.world,upEvent.headline+' · '+upEvent.takenNames.join(', '))
    logWar({castle:upEvent.takenNames.join(', '),province:upEvent.uprising.provinceName,kind:'castle_lost',menSent:0,menLost:0,note:upEvent.uprising.name+' ayaklandı ve kalemizi ele geçirdi!'})
    playSfx('alarm')
    playVoice('koruyun',true)
    uprisingAlert.value=upEvent
    tell(upEvent.headline)
   }
  }
function resolveSeaLegOffline(m:March):'won'|'lost'{
 const cor=checkSeaCorridor(m.from,m.id,s.owned,s.world.lands,(bi)=>rivalDisplayName(bi))
 if(!m.sea45){
  const ships=marchShips(m)
  m.sea45=seaStart45(s.navy45,Math.max(1,difficulty(m.id)),s.hull45,m.ship46||0,ships,cor.enemyMult||1,l.keep,m.port46||m.from)
 }
 let guard=0
 while(m.sea45&&m.sea45.status==='active'&&guard<20){
  seaRound45(m.sea45,1)
  guard++
 }
 const b=m.sea45
 if(!b)return 'lost'
 if(!b.settled){
  b.settled=true
  const fleetRes=applySeaOutcomeToFleet(s,b)
  const dead=fleetRes.sunk
  const allSunk=fleetRes.remaining===0
  const losses=allSunk
   ? applyTroopLossRatio(m.troops,0.70)
   : Math.min(total(m.troops),b.status==='lost'?Math.max(1,Math.ceil(total(m.troops)*.35)):dead?Math.max(1,Math.floor(total(m.troops)*dead/Math.max(1,b.player.length)*.20)):0)
  if(!allSunk){
   let rem=losses
   for(let i=0;i<m.troops.length&&rem;i++){const n=Math.min(rem,m.troops[i]);m.troops[i]-=n;rem-=n}
  }
  b.losses=losses
  logWar({castle:district(m.id).name,province:province(district(m.id).province_id)||'',kind:'naval',menSent:headcountOf(total(m.troops)+b.losses,l.keep),menLost:headcountOf(b.losses,l.keep),note:(b.status==='won'?L('Otomatik deniz muharebesi kazanıldı','Auto naval battle won'):L('Otomatik deniz muharebesi kaybedildi','Auto naval battle lost'))+(allSunk?L(' · Tüm gemiler battı (%70 ordu kaybı)',' · All ships sank (70% army loss)'):dead?' · '+dead+' '+L('gemi battı','ship(s) sunk'):'')})
  if(b.status==='won')s.record44.navalWins=(s.record44.navalWins||0)+1
 }
 if(b.status==='lost'){
  s.troops=s.troops.map((n,i)=>n+(m.troops[i]||0));s.boost ||= m.boost
  tell(L(`${district(m.id).name} deniz muharebesi kaybedildi; sağ kalan birlikler döndü.`,`Naval battle for ${district(m.id).name} was lost; survivors returned.`))
  return 'lost'
 }
 m.seaDone45=true
 delete m.sea45;delete m.halt45
 return 'won'
}
function autoResolveExpiredMarch(m:March){
 // Never show an ambush popup after a battle has already started or resolved!
 if(!m.ambushChecked){
  if(checkMarchAmbush(m,false)){
   if(m.seaRoute45){
    s.troops=s.troops.map((n,i)=>n+(m.troops[i]||0));s.boost ||= m.boost
    tell(L(`${district(m.id).name} yolundaki deniz pususunda filomuz battı; sağ kalan birlikler döndü.`,`Our fleet sank in a sea ambush en route to ${district(m.id).name}; survivors returned.`))
   }else{
    tell(L(`${district(m.id).name} yolundaki pusuda ordumuz imha oldu.`,`Our army was wiped out in an ambush en route to ${district(m.id).name}.`))
   }
   reminders()
   return
  }
 }
 if(m.seaRoute45&&!m.seaDone45){
  if(resolveSeaLegOffline(m)==='lost'){reminders();return}
 }
 if(total(m.troops)<=0){reminders();return}
 battle(m.id,m.troops,undefined,m)
 ambushModal.value=null
 let guard=0
 while(s.war&&s.war.status==='active'&&guard<8){
  stage(s.war,false,null,false)
  guard++
 }
 if(m.seaRoute45){
  tell(L(`${district(m.id).name} seferi (Deniz + Kara) çevrimdışı/gecikme nedeniyle otomatik sonuçlandı.`,`${district(m.id).name} expedition (Naval + Land) auto-resolved while away/delayed.`))
 }
 pendingOutcome.value=null
 s.war=null
 reminders()
}
  if(s.march2&&!s.march?.sea45&&(!s.march||(s.march2.end<=now.value&&s.march.end>now.value))){
   const first=s.march;s.march=s.march2;s.march2=first
  }
  const m=s.march
  const foreground=!document.hidden&&!startScreen.value&&!intro.value
  // An open engagement owns the clock until the player continues or leaves.
  if(m?.sea45&&foreground){
   if(m.sea45.status==='active'&&now.value>=m.sea45.next)seaAction45(1)
  }
  else if(encounter.value&&foreground){ /* Let the ambush finish before opening combat. */ }
  else if(m&&!front.value.some(d=>d.id===m.id)){
   s.troops=s.troops.map((n,i)=>n+(m.troops[i]||0));s.boost ||= m.boost;s.march=null;reminders();tell('Kapalı hedeften ordun geri döndü.')
  }
  else if(m&&m.seaRoute45&&!m.seaDone45&&!m.sea45&&(()=>{const c=checkSeaCorridor(m.from,m.id,s.owned,s.world.lands);return c.bosphorusBlocked||c.dardanellesBlocked})()){
   s.troops=s.troops.map((n,i)=>n+(m.troops[i]||0));s.boost ||= m.boost;s.march=null;reminders();tell(L('Boğaz geçişi düşman kontrolünde olduğu için donanma geri çağrıldı!','Fleet recalled because the strait passage is blocked by rivals!'))
  }
  else if(m?.seaRoute45&&!m.seaDone45&&!m.sea45&&!m.ambushChecked&&foreground&&now.value>=m.sent+(m.end-m.sent)*.45){
   if(checkMarchAmbush(m,true)){
    s.troops=s.troops.map((n,i)=>n+(m.troops[i]||0));s.boost ||= m.boost;s.march=null;reminders()
   }
  }
  else if(m&&m.end<=now.value&&m.queue95&&!m.sea45){
   // The player chooses when to begin this siege, including after a reload.
   if(s.world.raid&&s.world.raid.end<=now.value)repel(false)
  }
  else if(m&&m.end<=now.value){
   // March arrived: resolve automatically when backgrounded/away; grant 60s freeze grace in foreground.
   const missed=document.hidden||startScreen.value||intro.value||now.value-m.end>60000
   s.march=null
   if(missed){
    autoResolveExpiredMarch(m)
   }else{
    let wiped=false
    if(!m.ambushChecked&&!m.seaRoute45){
     if(checkMarchAmbush(m,false)){reminders();tell('Ordu pusuda imha oldu!');wiped=true}
    }
    if(!wiped){
     if(m.seaRoute45&&!m.seaDone45){
      s.march=m
      const cor=checkSeaCorridor(m.from,m.id,s.owned,s.world.lands,(bi)=>rivalDisplayName(bi))
      if(!m.sea45){
       m.sea45=seaStart45(s.navy45,Math.max(1,difficulty(m.id)),s.hull45,m.ship46||0,marchShips(m),cor.enemyMult||1,l.keep,m.port46||m.from);m.halt45=now.value
       modal.value='';cityOpen44.value=false;realm.value=false;briefTargetId.value=0;ambushModal.value=null;playSfx('horn')
      }else if(m.sea45.status==='active'&&now.value>=m.sea45.next)seaAction45(1)
     }else{
      battle(m.id,m.troops,undefined,m);reminders()
     }
    }
   }
  }
  else if(m&&!m.ambushChecked){
   if(checkMarchAmbush(m,true)){
    if(m.seaRoute45)s.troops=s.troops.map((n,i)=>n+(m.troops[i]||0))
    s.march=null;reminders()
   }
  }
  else if(m&&m.seaRoute45&&!m.seaDone45&&now.value>=m.sent+(m.end-m.sent)*.55){
   const inactiveNow=document.hidden||startScreen.value||intro.value
   if(inactiveNow){
    if(resolveSeaLegOffline(m)==='lost')s.march=null
    reminders()
   }else if(!m.sea45){
    const cor=checkSeaCorridor(m.from,m.id,s.owned,s.world.lands,(bi)=>rivalDisplayName(bi))
    m.sea45=seaStart45(s.navy45,Math.max(1,difficulty(m.id)),s.hull45,m.ship46||0,marchShips(m),cor.enemyMult||1,l.keep,m.port46||m.from);m.halt45=now.value
    modal.value='';cityOpen44.value=false;realm.value=false;briefTargetId.value=0;ambushModal.value=null;playSfx('horn')
   }else if(m.sea45.status==='active'&&now.value>=m.sea45.next)seaAction45(1)
  }
  // Independent 2nd army checks: always run regardless of 1st army's ambush/sea/arrival state!
  if(s.march2){
   const m2=s.march2
   const liveBusy=!!s.war||!!s.march?.sea45||!!(encounter.value&&foreground)
   if(!front.value.some(d=>d.id===m2.id)){s.troops=s.troops.map((n,i)=>n+(m2.troops[i]||0));s.boost ||= m2.boost;s.march2=null}
   else if(m2.seaRoute45&&!m2.seaDone45&&!m2.sea45&&(()=>{const c=checkSeaCorridor(m2.from,m2.id,s.owned,s.world.lands);return c.bosphorusBlocked||c.dardanellesBlocked})()){
    s.troops=s.troops.map((n,i)=>n+(m2.troops[i]||0));s.boost ||= m2.boost;s.march2=null;reminders();tell(L('Boğaz geçişi düşman kontrolünde olduğu için 2. donanma geri çağrıldı!','2nd fleet recalled because the strait passage is blocked by rivals!'))
   }
   else if(m2.seaRoute45&&!m2.seaDone45&&!m2.sea45&&!m2.ambushChecked&&foreground&&now.value>=m2.sent+(m2.end-m2.sent)*.45){
    if(checkMarchAmbush(m2,true)){
     s.troops=s.troops.map((n,i)=>n+(m2.troops[i]||0));s.boost ||= m2.boost;s.march2=null;reminders()
    }
   }
   else if(m2.end<=now.value&&m2.queue95){ /* waiting for player */ }
   else if(m2.end<=now.value){
    const missed2=document.hidden||startScreen.value||intro.value||now.value-m2.end>60000
    if(missed2){
     s.march2=null
     autoResolveExpiredMarch(m2)
    }else if(!liveBusy){
     s.march2=null
     if(m2.seaRoute45&&!m2.seaDone45){
      // Promote 2nd fleet to primary slot so its live SeaBattle45 opens instead of skipping the naval battle!
      const first=s.march;s.march=m2;s.march2=first
      const cor=checkSeaCorridor(m2.from,m2.id,s.owned,s.world.lands,(bi)=>rivalDisplayName(bi))
      m2.sea45=seaStart45(s.navy45,Math.max(1,difficulty(m2.id)),s.hull45,m2.ship46||0,marchShips(m2),cor.enemyMult||1,l.keep,m2.port46||m2.from);m2.halt45=now.value
      modal.value='';cityOpen44.value=false;realm.value=false;briefTargetId.value=0;ambushModal.value=null;playSfx('horn')
     }else{
      let wiped2=false
      if(!m2.ambushChecked&&!m2.seaRoute45){
       if(checkMarchAmbush(m2,false)){reminders();tell('2. Ordu pusuda imha oldu!');wiped2=true}
      }
      if(!wiped2){battle(m2.id,m2.troops,undefined,m2);reminders()}
     }
    }
   }
   else if(m2.seaRoute45&&!m2.seaDone45&&now.value>=m2.sent+(m2.end-m2.sent)*.55){
    const inactive2=document.hidden||startScreen.value||intro.value
    if(inactive2){
     if(resolveSeaLegOffline(m2)==='lost')s.march2=null
     reminders()
    }else if(!liveBusy){
     const first=s.march;s.march=m2;s.march2=first
     const cor=checkSeaCorridor(m2.from,m2.id,s.owned,s.world.lands,(bi)=>rivalDisplayName(bi))
     m2.sea45=seaStart45(s.navy45,Math.max(1,difficulty(m2.id)),s.hull45,m2.ship46||0,marchShips(m2),cor.enemyMult||1,l.keep,m2.port46||m2.from);m2.halt45=now.value
     modal.value='';cityOpen44.value=false;realm.value=false;briefTargetId.value=0;ambushModal.value=null;playSfx('horn')
    }
   }
   else if(!m2.ambushChecked&&!m2.seaRoute45){
    if(checkMarchAmbush(m2,true)){s.march2=null;reminders()}
   }
  }
  if(!s.war&&!s.march?.sea45&&!(encounter.value&&foreground)&&s.world.raid&&s.world.raid.end<=now.value)repel(false)
 }
 const a=s.war
 if(a?.status==='active'&&!busy.value&&now.value>=a.next){
  if(!a.board.defending&&(document.hidden||startScreen.value||intro.value||now.value-a.next>45000)){
   let guard=0
   while(s.war&&s.war.status==='active'&&guard<8){stage(s.war,false,null,false);guard++}
   pendingOutcome.value=null;s.war=null;reminders()
  }else{
   stage(a,!battleAway46.value&&!startScreen.value)
  }
 }
 for(const [pid,end] of Object.entries(s.projects44)){
  if(end>now.value)continue
  const id=Number(pid);delete s.projects44[id]
  if(id===0){s.fleet44=true;tell('Donanma teçhizatı hazır')}
  else if(!s.prepared44.includes(id)){s.prepared44.push(id);const gotPrep=grantChests(1,true);s.xp+=25;tell(province(id)+' hazırlığı tamamlandı'+(gotPrep?' · +1 sandık':' · +25 XP'))}
 }
 for(const [key,port] of Object.entries(s.ports46)){
  if(!port.end||port.end>now.value||!s.owned.includes(Number(key)))continue
  const pid=Number(key)
  port.level=Math.min(3,port.level+1);port.end=0;playSfx('build')
  const added=syncHarborShips(s,l.keep,true)
  const portCount=shipsAtPort(s,pid).length
  const targetMin=harborShipsForLevel(port.level)
  tell(L(
   `${district(pid).name} limanı Sv.${port.level} hazır · Bağlı gemi: ${portCount}/${targetMin}${added?` (+${added} yeni gemi suya indirildi!)`:''}`,
   `${district(pid).name} Harbor Lv.${port.level} ready · Bound ships: ${portCount}/${targetMin}${added?` (+${added} new ship(s) launched!)`:''}`
  ))
 }
 for(const [key,end] of Object.entries(s.yards46)){
  if(end>now.value)continue
  const id=Number(key);delete s.yards46[id]
  if(!s.designs46.includes(id)){s.designs46.push(id);tell(ships46[id].name+' planı hazır · Tersaneden filoya uygula')}
 }
 replenish44()
}

const edicts=[{name:'Siper',icon:Shield,note:'Kalene gelen hasar −%25'},{name:'Talim',icon:Users,note:'Eğitim süresi −%35'},{name:'Menzil',icon:Flag,note:'Yürüyüş daha hızlı'}]
function decree(i:number){
 if(edict.value)return tell('Ferman yürürlükte')
 if(s.bag[0]<60)return tell('60 altın gerekli')
 s.bag[0]-=60;s.edict=i;s.edictUntil=Date.now()+3600000;playSfx('pass');tell(edicts[i-1].name+' fermanı yürürlükte!')
}
function raidPay(level:number){return [20,14,10,8].map(v=>v+Math.min(24,Math.floor(level/3)))}
const sailing45=computed(()=>!!s.march&&(s.march.seaRoute45||isSeaOnly(s.march.id)||isSeaOnly(s.march.from)))
const marchProgress45=computed(()=>{
 const m=s.march
 return m?Math.max(0,Math.min(1,((m.halt45||now.value)-m.sent)/Math.max(1,m.end-m.sent))):0
})
const march2Draw=computed(()=>{
 const m=s.march2
 if(!m)return null
 return {from:m.from,target:m.id,progress:Math.max(0,Math.min(1,(now.value-m.sent)/Math.max(1,m.end-m.sent))),sea:!!m.seaRoute45,shipKind:m.ship46||0,troopCount:total(m.troops),unitLabel:L(armyScale.value.pluralLabel,armyScale.value.pluralLabelEn),fleetCount:m.seaRoute45?marchShips(m).length:s.fleet70.length,fleetHp:marchHullPct(m),ambushed:!!m.ambushed&&(!!m.seaRoute45||(m.ambushLoss||0)>0)}
})
function settleSea45(){
 const m=s.march,b=m?.sea45
 if(!m||!b||b.status==='active'||b.settled)return
 b.settled=true
 const fleetRes=applySeaOutcomeToFleet(s,b)
 const dead=fleetRes.sunk
 const allSunk=fleetRes.remaining===0
 const losses=allSunk
  ? applyTroopLossRatio(m.troops,0.70)
  : Math.min(total(m.troops),b.status==='lost'?Math.max(1,Math.ceil(total(m.troops)*.35)):dead?Math.max(1,Math.floor(total(m.troops)*dead/Math.max(1,b.player.length)*.20)):0)
 if(!allSunk){
  let rem=losses
  for(let i=0;i<m.troops.length&&rem;i++){const n=Math.min(rem,m.troops[i]);m.troops[i]-=n;rem-=n}
 }
 b.losses=losses
 b.log.unshift(L(
  (b.status==='won'?'Deniz yolu açıldı':'Deniz taarruzu püskürtüldü')+' · '+b.losses+' birlik kaybı'+(allSunk?' · Tüm gemiler battı (%70 ordu kaybı)!':dead?' · '+dead+' gemi battı!':'')+' · Filo %'+fleetRes.hullPct,
  (b.status==='won'?'Sea route cleared':'Naval assault repelled')+' · '+b.losses+' squad(s) lost'+(allSunk?' · All ships sank (70% army loss)!':dead?' · '+dead+' ship(s) sunk!':'')+' · Hull '+fleetRes.hullPct+'%'
 ))
 logWar({castle:district(m.id).name,province:province(district(m.id).province_id)||'',kind:'naval',menSent:headcountOf(total(m.troops)+b.losses,l.keep),menLost:headcountOf(b.losses,l.keep),note:(b.status==='won'?L('Deniz muharebesi kazanıldı','Naval battle won'):L('Deniz muharebesi kaybedildi','Naval battle lost'))+(allSunk?L(' · Tüm gemiler battı (%70 ordu kaybı)',' · All ships sank (70% army loss)'):dead?' · '+dead+' '+L('gemi battı','ship(s) sunk'):'')})
 if(b.status==='won')s.record44.navalWins=(s.record44.navalWins||0)+1
 if(dead>0)playSfx('ship_sink')
 window.setTimeout(()=>playSfx(b.status==='won'?'victory':'defeat'),dead>0?320:0)
}
function seaAction45(order:number){
 const b=s.march?.sea45
 if(!b||b.status!=='active'||Date.now()<b.next-11000)return
 const hits:NavalHit[]=[]
 seaRound45(b,order,hit=>hits.push(hit))
 navalHits.value=hits
 playSfx(order===0?'ship_broadside':order===1?'ship_shield':'ship_maneuver')
 settleSea45()
}
function withdrawSea45(){
 const b=s.march?.sea45;if(!b||b.status!=='active')return
 b.status='lost';settleSea45()
}
function continueSea45(){
 const m=s.march,b=m?.sea45;if(!m||!b||b.status==='active')return
 settleSea45()
 if(b.status==='lost'){
  s.troops=s.troops.map((n,i)=>n+m.troops[i]);s.boost ||= m.boost;s.march=null
  tell('Sağ kalan askerler kalene döndü. Filonu onararak yeniden dene.')
 }else{
  const pause=Date.now()-(m.halt45||Date.now())
  m.sent+=pause;m.end+=pause;m.seaDone45=true
  delete m.sea45;delete m.halt45
  if(m.fast45&&!document.hidden&&!startScreen.value&&!intro.value){
   // Launch the landing siege immediately while the player is watching so timer lag can never auto-skip it!
   s.march=null
   battle(m.id,m.troops,undefined,m)
   tell(L('Deniz yolu açıldı · Çıkarma kuşatması başladı!','Sea lane cleared · Landing siege begun!'))
  }else{
   if(m.fast45)m.end=Date.now()
   tell(L('Deniz güvenli · Çıkarma yolculuğu sürüyor','Seas cleared · Landing approach underway'))
  }
 }
 reminders()
}
function fleetService45(upgrade:boolean){
 if(!s.fleet44||s.march||s.war)return tell('Filo seferdeyken tersane kullanılamaz')
 if(upgrade&&s.navy45>=Math.min(5,1+Math.floor(l.keep/20)))return tell('Yeni filo seviyesi için İç Kale Sv. '+s.navy45*20+' gerekli')
 if(!upgrade&&s.hull45===100)return
 const cost=upgrade?[35*s.navy45,20*s.navy45,50*s.navy45,20*s.navy45]:[10+Math.ceil((100-s.hull45)*.13),0,15+Math.ceil((100-s.hull45)*.24),8+Math.ceil((100-s.hull45)*.1)]
 if(cost.some((v,i)=>s.bag[i]<v))return tell('Tersane için altın, odun veya taş eksik')
 gain(cost.map(v=>-v));if(upgrade)s.navy45++
 s.hull45=100;playSfx('build');tell(upgrade?'Filo güçlendi · '+(s.navy45+1)+' savaş gemisi':'Gemiler onarıldı · Dayanım %100')
}
const harborOpen46=ref(false)
const pendingNavalTargetId=ref(0)
function continuePendingNavalSiege(tid:number){
 harborOpen46.value=false
 pendingNavalTargetId.value=0
 if(tid)attack(tid,true)
}
const starterPortExempt=computed(()=>ISLAND_LOCKED_START_PROVINCES.has(s.origin42))
const activePorts46=computed(()=>s.owned.filter(id=>coast46.has(id)&&(s.ports46[id]?.level||0)>0))
const maxPortLevel=computed(()=>Math.max(0,...activePorts46.value.map(id=>s.ports46[id]?.level||0)))
const myFleet=computed(()=>fleetStatus(s,maxPortLevel.value,l.keep))
function repairFleet70(){
 if(s.march?.sea45||s.march2?.sea45||s.war)return tell(L('Filo deniz seferindeyken tamir yapılamaz!','Cannot repair while your fleet is at sea!'))
 const st=myFleet.value
 if(st.isEmpty||!st.isDamaged)return
 if(st.repairCost.some((v,i)=>s.bag[i]<v)){playSfx('error');return tell('Tamir için malzeme eksik!')}
 gain(st.repairCost.map(v=>-v))
 for(const sh of ensureFleet(s))sh.hp=sh.maxHp
 s.hull45=100
 playSfx('build')
 tell('Tüm savaş gemileri %100 tamir edildi! Artık denizden kuşatmaya hazırsın.')
}
function buildShip70(portId?:number){
 if(s.march?.sea45||s.march2?.sea45||s.war)return tell(L('Filo deniz seferindeyken yeni gemi inşa edilemez!','Cannot build ships while your fleet is at sea!'))
 const st=myFleet.value
 if(maxPortLevel.value<1)return tell('Önce bir kıyı ilçesinde Liman Sv. 1 kurmalısın!')
 if(st.count>=st.maxSlots)return tell('Liman kızakların dolu! Daha fazla gemi için Limanını yükselt.')
 if(st.buildCost.some((v,i)=>s.bag[i]<v)){playSfx('error');return tell('Yeni gemi inşası için malzeme eksik!')}
 gain(st.buildCost.map(v=>-v))
 const list=ensureFleet(s)
 const bindPort=(portId&&activePorts46.value.includes(portId))?portId:(activePorts46.value.slice().sort((a,b)=>shipsAtPort(s,a).length-shipsAtPort(s,b).length)[0]||0)
 const nextId=list.reduce((m,x)=>Math.max(m,x.id),0)+1
 const mhp=shipMaxHpFor(s.ship46,s.navy45,l.keep)
 list.push({id:nextId,kind:s.ship46,hp:mhp,maxHp:mhp,portId:bindPort||undefined})
 s.hull45=fleetStatus(s,maxPortLevel.value,l.keep).hullPct
 playSfx('ship_depart')
 const pName=bindPort?district(bindPort).name:''
 tell(L(
  `Yeni ${ships46[s.ship46].name} suya indirildi${pName?' ('+pName+')':''}! (${list.length}/${st.maxSlots})`,
  `New ${translateText(ships46[s.ship46].name)} launched${pName?' ('+pName+')':''}! (${list.length}/${st.maxSlots})`
 ))
}
function upgradeFleetToTier3(){
 if(s.march?.sea45||s.march2?.sea45||s.war)return tell(L('Filo deniz seferindeyken yükseltme yapılamaz!','Cannot upgrade ships while your fleet is at sea!'))
 if(!s.designs46.includes(2))return tell(L('Önce Tersaneden Bombardıman Gemisi (Sv. 3) planını açmalısın!','Unlock the Lv. 3 Bombardment Ship blueprint first!'))
 const list=ensureFleet(s)
 const toUpgrade=list.filter(sh=>sh.kind<2)
 if(!toUpgrade.length)return
 const mhp=shipMaxHpFor(2,s.navy45,l.keep)
 const costPer=[120,60,160,90].map(v=>Math.round(v*shipTier.value.cost))
 const totalCost=costPer.map(v=>v*toUpgrade.length)
 if(totalCost.some((v,i)=>s.bag[i]<v)){
  playSfx('error')
  return tell(L(`Tüm gemileri Sv. 3’e yükseltmek için malzeme eksik! (${totalCost[0]}🪙 ${totalCost[1]}🌾 ${totalCost[2]}🪵 ${totalCost[3]}🪨)`,`Not enough resources to upgrade all ships to Lv. 3! (${totalCost[0]}🪙 ${totalCost[1]}🌾 ${totalCost[2]}🪵 ${totalCost[3]}🪨)`))
 }
 gain(totalCost.map(v=>-v))
 for(const sh of toUpgrade){
  sh.kind=2;sh.maxHp=mhp;sh.hp=mhp
 }
 s.ship46=2
 s.hull45=fleetStatus(s,maxPortLevel.value,l.keep).hullPct
 playSfx('build')
 tell(L(`${toUpgrade.length} gemi Sv. 3 Bombardıman Gemisi seviyesine yükseltildi!`,`${toUpgrade.length} ship(s) upgraded to Lv. 3 Bombardment Ships!`))
}
function portBuild46(id:number){
 if(!s.owned.includes(id)||!coast46.has(id))return
 const pid=district(id).province_id
 const existing=provincePortDistrict(s.ports46,pid)
 if(existing&&existing!==id){playSfx('error');return tell('Her kıyı ilinde yalnızca 1 liman kurulabilir ('+district(existing).name+').')}
 const port=s.ports46[id]||{level:0,end:0},next=port.level+1
 if(port.end||next>3)return
 if(l.keep<portKeep46(next,starterPortExempt.value))return tell('İç Kale Sv.'+portKeep46(next,starterPortExempt.value)+' gerekli')
 const cost=portCost46(next)
 if(cost.some((v,i)=>s.bag[i]<v))return tell('Liman malzemesi eksik')
 gain(cost.map(v=>-v));s.ports46[id]={level:port.level,end:Date.now()+portTime46(next)}
 playSfx('build');tell(district(id).name+' limanı için inşaat başladı')
}
function shipDesign46(id:number){
 if(![1,2].includes(id)||s.designs46.includes(id)||s.yards46[id])return
 const ship=ships46[id],max=Math.max(0,...activePorts46.value.map(p=>s.ports46[p].level))
 const scCost=ship.cost.map(v=>Math.round(v*shipTier.value.cost))
 const scSec=Math.round(ship.seconds*shipTier.value.time)
 if(max<ship.port||scCost.some((v,i)=>s.bag[i]<v))return
 gain(scCost.map(v=>-v));s.yards46[id]=Date.now()+scSec*1000;playSfx('build')
}
function shipSelect46(id:number){
 if(!s.designs46.includes(id)||s.march||s.war)return
 s.ship46=id;playSfx('horn');tell(ships46[id].name+' donanması etkin · Gemi hasarı korundu')
}
function queueSeaSupport46(){
 const b=s.war?.board
 if(!b?.naval46||s.war?.status!=='active'||busy.value||!b.naval46.charges||b.naval46.queued)return
 b.naval46.queued=true;tell('Deniz desteği hazır · Sıradaki emri seç')
}
const cityOpen44=ref(false),cityFocus44=ref(0)
const cityAvailable44=computed(()=>[...new Set([...s.owned.map(id=>district(id).province_id),...front.value.map(d=>d.province_id)])])
function openCity44(id=0){cityFocus44.value=id;cityOpen44.value=true}
function project44(id:number){
 if((id!==0&&!cities44.includes(id))||s.projects44[id]||(id?s.prepared44.includes(id):s.fleet44))return
 if(id&&!cityAvailable44.value.includes(id))return
 const cost=projectCost44(id,l.keep)
 if(cost.some((v,i)=>s.bag[i]<v))return tell('Hazırlık malzemesi eksik')
 gain(cost.map(v=>-v))
 s.projects44[id]=Date.now()+(id?60+Math.min(240,l.keep*4):90)*1000
 playSfx('build');tell(cityTask44(id)[0]+' başladı')
}
function cityGate44(id:number,naval=false){
 if(naval&&(!coast46.has(id)||!activePorts46.value.length)){harborOpen46.value=true;tell('Denizden kuşatma için sahip olduğun kıyı ilçesinde liman kurmalısın');return true}
 const pid=district(id).province_id
 if(cities44.includes(pid)&&provinceCenterSet.has(id)&&!s.prepared44.includes(pid)){
  openCity44(pid);tell(province(pid)+' merkez seferi için önce hazırlığı tamamla');return true
 }
 if((naval||islands44.has(id)||islands44.has(route(id).from))&&(!s.fleet44||s.hull45<25)){
  openCity44(0);tell('Deniz geçişi için çıkarma tekneleri ve en az %25 filo dayanımı gerekli');return true
 }
 return false
}
function istRequirement44(id:string){
 if(id==='sahi'&&!s.crowned.includes(22))return 'Önce Edirne ilini fethet'
 if(id==='halic'&&!s.owned.includes(1765892))return 'Önce Beyoğlu ilçesini fethet'
 return ''
}
const medalsOpen44=ref(false)
function medalClaim44(id:number){
 const m=MEDALS_44.find(item=>item.id===id)
 if(!m||s.medals44.includes(id)||m.progress(s,fatihDoneCount.value)<m.need)return
 s.medals44.push(id)
 const gotMed=grantChests(m.chests,true)
 const addedGold=m.gold?loot([m.gold])[0]:0
 syncScore()
 playSfx('victory')
 tell(m.name+' madalyası'+(gotMed?' · +'+gotMed+' sandık':'')+(addedGold?' · +'+addedGold+' altın!':m.gold?' · Altın deposu dolu!':'!'))
}
const autoMenuOpen=ref(false)
const selectedAutoUnit=computed(()=>scaledTypes.value[s.autoUnit44]||scaledTypes.value[0])
watch(modal,v=>{if(v!=='army')autoMenuOpen.value=false})
function toggleAutoMenu(){
 autoMenuOpen.value=!autoMenuOpen.value
 playSfx('click')
}
function toggleAutoTrain(){
 s.auto44=!s.auto44
 if(s.coachFlags)s.coachFlags.autoTrain=true
 if(coachStep.value==='autotrain')coachStep.value=null
 playSfx('select')
 const uid=s.autoUnit44>=0&&s.autoUnit44<types.length?s.autoUnit44:0
 const u=types[uid]
 if(s.auto44){
  if(!unlockedUnits.value[uid]){
   tell(L('Otomatik üretim açık (Seçili birlik kilitli: '+u.unlockLabel+')','Auto-train enabled (Selected unit locked: '+translateText(u.unlockLabel)+')'))
  }else{
   tell(L('Otomatik üretim açık: '+u.name+' · Yer açılınca üretilir','Auto-train enabled: '+translateText(u.name)+' · Trains when space opens'))
   replenish44()
  }
 }else{
  tell(L('Otomatik asker üretimi kapatıldı','Auto troop training turned off'))
 }
}
function selectAutoUnit(uid:number){
 if(!Number.isInteger(uid)||uid<0||uid>=types.length)return
 if(!unlockedUnits.value[uid]){
  playSfx('error')
  return tell(L('Kilitli · '+types[uid].unlockLabel,'Locked · '+translateText(types[uid].unlockLabel)))
 }
 s.autoUnit44=uid
 s.auto44=true
 if(s.coachFlags)s.coachFlags.autoTrain=true
 if(coachStep.value==='autotrain')coachStep.value=null
 autoMenuOpen.value=false
 playSfx('select')
 tell(L('Otomatik üretim: '+types[uid].name+' · Yer açılınca süresi dolunca çıkar','Auto-train: '+translateText(types[uid].name)+' · Trains when space opens'))
 replenish44()
}
function replenish44(){
 if(!s.founded||!s.auto44||s.war||s.training.length)return
 const uid=s.autoUnit44>=0&&s.autoUnit44<types.length?s.autoUnit44:0
 const u=scaledTypes.value[uid]
 if(!u||!unlockedUnits.value[uid])return
 const deployedNow=deployedCount91.value
 if(army.value+s.training.length+deployedNow>=capacity.value)return
 const extraMat=troopExtraMaterials(u,l.keep)
 if(s.bag[0]<u.cost||s.bag[1]<u.food+extraMat.extraFood||s.bag[2]<extraMat.wood||s.bag[3]<extraMat.stone)return
 train(uid,true)
}
const fastJob=ref('')
const rewardAvailable91=computed(()=>!!native?.reward||!!s.entitlements.noAds)
const RES_AD_KINDS:ResourceAdKind[]=['gold','food','wood','stone']
const resAdLabelTr=['Altın','Buğday','Odun','Taş']
const resAdLabelEn=['Gold','Wheat','Timber','Stone']
const resAdName=(i:number)=>L(resAdLabelTr[i],resAdLabelEn[i])
const resAdsLeft91=(kind:ResourceAdKind)=>{
 const lim=kind==='gold'?GOLD_DAILY_LIMIT91:RESOURCE_DAILY_LIMIT91
 return Math.max(0,lim-spent93(rewardLimits91(s,now.value)))
}
const goldAdsLeft91=computed(()=>resAdsLeft91('gold'))
const currentResourceReward96=computed(()=>resourceRewardForKeep96(l.keep))
const resRewardLabel91=(i:number)=>{
 const kind=RES_AD_KINDS[i]
 const lim=kind==='gold'?GOLD_DAILY_LIMIT91:RESOURCE_DAILY_LIMIT91
 return L(`${s.entitlements.noAds?'Al':'İzle'} · +${currentResourceReward96.value} ${resAdLabelTr[i]} (${resAdsLeft91(kind)}/${lim})`,`${s.entitlements.noAds?'Claim':'Watch'} · +${currentResourceReward96.value} ${resAdLabelEn[i]} (${resAdsLeft91(kind)}/${lim})`)
}
const goldRewardLabel91=computed(()=>resRewardLabel91(0))
const unownedPackages=computed(()=>STORE_PACKAGES.filter(p=>!s.entitlements[p.key]).sort((a,b)=>(a.sku==='tf_instant_attack'?-1:b.sku==='tf_instant_attack'?1:0)))
const rewardVerb91=computed(()=>s.entitlements.noAds?L('Al','Claim'):L('İzle','Watch'))
const BUILD_SPEED_AD_MAX = 5
function buildSpeedAdsUsed(job:any){ return Number.isInteger(job?.speedAds) ? job.speedAds : (job?.video44 ? 1 : 0) }
function buildSpeedDailyUsed(_siteId?:string,at=now.value):number{
 const day=rewardDay91(at)
 if(!s.buildSpeedDaily||s.buildSpeedDaily.day!==day)return 0
 const rawTotal=Math.max(0,Math.trunc(Number(s.buildSpeedDaily.total)||0))
 const sumSites=Object.values(s.buildSpeedDaily.sites||{}).reduce((acc,n)=>acc+Math.max(0,Math.trunc(Number(n)||0)),0)
 return Math.max(rawTotal,sumSites)
}
function consumeBuildSpeedDaily(siteId:string,at=Date.now()):number{
 const day=rewardDay91(at)
 if(!s.buildSpeedDaily||s.buildSpeedDaily.day!==day){
  s.buildSpeedDaily={day,total:0,sites:{}}
 }
 const current=Math.max(
  Math.max(0,Math.trunc(Number(s.buildSpeedDaily.total)||0)),
  Object.values(s.buildSpeedDaily.sites||{}).reduce((acc,n)=>acc+Math.max(0,Math.trunc(Number(n)||0)),0)
 )
 const nextTotal=current+1
 s.buildSpeedDaily.total=nextTotal
 s.buildSpeedDaily.sites[siteId]=Math.max(0,Math.trunc(Number(s.buildSpeedDaily.sites[siteId])||0))+1
 return nextTotal
}
let adTimeout=0
const chestLeft93=computed(()=>Math.max(0,FREE_CHEST_DAILY_LIMIT91-rewardLimits91(s,now.value).freeChest))
const extra93=computed(()=>raidPay(s.war?.board.level||1).map((n,i)=>Math.max(0,Math.min(n,bagCaps.value[i]-s.bag[i]))))
let hold93:{ticket:string,day:number,kind:string}|null=null
let free93=false
let credited93=false
// Retain completed reservations until acknowledged. No receipt contains the commander key.
const receiptKey93='reward93-receipts-'+cloud.uid
type Receipt93={ticket:string,day:number,kind:string}
let receipts93:Receipt93[]=[]
try{
 const raw=JSON.parse(localStorage.getItem(receiptKey93)||'[]')
 if(Array.isArray(raw))receipts93=raw.filter(r=>r&&r.day>=rewardDay91()-7).slice(-104)
}catch{}
let posting93=false
function saveReceipts93(){try{localStorage.setItem(receiptKey93,JSON.stringify(receipts93))}catch{}}
async function finishReceipts93(){
 if(posting93||!cloud.uid||cloud.invalid||cloud.conflict||navigator.onLine===false)return
 posting93=true
 try{
  while(receipts93.length){
   const h=receipts93[0]
   if(h.day>=rewardDay91()-7){
    const ack=await rewardRequest93('finish',h.kind,h.ticket,h.day,0)
    if(!ack.ok&&!ack.final)return
   }
   receipts93.shift();saveReceipts93()
  }
 }catch{}finally{posting93=false}
}
window.addEventListener('online',finishReceipts93)
if(cloud.uid){
 void finishReceipts93()
 window.setInterval(()=>{if(receipts93.length&&!document.hidden)void finishReceipts93()},30000)
}
function closeHold93(success:boolean){
 const h=hold93;hold93=null
 if(!h)return
 if(success){receipts93.push(h);saveReceipts93();void finishReceipts93();return}
 try{void rewardRequest93('cancel',h.kind,h.ticket,h.day,0).catch(()=>{})}catch{}
}
async function reward(kind:string,k=''){
 if(adBusy.value)return
 if(kind==='history'&&(!historyComplete.value||s.quizTicket||s.boost||s.war||s.march||quizLockedSession.value))return
 if(kind==='quiz_retry'&&!quizLockedSession.value)return
 if(kind==='speed'){
  if(buildSpeedDailyUsed(k,Date.now())>=BUILD_SPEED_AD_MAX)return tell(L('Tüm inşaatlar için ortak günlük 5 hızlandırma hakkın doldu. Türkiye saatiyle 00.00’da yenilenir.','Shared daily limit of 5 speed-ups across all buildings reached. Resets at midnight (TR).'))
  const job=s.jobs.find(j=>j.site===k&&buildSpeedAdsUsed(j)<BUILD_SPEED_AD_MAX&&j.end>Date.now())
  if(!job||job.end-Date.now()<45000)return tell(L('İnşaat bitmek üzere.','Construction is almost finished.'))
  k=job.site+'-'+job.start
 }
 if(kind==='march'){
  // Player clicked "Hemen Ulaş" within 10s -> cancel any pending march interstitial!
  clearMarchInterstitial()
  const trip=k==='second'?s.march2:s.march
  if(!trip||trip.sea45||trip.end<=Date.now()||s.war)return
  k=trip.id+'-'+trip.sent
 }
 if(kind==='double'&&!extra93.value.some(Boolean))return tell('Depolar dolu · Önce harca veya depo yükselt.')
 const resIdx=RES_AD_KINDS.indexOf(kind as ResourceAdKind)
 if(resIdx>=0){
  const rKind=RES_AD_KINDS[resIdx]
  if(resAdsLeft91(rKind)<=0)return tell(L('Ortak 10 kaynak hakkın doldu. Türkiye saatiyle 00.00’da yenilenir.','All 10 shared resource rewards used. Resets at midnight in Türkiye.'))
 }
 if(kind==='chest'&&!chestLeft93.value)return tell('Bugünkü 3 sandığını aldın. Yarın yenilenir.')
 credited93=(kind==='speed'&&s.speedCredits93>0)||(kind==='march'&&s.travelCredits93>0)
 free93=!!s.entitlements.noAds||credited93
 if(!free93&&navigator.onLine===false)return tell(L('Reklam için internet bağlantısı gerekli.','Internet connection required for ads.'))
 if(!free93&&adBlockUntil.value>Date.now()){
  const waitS=Math.ceil((adBlockUntil.value-Date.now())/1000)
  return tell(L(`Reklam engelleyici / Özel DNS algılandı. Ödül verilmedi! (${waitS} sn sonra tekrar dene)`,`Ad-blocker / Private DNS detected. Reward denied! (Retry in ${waitS}s)`))
 }
 if(kind==='double'&&(!s.war||s.war.status!=='won'||s.war.board.defending||s.spoilsDoubled))return
 if(kind==='helper'&&s.adWorkers>=maxAdWorkers.value)return tell(maxAdWorkers.value===0?'5/5 kalıcı işçi zaten açık!':'En fazla 5 işçi çalışabilir ('+workers.value+'/5).')
 if(!rewardAvailable91.value&&!credited93)return tell('Bu cihazda ödüllü video kullanılamıyor.')
 adBusy.value=kind;fastJob.value=k
 if(cloud.uid&&(resIdx>=0||kind==='chest')&&navigator.onLine!==false){
  await finishReceipts93()
  const ticket=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
  try{
   const v=rewardLimits91(s)
   const r=await rewardRequest93('hold',kind,ticket,v.day,kind==='chest'?v.freeChest:spent93(v))
   if(r.day===v.day&&r.used>0){
    if(kind==='chest')v.freeChest=Math.max(v.freeChest,r.used)
    else v.gold+=Math.max(0,r.used-spent93(v))
    s.rewardLimits91=v
   }
   if(!r.ok){adBusy.value='';return tell('Günlük haklar dolu veya diğer cihazda kullanılıyor.')}
   hold93={ticket,kind,day:r.day}
  }catch{adBusy.value='';return tell('Ödül hakkı doğrulanamadı. Tekrar dene.')}
 }
 if(free93){queueMicrotask(()=>window.dispatchEvent(new CustomEvent('akin-reward',{detail:kind})));return}
 s.video93.requested++
 adAttemptStartedAt=Date.now()
 adTimeout=window.setTimeout(()=>{closeHold93(false);adBusy.value='';tell(L('Reklam yanıt vermedi. Ödül verilmedi.','Ad timed out. No reward granted.'))},180000)
 try{native.reward(kind)}catch{clearTimeout(adTimeout);closeHold93(false);adBusy.value='';tell(L('Reklam başlatılamadı. Ödül verilmedi.','Could not start ad. No reward granted.'))}
}
const refInput=ref((new URLSearchParams(location.search).get('davet')||'').slice(0,16))
const friendCode=computed(()=>cloud.uid?'HAN-'+cloud.uid.slice(0,12).toUpperCase():'')
const pendingFriends=ref(0),friendBusy=ref(false)
async function loadFriends(){
 if(!cloud.uid)return
 try{
  const data=await action('friends')
  pendingFriends.value=data.pending
  if(data.used)s.claimedRef=true
 }catch{tell('Davetler için bağlantını kontrol et.')}
}
watch(modal,v=>{if(v==='divan')void loadFriends()})
async function inviteFriend(){
 if(!friendCode.value)return
 const code=friendCode.value
 const text='Türkiye Fethi · Akın · Divan davet kodum '+code+' · İkimize de 2 sandık ve 100’er malzeme!'
 try{
  if(native?.shareFriend)return native.shareFriend(code)
  if(navigator.share)await navigator.share({title:'Türkiye Fethi',text,url:location.origin+'/?davet='+code})
  else{await navigator.clipboard.writeText(text);tell('Davet kodu kopyalandı.')}
 }catch(e){if((e as Error).name!=='AbortError')tell('Davet kodunu arkadaşına iletebilirsin.')}
}
async function redeemFriendCode(collect=false){
 if(friendBusy.value||!cloud.uid)return
 const code=refInput.value.trim().toUpperCase()
 if(!collect&&(!/^HAN-[A-F0-9]{12}$/.test(code)||code===friendCode.value))return tell('Başka bir komutanın yeni davet kodunu gir.')
 friendBusy.value=true
 try{
  const result=await action(collect?'collectFriends':'redeem',{code},s)
  clampBag()
  refInput.value=''
  playSfx('chest');tell('Davet ödülü · +'+result.delta.chests+' sandık ve +'+result.delta.bag.join(' / ')+' malzeme')
  await loadFriends()
 }catch(e){tell((e as Error).message)}finally{friendBusy.value=false}
}
window.addEventListener('akin-video-shown',()=>{if(adBusy.value&&!free93)s.video93.shown++})
window.addEventListener('akin-reward',(e)=>{
 const result=(e as CustomEvent).detail
 if(!adBusy.value)return
 clearTimeout(adTimeout)
 closeHold93(result===adBusy.value)
 if(result===adBusy.value){
  adBusy.value=''
  adFailStreak.value=0;adBlockUntil.value=0;adBlockWarn.value=''
  if(!consumeReward91(s,result,!!s.entitlements.noAds))return tell('Bugünkü ödül sınırına ulaştın. Yarın tekrar alabilirsin.')
  if(free93)s.video93.free++
  else{s.video93.completed++;s.ads++}
  if(credited93&&result==='speed')s.speedCredits93--
  if(credited93&&result==='march')s.travelCredits93--
  if(result==='quiz_retry'){
   quizFails.value=0
   quizLockedSession.value=false
   nextHistory()
   tell(L('3 tarih hakkın yenilendi! Başarılar Hünkârım.','3 history lives restored! Good luck, my Sultan.'))
  }else if(result==='history'){
   if(!historyComplete.value||s.quizTicket)return
   s.quizTicket=true
   if(modal.value==='quiz'&&!s.boost&&!s.war&&!s.march)nextHistory()
   else tell(L('Bir tarih sorusu hazır.','One history question is ready.'))
  }else if(result==='speed'){
   const job=s.jobs.find(j=>j.site+'-'+j.start===fastJob.value&&buildSpeedAdsUsed(j)<BUILD_SPEED_AD_MAX)
   if(!job||job.end<=Date.now()){s.speedCredits93++;return tell(L('İnşaat bitti. Bir sonraki hızlandırman ücretsiz.','Build finished. Next speed-up is free.'))}
   const used=buildSpeedAdsUsed(job)
   const origDur=Math.max(1000,Number(job.origDur)||(job.end-job.start))
   job.origDur=origDur
   const nextUsed=used+1
   job.speedAds=nextUsed
   job.video44=nextUsed>=BUILD_SPEED_AD_MAX
   job.end=Math.max(Date.now(),job.end-Math.ceil(origDur*0.10))
   const usedToday=consumeBuildSpeedDaily(job.site)
   tell(L(`İnşaat süresi %10 kısaldı · Bugün ortak ${usedToday}/${BUILD_SPEED_AD_MAX}`,`Build time cut by 10% · Today shared ${usedToday}/${BUILD_SPEED_AD_MAX}`))
  }else if(result==='march'){
   const trip=[s.march,s.march2].find(t=>t&&t.id+'-'+t.sent===fastJob.value)
   if(!trip||trip.end<=Date.now()||s.war||(trip===s.march2&&s.march?.sea45)){s.travelCredits93++;return tell('Bu sefer bitti. Sonraki sefer hızlandırman ücretsiz.')}
   trip.queue95=false
   trip.fast45=true
   now.value=Date.now()
   trip.end=now.value-1000
   if(trip===s.march2){
    const first=s.march;s.march=trip;s.march2=first
   }
   if(trip.seaRoute45&&!trip.seaDone45){
    tell('Filo hedefe ulaştı · Deniz muharebesi başlıyor!')
    tick()
   }else{
    s.march=null
    if(checkMarchAmbush(trip,false)){reminders();return tell(L('Ordu pusuda imha oldu!','Army wiped out in ambush!'))}
    battle(trip.id,trip.troops,undefined,trip)
    tell('Ordu hedefe ulaştı · '+district(trip.id).name+' kuşatması başladı!')
   }
  }else if(result==='helper'){
   s.adWorkers=Math.min(maxAdWorkers.value,s.adWorkers+1)
   tell('+1 Tek Görevlik İşçi eklendi! ('+workers.value+'/5) · tek işte kullanılır.')
  }else if(result==='double'&&s.war?.status==='won'&&!s.spoilsDoubled){
   s.spoilsDoubled=true
   const extra=loot(raidPay(s.war.board.level||1))
   const pay=s.war.board.spoils
   if(pay){pay.gold+=extra[0];pay.food+=extra[1];pay.wood+=extra[2];pay.stone+=extra[3]}
   tell('Ek ganimet · +'+extra.join(' / +'))
  }else if(result==='chest'){
   grantChests(1,true);tell((free93?'Destek':'Ödüllü reklam')+' · +1 sandık')
  }else if(RES_AD_KINDS.includes(result as ResourceAdKind)){
   const ri=RES_AD_KINDS.indexOf(result as ResourceAdKind)
   const grantArr=[0,0,0,0];grantArr[ri]=currentResourceReward96.value
   const added=loot(grantArr)[ri]
   const due=currentResourceReward96.value-added
   s.delivery93[ri]+=due
   playSfx('coin');tell((free93?'Destek':'Ödüllü reklam')+' · +'+added+' '+resAdLabelTr[ri]+(due?' · Teslim bekliyor: '+due:''))
  }
  s.video93.delivered++;tick();reminders();if(!RES_AD_KINDS.includes(result as ResourceAdKind)&&result!=='march')playSfx('chest')
 }else{
  const elapsed=adAttemptStartedAt?Date.now()-adAttemptStartedAt:9999
  if(result==='closed'){
   adFailStreak.value=0
   tell(L('Reklam tamamlanmadığı için ödül verilmedi.','Ad was not completed — no reward granted.'))
  }else{
   adFailStreak.value++
   const likelyBlocked=result==='blocked'||(result==='network'&&elapsed<2500)||adFailStreak.value>=2
   if(likelyBlocked){
    adBlockUntil.value=Date.now()+25000
    const warnMsg=L('Reklam engelleyici / Özel DNS algılandı veya reklam sunucusuna ulaşılamadı. Ödül verilmedi! Devam etmek için engelleyiciyi kapatıp bağlantını kontrol et.','Ad-blocker / Private DNS detected or ad server unreachable. No reward granted! Disable blockers and check your connection.')
    adBlockWarn.value=warnMsg
    tell(warnMsg)
   }else{
    tell(result==='no-fill'?L('Şu an uygun video yok · Daha sonra tekrar dene (Ödül verilmedi).','No video available right now · Try again later (No reward).'):result==='network'?L('Reklam bağlantısı kurulamadı (Ödül verilmedi).','Ad connection failed (No reward).'):result==='ad-config'?L('Reklam birimi doğrulanamadı (Ödül verilmedi).','Ad unit could not be verified (No reward).'):L('Reklam hazır değil (Ödül verilmedi).','Ad not ready (No reward).'))
   }
  }
 }
 adBusy.value=''
})
let timer=0,tipTimer=0,tipHideTimer=0
function resume(){
 clearInterval(timer)
 if(!document.hidden){tick();timer=window.setInterval(tick,1000)}
}
function handleBuyPackage(sku:StoreSku){
 const res=triggerNativePurchase(sku)
 playSfx(res.ok?'select':'error')
 tell(res.message)
}
function handleRestorePurchases(){
 const res=triggerNativeRestore()
 playSfx('select')
 tell(res.message)
}
function grantSkuEntitlement(sku:string){
 const pkg=STORE_PACKAGES.find(p=>p.sku===sku)
 if(!pkg)return
 if(!s.entitlements[pkg.key]){
  s.entitlements[pkg.key]=true
  if(pkg.key==='noAds')syncNoAdsToNative(true)
  if(pkg.key==='instantTrain')s.training.forEach(t=>t.end=Math.min(t.end,Date.now()))
  if(pkg.key==='instantAttack'&&s.march2&&!s.march2.seaRoute45&&s.envoys.includes(s.march2.id))s.march2.end=Math.min(s.march2.end,Date.now())
  if(pkg.key==='instantAttack'&&s.march&&!s.march.seaRoute45&&s.envoys.includes(s.march.id))s.march.end=Math.min(s.march.end,Date.now())
  playSfx('victory')
  tell('✦ '+pkg.title+' kalıcı olarak etkinleştirildi!')
 }
}
let storeCheck93=0
window.addEventListener('akin-purchase',(e)=>{
 const det=(e as CustomEvent).detail
 if(!det)return
 try{
  const parsed=typeof det==='string'?JSON.parse(det):det
  if(parsed.verified!==true){if(parsed.message)tell(parsed.message);return}
  const request=++storeCheck93
  if(parsed.sku)grantSkuEntitlement(parsed.sku)
  if(Array.isArray(parsed.skus))parsed.skus.forEach((k:string)=>grantSkuEntitlement(k))
  if(parsed.verified===true&&parsed.complete===true&&Array.isArray(parsed.skus)){
   for(const pkg of STORE_PACKAGES)s.entitlements[pkg.key]=parsed.skus.includes(pkg.sku)
   syncNoAdsToNative(!!s.entitlements.noAds)
   reconcileTroops()
   void checkStore93(parsed.platform,parsed.proofs).then(result=>{
    if(request!==storeCheck93||!result?.available||!result.revoked?.length)return
    for(const pkg of STORE_PACKAGES)if(result.revoked.includes(pkg.sku)&&!result.verified.includes(pkg.sku))s.entitlements[pkg.key]=false
    syncNoAdsToNative(!!s.entitlements.noAds);reconcileTroops()
   }).catch(()=>{})
  }
  if(parsed.message)tell(parsed.message)
 }catch{}
})
queueMicrotask(checkNativePurchases)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkNativePurchases()})
function openNotifyBrief(evId:number){
 if(!s.founded)return
 startScreen.value=false;intro.value=false
 if(evId===4&&!s.world.raid&&Date.now()>=s.world.attackAt)tick()
 if(evId===4&&s.world.raid){
  const targetName=district(s.world.raid.id).name
  const rivalName=rivalDisplayName(s.world.raid.bot,s.world.raid.sourceName)
  notifyBrief.value={
   title:'HAZIRLANIN HÜNKÂRIM! KALEMİZ SALDIRI ALTINDA!',
   body:`${rivalName} çok kalabalık bir orduyla ${targetName} surlarına dayandı! Surlara çıkıp savunmanın başına geçmemiz lazım Hünkârım!`,
   cta:'Surlara Çık · Savunmayı Başlat!',
   action:'raid',
  }
  playSfx('alarm')
 }else if(evId===3&&(s.march||s.war)){
  const tName=district((s.war?.id||s.march?.id||s.capital)).name
  notifyBrief.value={
   title:'HAZIRLANIN HÜNKÂRIM! KUŞATMA BAŞLIYOR!',
   body:`Şanlı ordumuz ${tName} surlarına ulaştı! Mehter çalıyor, askerleriniz taarruz emrinizi bekliyor!`,
   cta:'Meydana İn · Taarruza Geç!',
   action:'siege',
  }
  playSfx('horn')
 }
}
function confirmNotifyBrief(){
 const b=notifyBrief.value
 notifyBrief.value=null
 if(!b)return
 if(b.action==='raid'&&s.world.raid)repel()
 else if(b.action==='siege'){battleAway46.value=false;if(!s.war&&s.march&&s.march.end<=Date.now())tick()}
}
window.addEventListener('akin-notify-open',(e)=>{
 const ev=Number((e as CustomEvent).detail)
 if(!Number.isNaN(ev))openNotifyBrief(ev)
})
// Wait for an unobstructed map, then show one automatic tip per session.
function scheduleTipTicker(){
 clearInterval(tipTimer)
 tipTimer=window.setInterval(()=>{
  if(document.hidden||!s.founded||startScreen.value||intro.value||s.war||inBattleScreen.value||modal.value||hubOpen.value||s.tipsMuted)return
  activeTip.value=pickNextTip({
   ownedCount:s.owned.length,
   hasBoost:s.boost,
   keepLevel:l.keep,
   hasCoast:s.owned.some(id=>coast46.has(id)),
   hasPort:activePorts46.value.length>0,
   completedRegionsCount:completedRegions(s.crowned).length,
   hasRaid:!!s.world.raid,
  })
  clearInterval(tipTimer)
  clearTimeout(tipHideTimer)
  tipHideTimer=window.setTimeout(()=>{activeTip.value=''},5200)
 },38000)
}
scheduleTipTicker()
document.addEventListener('visibilitychange',resume)
crowns();resume();reminders()
if(native?.allows){try{s.bell=!!native.allows()}catch{}}
void alerts()
const overlayActive=computed(()=>Boolean(
 s.march?.sea45||encounter.value||startScreen.value||intro.value||
 modal.value||hubOpen.value||realm.value||harborOpen46.value||medalsOpen44.value||
 settingsOpen.value||capitalInfoOpen.value||briefTargetId.value||cityOpen44.value||
 uprisingAlert.value||diplomacyModal.value||goldBuyoutModal.value||envoyReturnModal.value||botBribeModal.value||chestAnim.value||
 fatihFinaleOpen.value||confirmResetOpen.value||notifyBrief.value||ambushModal.value||
 discovery.value||capitalPrompt.value
))
const skyFxMode=computed<GpuFxMode>(()=>{
 const k=sky.value
 if(k===1)return 'rain'
 if(k===2)return 'snow'
 if(k===3)return 'mist'
 if(k===4)return 'storm'
 return 'none'
})
window.setInterval(()=>{if(!document.hidden&&!realm.value&&cloud.uid)void alerts()},30000)
const hudScrollRef=ref<HTMLElement|null>(null)
const hudExpanded=ref(true)
const expandedAlertKey=ref('')
const promoOpen=ref(false)
let promoHideTimer=0
let marchInterstitialTimer=0
function clearMarchInterstitial(){
 if(marchInterstitialTimer){window.clearTimeout(marchInterstitialTimer);marchInterstitialTimer=0}
}
function scheduleMarchInterstitial(){
 clearMarchInterstitial()
 if(l.keep<2||s.entitlements.noAds)return
 marchInterstitialTimer=window.setTimeout(()=>{
  marchInterstitialTimer=0
  if(l.keep<2||s.entitlements.noAds||document.hidden||startScreen.value||intro.value)return
  try{if(typeof native?.showInterstitial==='function')native.showInterstitial()}catch{}
 },10000)
}
function toggleAlertKey(k:string){expandedAlertKey.value=expandedAlertKey.value===k?'':k;playSfx('click')}
function openPromoBar(){
 promoOpen.value=true
 if(promoHideTimer)window.clearTimeout(promoHideTimer)
 promoHideTimer=window.setTimeout(()=>{promoOpen.value=false},6000)
}
function togglePromoBar(){
 promoOpen.value=!promoOpen.value
 if(promoHideTimer){window.clearTimeout(promoHideTimer);promoHideTimer=0}
 if(promoOpen.value)promoHideTimer=window.setTimeout(()=>{promoOpen.value=false},6000)
 playSfx('click')
}
watch(()=>[stageView.value,!!s.march,!!s.march2,unownedPackages.value.length] as const,([sv,m1,m2,cnt])=>{
 if(sv==='map'&&(m1||m2)&&cnt>0)openPromoBar()
})
let hudTouchedAt=0
let hudReturnTimer=0
let hudCloseTimer=0
function resetHudAutoClose(){
 window.clearTimeout(hudCloseTimer)
 if(hudExpanded.value){
  hudCloseTimer=window.setTimeout(()=>{hudExpanded.value=false},30000)
 }
}
function toggleHudDrawer(){
 hudExpanded.value=!hudExpanded.value
 markHudTouch()
 resetHudAutoClose()
}
function markHudTouch(){hudTouchedAt=Date.now();if(hudExpanded.value)resetHudAutoClose()}
// Open top info bar automatically on initial game entry (closes after 30s) and re-peek every 5 minutes!
watch([startScreen,intro],([st,inT])=>{
 if(!st&&!inT){
  hudExpanded.value=true
  resetHudAutoClose()
 }
},{immediate:true})
window.setInterval(()=>{
 if(document.hidden||startScreen.value||intro.value||inBattleScreen.value||modal.value||hubOpen.value||hudExpanded.value)return
 if(Date.now()-hudTouchedAt<60000)return
 hudExpanded.value=true
 resetHudAutoClose()
},300000)
const envoyState=computed(()=>{
 const t=s.envoyTrip
 if(!t)return {progress:0,phase:'out' as 'out'|'talk'|'back'}
 const total=Math.max(4000,t.end-t.sent)
 const pauseMs=Math.min(t.pauseMs??ENVOY_PAUSE_MS,total*0.35)
 const legMs=(total-pauseMs)/2
 const elapsed=Math.max(0,Math.min(total,now.value-t.sent))
 if(elapsed<legMs){
  return {progress:elapsed/Math.max(1,legMs),phase:'out' as const}
 }
 if(elapsed<legMs+pauseMs){
  return {progress:1,phase:'talk' as const}
 }
 const backElapsed=elapsed-legMs-pauseMs
 return {progress:Math.max(0,1-backElapsed/Math.max(1,legMs)),phase:'back' as const}
})
const envoyProgress=computed(()=>envoyState.value.progress)
function nudgeHudScroll(){
 const el=hudScrollRef.value
 if(!el||document.hidden||startScreen.value||motionPaused.value)return
 if(Date.now()-hudTouchedAt<10000)return
 const max=el.scrollWidth-el.clientWidth
 if(max<=8)return
 const target=Math.min(max,Math.max(110,Math.round(max*0.48)))
 el.scrollTo({left:target,behavior:'smooth'})
 window.clearTimeout(hudReturnTimer)
 hudReturnTimer=window.setTimeout(()=>{
  if(hudScrollRef.value&&Date.now()-hudTouchedAt>=10000){
   hudScrollRef.value.scrollTo({left:0,behavior:'smooth'})
  }
 },900)
}
window.setInterval(nudgeHudScroll,180000)
const hasTreasuryAlert=computed(()=>ready.value||victoryGoals47(s).some(g=>g.score>=g.max)||s.chests>0||(!!s.scout&&s.scout<=now.value)||(!!s.expedition.end&&s.expedition.end<=now.value))

// Dynamic Ottoman Mehter & Siege Music State Machine
const desiredMusic=computed(()=>{
 if(intro.value||startScreen.value||!s.founded)return 'none' as const
 if(s.war?.status==='active')return s.war.board.defending?('raid' as const):('battle' as const)
  if(s.march?.sea45)return 'battle' as const
  if(s.world.raid)return 'raid' as const
 if(s.march)return 'march' as const
 return 'castle' as const
})
watch(desiredMusic,mode=>setMusicMode(mode),{immediate:true})
watch([sky,intro,startScreen,()=>s.founded],([k,i,st,f])=>setWeatherAudio(i||st||!f?null:k),{immediate:true})
// Subtle wooden click on every interactive button tap across the entire game + track active player presence
function markPlayerActivity(){
 if(!document.hidden&&s.founded&&!startScreen.value&&!intro.value){
  s.world.lastActiveAt=Date.now()
 }
}
watch(lang,()=>{infoTip.value=null})
document.addEventListener('pointerdown',markPlayerActivity,{passive:true})
document.addEventListener('keydown',markPlayerActivity,{passive:true})
document.addEventListener('click',(e)=>{
 markPlayerActivity()
 const btn=(e.target as HTMLElement|null)?.closest?.('button')
 if(btn&&!(btn as HTMLButtonElement).disabled){
  unlockAudio()
  playSfx('click')
 }
},{passive:true})
</script>

<template>
<Opening20 v-if="intro" @done="finishIntro"/>
<div v-else-if="startScreen" class="start-screen">
  <div class="start-card">
    <span class="start-eyebrow"><Crown :size="13"/> {{L('OSMANLI FETİH STRATEJİSİ','OTTOMAN CONQUEST STRATEGY')}} · v{{releaseMeta.versionName}}</span>
    <button v-if="updatedFrom" type="button" class="win-tag" style="margin:2px auto 0;cursor:pointer" @click="startScreen=false;modal='changelog';updatedFrom=''">✦ v{{releaseMeta.versionName}} {{L('Güncellemesi Yüklendi · Yenilikleri Gör','Update Installed · See Changes')}}</button>
    <h1>{{L('Türkiye Fethi','Conquest of Türkiye')}}</h1>
    <p v-if="s.founded" class="start-meta">
      <b data-no-i18n>{{s.hanlik}}</b> · {{translateText(rank.current.title)}} · {{L('İç Kale Sv.','Keep Lv.')}} {{l.keep}}/81 · {{s.owned.length}}/973 {{L('İlçe','Castles')}}
    </p>
    <p v-else class="start-meta">
      {{L('Sen dursan da rakiplerin İstanbul için mücadele ediyor! Birliğin başına geç, 81 ili birleştir ve kutlu müjdeyi tamamla!','Even when you pause, rival beyliks march for İstanbul! Take command, unite all 81 provinces, and fulfill the grand conquest!')}}
    </p>
    <p class="strategy-note">
      <Flag :size="12"/>
      <span>{{L('Saf strateji oyunu: Anadolu’yu birleştir ve en kısa sürede İstanbul’u fethet.','Pure strategy game: unite Anatolia and conquer İstanbul fastest.')}}</span>
    </p>
    <PlayGamesAccount :state="s"/>
    <div class="start-btns">
      <button type="button" class="gold start-play" @click="unlockAudio();startScreen=false;playSfx('horn')">
        <Play :size="18"/> {{s.founded?L('Oyuna Devam Et','Continue Campaign'):L('Fethe Başla','Begin Conquest')}}
      </button>
      <div class="start-sub-row">
        <button type="button" class="mint" @click="settingsOpen=true"><Settings :size="13"/> {{L('Ayarlar','Settings')}}</button>
        <button type="button" @click="intro=true"><Film :size="13"/> {{L('Açılış Filmi','Intro')}}</button>
        <button type="button" @click="toggleLang()">{{lang==='tr'?'🇬🇧 EN':'🇹🇷 TR'}}</button>
        <button v-if="s.founded" type="button" @click="newGame46">{{L('Yeni oyun','New Game')}}</button>
        <button type="button" @click="toggleSound"><component :is="soundEnabled?Volume2:VolumeX" :size="13"/> {{soundEnabled?L('Ses Açık','SFX On'):L('Ses Kapalı','Muted')}}</button>
      </div>
    </div>
  </div>
</div>
<SetupWizard23 v-else-if="!s.founded" @finish="finishSetup"/>
<div v-else class="game-viewport">
  <!-- TOP WIDE-SCREEN IMPERIAL HUD (Menü & İstanbul pinned left; rest scrolls horizontally) -->
  <header class="hud-top-bar">
    <div class="hud-pinned">
      <button class="mini-x" @click="startScreen=true">Menü</button>
      <!-- İstanbul Final Objective pinned beside Menu! -->
      <button type="button" data-tour="istanbul" class="ist-top-pill" :class="{ready:canBesiegeIstanbul}" @click="infoTip=null;openModal('istanbul')" :title="L('İstanbul’un 8 Aşamalı Büyük Fethi','8-Stage Grand Conquest of İstanbul')">
        <Crown :size="13"/> <b>İstanbul</b> <em>{{fatihDoneCount}}/8</em>
      </button>
      <button type="button" data-tour="hud-info" class="mini-x hud-toggle-btn" :class="{on:hudExpanded}" @click="toggleHudDrawer" :title="hudExpanded?L('Bilgi çubuğunu gizle','Hide info bar'):L('Bilgi & depo çubuğunu aç (30 sn)','Open info & resources bar (30s)')">
        <Info :size="13"/> {{L('Bilgi','Info')}}
      </button>
    </div>
    <div v-show="hudExpanded" ref="hudScrollRef" class="hud-scroll" @touchstart.passive="markHudTouch" @pointerdown.passive="markHudTouch" @wheel.passive="markHudTouch">
    <div class="hud-brand">
      <button type="button" class="rank-chip" @click="infoTip=null;openModal('ranks')" title="Hanlık Rütbesi ve 81 Seviye Kale Yolculuğu">
        <Award :size="14"/>
        <span><b>{{s.hanlik||rank.current.title}}</b> <em>{{throne.title}} · {{L('Sv.','Lv.')}}{{l.keep}}/81</em></span>
        <i class="xp-bar"><b :style="{width:rank.pct+'%'}"/></i>
      </button>
      <button type="button" class="conq-pill" @click="infoTip=null;capitalInfoOpen=true" title="Merkez Kale Nüfus, Garnizon ve Savunma Bilgileri">
        <Castle :size="13"/> <span data-no-i18n>{{district(s.capital||home)?.name}}</span> · {{s.owned.length}}
      </button>
      <button v-if="s.boost" type="button" class="boost-pill" @click="showInfo(L('Tarih Bonusu Aktif (+%15)','History Bonus Active (+15%)'), L('Sonraki seferde +%15 güç. Sınırda pusu olmaz, ikinci kademede risk %25 olur.','Next march: +15% power, no border ambushes and 25% second-tier risk.'), L('Bonus seferin başında otomatik uygulanır.','Applied automatically when your march begins.'))">
        <Sparkles :size="12"/> {{L('Tarih +%15','History +15%')}}
      </button>
    </div>

    <div v-if="!w" class="hud-resources">
      <button v-for="(v,i) in s.bag" :key="i" type="button" class="res-btn icon-only-res" :class="{'cap-full':v>=bagCaps[i],'res-low':v<bagCaps[i]*0.15}" :title="materialMeta[i].name+': '+Math.floor(v)+'/'+bagCaps[i]" :aria-label="materialMeta[i].name+': '+Math.floor(v)+'/'+bagCaps[i]" @click="openResourceInfo(i)">
        <component :is="materials[i]" :size="16"/>
        <i class="res-dot" :class="{full:v>=bagCaps[i],low:v<bagCaps[i]*0.15}"/>
      </button>
    </div>

    <div class="hud-actions">
      <!-- Dedicated Weather indicator pill in right HUD area -->
      <button type="button" class="weather-pill" @click="showInfo(L('Hava Durumu: ','Weather: ')+translateText(weatherInfo.name), translateText(weatherInfo.note))" :title="L('Hava Durumu: ','Weather: ')+translateText(weatherInfo.name)">
        {{weatherInfo.icon}} <span>{{translateText(weatherInfo.name)}}</span>
      </button>
      <button v-if="!w" type="button" class="icon-btn gold store-top-btn" @click="infoTip=null;openHub('shop')" :title="L('Mağaza ve Kalıcı Paketler','Store & Permanent Packs')"><ShoppingBag :size="15"/><span>{{L('Mağaza','Store')}}</span></button>
      <button v-if="!w" type="button" class="icon-btn gold ally-btn" @click="infoTip=null;realm=true" title="İttifak ve Bulut Kayıt"><UserRound :size="15"/><span>İttifak</span></button>
      <button type="button" class="icon-btn lang-hud-btn" @click="toggleLang()" title="Dil Değiştir / Switch Language"><b>{{lang==='tr'?'EN':'TR'}}</b></button>
      <button type="button" class="icon-btn" @click="infoTip=null;settingsOpen=true" aria-label="Ayarlar" title="Ses ve Bildirim Ayarları"><Settings :size="15"/></button>
      <button v-if="!w" type="button" class="icon-btn" :class="{on:modal==='help'}" @click="infoTip=null;openModal('help')" title="Butonlar ve Malzemeler Rehberi"><HelpCircle :size="15"/></button>
      <button v-if="!w" type="button" class="icon-btn" aria-label="Jenerik" @click="infoTip=null;intro=true" title="Açılış Filmi"><Film :size="15"/></button>
      <button type="button" class="icon-btn" :class="{on:motionPaused}" aria-label="Pil tasarrufu" @click="toggleMotion();tell(motionPaused?'Pil tasarrufu açık':'Hareketler açık')" title="Pil Tasarrufu"><BatteryCharging :size="15"/></button>
      <button type="button" class="icon-btn" :class="{on:musicEnabled}" @click="toggleMusic();tell(musicEnabled?'Osmanlı müziği açık':'Müzik kapalı')" aria-label="Müzik" title="Osmanlı Müziği Aç/Kapat"><Music :size="15"/></button>
      <button type="button" class="icon-btn" @click="toggleSound" aria-label="Ses" title="Ses Aç/Kapat"><component :is="soundEnabled?Volume2:VolumeX" :size="15"/></button>
      <button v-if="native" type="button" class="icon-btn" :class="{on:s.bell}" @click="bell" aria-label="Bildirimler" title="Bildirim"><Bell :size="15"/></button>
    </div>
    </div>
  </header>

  <!-- INSTANT TAP-TO-EXPLAIN INFO POPOVER -->
  <div v-if="infoTip" class="info-popover" @click="infoTip=null">
    <div class="info-pop-body">
      <strong>{{infoTip.title}}</strong>
      <p>{{infoTip.body}}</p>
      <small v-if="infoTip.extra">{{infoTip.extra}}</small>
      <button v-if="rewardAvailable91&&infoTip.resIdx!==undefined" type="button" class="gold pop-gold-btn" :disabled="!!adBusy||resAdsLeft91(RES_AD_KINDS[infoTip.resIdx])<=0" @click.stop="const rk=RES_AD_KINDS[infoTip.resIdx!];infoTip=null;reward(rk)"><Play :size="12"/> {{adBusy===RES_AD_KINDS[infoTip.resIdx]?L('Hazırlanıyor…','Loading…'):resRewardLabel91(infoTip.resIdx)}}</button>
    </div>
    <X :size="15"/>
  </div>

  <!-- LIVE FULL-BLEED WIDE-SCREEN BATTLE STAGE -->
  <SeaAmbush v-if="encounter&&!s.march?.sea45&&!s.war" v-bind="encounter" :paused="motionPaused" @close="dismissEncounter"/>
  <SeaBattle45 v-if="s.march?.sea45" :hits="navalHits" :paused="motionPaused" :battle="s.march.sea45" :target="district(s.march.id).name" :now="now" @order="seaAction45" @continue="continueSea45" @withdraw="withdrawSea45"/>
  <button v-if="w&&battleAway46" class="battle-return46" @click="battleAway46=false">Savaşa dön</button>
  <div v-if="w&&!battleAway46" class="battle-fullscreen">
    <div class="battle-topbar">
      <div class="battle-exit46">
        <button type="button" @click="leaveBattle46">← Kaleye dön</button>
        <button type="button" @click="leaveBattle46();startScreen=true">Ana menü</button>
      </div>
      <button v-if="!w.board.defending&&w.status==='active'&&!busy&&w.round>=1&&!w.volley&&w.board.soldiers.some(u=>types[u.type]?.archetype==='cannon'&&u.hp)" type="button" class="gold salvo-btn pulse-red-hint" @click="w.volley=w.round+1;playSfx('salvo');order(3)">
        <Flame :size="14"/> Topçu Salvosu (×2)
      </button>
    </div>
    <Battlefield
      :board="w.board" :ambush-loss="w.ambushLoss" :turn="turn" :play="play" :types="scaledTypes"
      :round="w.round" :wave-number="w.round" :keep-level="l.keep" :active-order="w.order"
      :used-orders="w.usedOrders" :combo-name="w.lastCombo"
      :has-artillery="playerHasCannon||(w.board.level||1)>=7"
      :has-muskets="playerHasMusket||(w.board.level||1)>=4"
      :unlocked-classes="unlockedClassCount"
      :ad-free-supports91="!!s.entitlements.noAds" :extra93="extra93" :can-double-spoils="extra93.some(Boolean)&&rewardAvailable91&&!adBusy&&!s.spoilsDoubled&&!w.board.defending"
      :order-name="w.board.defending?['Kızgın yağ',playerHasCannon?'Top ateşi':'Ok yağmuru','Sur onar','Hurûç','Karşı topçu','Tahkimat'][w.order]:(w.order===3?(w.board.soldiers.some(u=>u.hp&&types[u.type]?.archetype==='cannon')?'Topçu barajı':w.board.soldiers.some(u=>u.hp&&types[u.type]?.archetype==='musket')?'Yaylım ateşi':w.board.soldiers.some(u=>u.hp&&types[u.type]?.archetype==='sapper')?'Lağım patlat':'Mehter coşkusu'):w.order===4?(w.board.soldiers.some(u=>u.hp&&types[u.type]?.archetype==='cavalry')?'Hilal baskını':'Kuşatma kıskacı'):w.order===6?L('Normal saldırı','Normal attack'):w.order===5?L('Takviye','Reserves'):orders[w.order])"
      :status="w.status" :target-title="district(w.id).name"
      :commander="activeCommander.title"
      :animating="busy" :busy="busy"
      @naval-support="queueSeaSupport46" @done="endAnimation" @standard="flag" @order="order" @dismiss="dismiss" @double-spoils="reward('double')"
    />
  </div>

  <!-- WIDE-SCREEN FULL-VIEWPORT WORLD CANVAS (NO BOTTOM NAVIGATION!) -->
  <div v-else class="world-stage" :class="{'scene-covered':!!s.march?.sea45||!!encounter,'single-coach':!!coachStep&&!tourOpen}" :aria-hidden="s.march?.sea45||encounter?true:undefined">
    <!-- IN-GAME SIDE LAUNCHERS (LEFT EDGE) -->
    <aside class="edge-dock left" @click.capture="leaveDockPanel">
      <button type="button" data-tour="map" :aria-label="stageView==='castle'?L('Harita','Map'):L('Kale','Castle')" class="dock-tile primary" @click="infoTip=null;switchStage(stageView==='castle'?'map':'castle')" title="Kale görünümü ile Türkiye haritası arasında geçiş yap">
        <component :is="stageView==='castle'?Atlas:Castle" :size="22"/>
        <span>{{stageView==='castle'?'Harita':'Kale'}}</span>
      </button>
      <button type="button" data-tour="targets" class="dock-tile" :class="{active:modal==='targets'}" :disabled="(!!s.march&&(!s.entitlements.secondArmy||!!s.march2))||!!s.war" @click="infoTip=null;pickRegion(0);switchStage('map');openModal('targets')" :title="s.march?'Ordu seferde':'Sınırındaki düşman kalelerine sefer başlat'">
        <Swords :size="22"/>
        <span>Sefer</span>
        <em>{{s.march?(s.entitlements.secondArmy&&!s.march2?'2. Ordu':'Yolda'):front.length+' hedef'}}</em>
      </button>
      <button type="button" data-tour="army" class="dock-tile" :class="{active:modal==='army'}" @click="infoTip=null;openModal('army')" title="Kışlada birlik eğit ve ordunu yönet">
        <Shield :size="22"/>
        <span>Kışla</span>
        <em>{{army}}/{{capacity}} {{armyScale.pluralLabel}}</em>
      </button>
      <button v-if="s.owned.some(id=>coast46.has(id))" type="button" data-tour="harbor" class="dock-tile" :class="{active:harborOpen46}" @click="infoTip=null;harborOpen46=true" title="Liman, Filo Tamiri ve Savaş Gemileri">
        <Anchor :size="20"/>
        <span>Liman</span>
        <em>{{myFleet.count}} gemi{{myFleet.isDamaged?' ⚠':''}}</em>
      </button>
    </aside>

    <!-- CENTER STAGE: NON-OVERLAPPING TOP STATUS STRIP + FULL-BLEED CANVAS -->
    <div class="stage-main">
      <div v-if="s.world.raid||s.uprising.active.length||s.march||s.march2||s.envoyTrip||s.jobs.length" class="top-alerts">
        <button v-if="s.world.raid" class="alert-pill raid" @click="repel(true)">
          <Shield :size="14"/> {{district(s.world.raid.id).name}} · {{left(s.world.raid.end)}} · {{L('Savun →','Defend →')}}
        </button>
        <button v-for="up in s.uprising.active" :key="'up_'+up.seq" class="alert-pill uprising-pill" @click="focusUprising(up.districtIds[0])">
          <Flame :size="14"/> {{up.seq}}/{{UPRISING_REQUIRED_COUNT}} · {{up.name}} →
        </button>
        <div v-if="s.march" class="alert-pill march" :class="{compact:expandedAlertKey!=='march1'}" @click="expandedAlertKey!=='march1'&&toggleAlertKey('march1')">
          <Flag :size="14"/>
          <template v-if="expandedAlertKey==='march1'">
            <b>{{district(s.march.id).name}}</b> · {{left(s.march.end)}}
            <button v-if="s.march.queue95&&s.march.end<=now&&!s.march.sea45" class="gold" :disabled="!!s.war||!!s.march?.sea45||!!adBusy" @click.stop="launchWaiting95(s.march)">{{L('Kuşat','Siege')}}</button>
            <button v-if="rewardAvailable91&&!s.entitlements.instantAttack&&s.march.end>now&&!s.march.sea45" class="gold" :disabled="!!adBusy" @click.stop="reward('march')"><Play :size="13"/> {{s.travelCredits93?L('Ücretsiz','Free'):rewardVerb91}} · {{L('Hemen ulaş','Arrive')}}</button>
            <button type="button" class="mini-x" :disabled="!!adBusy" @click.stop="recall(false)">{{L('Geri Çağır','Recall')}}</button>
            <button type="button" class="mini-x" @click.stop="expandedAlertKey=''"><X :size="11"/></button>
          </template>
          <span v-else class="dot-tag">{{sailing45?'⚓':'⚔'}}</span>
        </div>
        <div v-if="s.march2" class="alert-pill march" :class="{compact:expandedAlertKey!=='march2'}" @click="expandedAlertKey!=='march2'&&toggleAlertKey('march2')">
          <Flag :size="14"/>
          <template v-if="expandedAlertKey==='march2'">
            <b>2. → {{district(s.march2.id).name}}</b> · {{left(s.march2.end)}}
            <button v-if="s.march2.queue95&&s.march2.end<=now&&!s.march2.sea45" class="gold" :disabled="!!s.war||!!s.march?.sea45||!!adBusy" @click.stop="launchWaiting95(s.march2)">{{L('Kuşat','Siege')}}</button>
            <button v-if="rewardAvailable91&&!s.entitlements.instantAttack&&s.march2.end>now&&!s.march2.sea45&&!s.march?.sea45" class="gold" :disabled="!!adBusy" @click.stop="reward('march','second')">{{s.travelCredits93?L('Ücretsiz','Free'):rewardVerb91}} · {{L('Hemen ulaş','Arrive')}}</button>
            <button type="button" class="mini-x" :disabled="!!adBusy" @click.stop="recall(true)">{{L('Geri Çağır','Recall')}}</button>
            <button type="button" class="mini-x" @click.stop="expandedAlertKey=''"><X :size="11"/></button>
          </template>
          <span v-else class="dot-tag">2</span>
        </div>
        <div v-if="s.envoyTrip" class="alert-pill job-pill" :class="{compact:expandedAlertKey!=='envoy'}" @click="toggleAlertKey('envoy')">
          <ScrollText :size="13"/>
          <template v-if="expandedAlertKey==='envoy'">
            <span>{{district(s.envoyTrip.id).name}} · {{left(s.envoyTrip.end)}}</span>
          </template>
        </div>
        <div v-for="j in s.jobs" :key="j.site" class="alert-pill job-pill" :class="{compact:expandedAlertKey!=='job_'+j.site}" @click="expandedAlertKey==='job_'+j.site?openBuilding(j.site):toggleAlertKey('job_'+j.site)">
          <Hammer :size="13"/>
          <template v-if="expandedAlertKey==='job_'+j.site">
            <span>{{translateText(sites[j.site][0])}} · {{left(j.end)}}</span>
          </template>
        </div>
      </div>

      <!-- MAIN FULL-SCREEN CANVAS: CASTLE DIORAMA OR TURKEY ATLAS -->
      <div v-if="stageView==='castle'" class="canvas-center">
        <CastleScene
          :occluded="overlayActive"
          :cache-ready="now>=s.cache" @discover="discover"
          :ship46="s.ship46" :port46="coast46.has(s.capital)?(s.ports46[s.capital]?.level||0):0" :level="l.keep" :flag43="s.flag43" :levels="l" :population="population"
          interactive :selected="site" :workers="workers"
          :locked="lockedSites"
          :occupied="s.jobs.length" :jobs="jobs" :stock="stock"
          @select="openBuilding" @collect="collect"
        />
      </div>
      <div v-else class="canvas-center map-fill">
        <GpuFxCanvas v-if="skyFxMode!=='none'" class="mapSky43" :mode="skyFxMode" :paused="overlayActive" :intensity="0.82"/>
        <Atlas20
          :paused="overlayActive"
          :owned="s.owned" :front="frontIds" :envoys="s.envoys" :envoy-trip-id="s.envoyTrip?.id||0" :envoy-trip-from="s.envoyTrip?.from||0" :envoy-trip-progress="envoyProgress" :envoy-trip-phase="envoyState.phase" :lands="s.world.lands"
          :uprising-ids="uprisingIds"
          :capital="s.capital||home"
          :halic-active="!!s.fatih.halic"
          :march2="march2Draw"
          :focus="focus" :raid="s.world.raid?.id" :target="s.march?.id||target||bounty" :selected-id="mapCardId"
          :troop-count="total(s.march?.troops||[])" :unit-label="L(armyScale.pluralLabel,armyScale.pluralLabelEn)" :ambushed="!!s.march?.ambushed&&(!!s.march?.seaRoute45||(s.march?.ambushLoss||0)>0)" :fleet-count="s.march?.seaRoute45?marchShips(s.march).length:s.fleet70.length" :fleet-hp="marchHullPct(s.march)" :harbors="activePorts46" :ship-kind="s.march?.ship46||0" :sea="sailing45" :from="s.march?.from" :progress="marchProgress45"
          @choose="pickRegion" @pick="pick"
        />
        <!-- INLINE MAP CLICK ACTION CARD (ATTACK / ENVOY / TOO FAR / OWNED) -->
        <div v-if="mapCardInfo" class="map-action-card">
          <div class="mac-head">
            <div>
              <b data-no-i18n>{{mapCardInfo.name}} <small>{{mapCardInfo.provName}}</small></b>
              <span>{{mapCardInfo.isOwned?L('Hanlığımıza Ait','Ours'):mapCardInfo.activeUprising?('🔥 '+mapCardInfo.activeUprising.name+' ('+L('İsyan','Uprising')+' '+mapCardInfo.activeUprising.seq+'/'+UPRISING_REQUIRED_COUNT+')'):mapCardInfo.rival?(mapCardInfo.rival.name+' '+L('Beyliği','Beylik')):L('Bağımsız Kale','Independent')}} · {{mapCardInfo.km}} km{{mapCardInfo.isIsland?L(' · 🏝 Ada (Yalnızca Deniz)',' · 🏝 Island (Sea Only)'):''}}</span>
              <div v-if="mapCardInfo.isFront&&!mapCardInfo.isOwned&&!mapCardInfo.activeUprising" class="mac-envoy-tag" :class="{sent:mapCardInfo.hasEnvoy,busy:mapCardInfo.envoyBusy}">
                {{mapCardInfo.hasEnvoy?L('▲ Elçi Gönderildi · Kuşatmaya Hazır'+(envoyLeftText(mapCardInfo.id)?' ('+envoyLeftText(mapCardInfo.id)+')':''),'▲ Envoy Sent · Ready for Siege'+(envoyLeftText(mapCardInfo.id)?' ('+envoyLeftText(mapCardInfo.id)+')':'')):mapCardInfo.envoyBusy?L('📜 Elçi Yolda · Görüşme Bekleniyor','📜 Envoy En Route · Awaiting Talks'):L('△ Elçi Gönderilecek Kale ('+activeEnvoyIds.length+'/'+MAX_ACTIVE_ENVOYS+')','△ Envoy Required ('+activeEnvoyIds.length+'/'+MAX_ACTIVE_ENVOYS+')')}}
              </div>
              <div v-if="mapCardInfo.keepGate?.locked" class="mac-envoy-tag" style="color:#ffb3a1;border-color:rgba(255,130,100,.5)">
                🔒 {{L('İç Kale Sv. '+mapCardInfo.keepGate.requiredKeep+' gerekli (Mevcut '+l.keep+') · İlçeleri alabilirsin','Keep Lv. '+mapCardInfo.keepGate.requiredKeep+' required (Now '+l.keep+') · Sub-districts open')}}
              </div>
              <div v-else-if="mapCardInfo.keepGate?.bonusPct" class="mac-envoy-tag" style="color:#ffd982;border-color:rgba(255,204,102,.45)">
                ⚠ {{L('Aşırı fetih direnci +%' + mapCardInfo.keepGate.bonusPct + ' ('+mapCardInfo.keepGate.conquered+'/'+mapCardInfo.keepGate.maxProvs+')','Overextension defense +' + mapCardInfo.keepGate.bonusPct + '% ('+mapCardInfo.keepGate.conquered+'/'+mapCardInfo.keepGate.maxProvs+')')}}
              </div>
              <div v-if="mapCardInfo.rivalTitles?.badges?.length" class="mac-titles">
                <em v-for="b in mapCardInfo.rivalTitles.badges" :key="b" :class="{crown:b==='İstanbul Fatihi'}">{{b==='İstanbul Fatihi'?'👑 ':''}}{{b}}</em>
              </div>
            </div>
            <button type="button" class="win-x" @click="mapCardId=0"><X :size="14"/></button>
          </div>
          <p v-if="mapCardInfo.farMsg" class="mac-far"><AlertTriangle :size="14"/> {{mapCardInfo.farMsg}}</p>
          <div class="mac-btns">
            <template v-if="mapCardInfo.isOwned">
              <button class="mint" @click="mapCardId=0;capitalInfoOpen=true"><Castle :size="14"/> {{L('Kale Bilgisi','Castle Info')}}</button>
              <button v-if="mapCardInfo.isCoast" class="gold" @click="mapCardId=0;harborOpen46=true"><Anchor :size="14"/> {{L('Liman & Filo','Harbor & Fleet')}}</button>
              <button v-if="mapCardInfo.isProvCenter&&!mapCardInfo.isCurrentCapital" class="gold" :disabled="!mapCardInfo.canMoveCapitalHere" @click="requestMoveCapital(mapCardInfo.id);mapCardId=0"><Crown :size="14"/> {{mapCardInfo.capMoveLabel}}</button>
            </template>
            <template v-else-if="mapCardInfo.isFront">
              <button v-if="mapCardInfo.keepGate?.locked" class="gold" @click="mapCardId=0;site='keep';openModal('build')">
                <Lock :size="14"/> {{L('İç Kale Sv. '+mapCardInfo.keepGate.requiredKeep+' Yükselt','Upgrade Keep Lv. '+mapCardInfo.keepGate.requiredKeep)}}
              </button>
              <button v-else-if="!mapCardInfo.hasEnvoy" class="mint" :disabled="!!s.envoyTrip||envoyLimitReached" @click="sendEnvoy(mapCardInfo.id);mapCardId=0">
                <ScrollText :size="14"/> {{mapCardInfo.envoyBusy?L('Elçi Görüşmede…','Envoy in Talks…'):envoyLimitReached?L('Elçi Sınırı (5/5)','Envoy Limit (5/5)'):L('Elçi Gönder','Send Envoy')}}
              </button>
              <template v-else>
                <button v-if="activeBuyoutFor(mapCardInfo.id)" class="gold" @click="openActiveBuyout(mapCardInfo.id)">
                  <Coins :size="14"/> {{activeBuyoutFor(mapCardInfo.id)!.goldOffer}} {{L('Altın Teklifi','Gold Offer')}} · {{left(activeBuyoutFor(mapCardInfo.id)!.expiresAt)}}
                </button>
                <button v-if="!mapCardInfo.isIsland" class="gold" @click="attack(mapCardInfo.id,false)">
                  <Swords :size="14"/> {{s.entitlements.instantAttack?L('Anında Kuşat ⚡','Instant Siege ⚡'):L('Kuşat','Besiege')+' · '+clock(route(mapCardInfo.id).sec)}}
                </button>
                <button v-if="mapCardInfo.isCoast||mapCardInfo.isIsland" class="mint" @click="attack(mapCardInfo.id,true)">
                  <Ship :size="14"/> {{L('Denizden Kuşat','Naval Siege')}}
                </button>
              </template>
            </template>
          </div>
        </div>
      </div>
      <!-- MARCH-TIME COLLAPSIBLE STORE PROMO BANNER (slides cleanly toward right Store pill) -->
      <div v-if="stageView==='map'&&(s.march||s.march2)&&!w&&!s.march?.sea45&&unownedPackages.length" class="march-promo-wrap" :class="{closed:!promoOpen}">
        <div v-show="promoOpen" class="march-promo-bar">
          <span class="mp-label"><ShoppingBag :size="13"/> <b>{{L('Sefer Paketleri','Campaign Packs')}}</b></span>
          <div class="mp-items">
            <button v-for="pkg in unownedPackages" :key="pkg.sku" type="button" class="mp-chip" @click="openHub('shop')">
              <b>{{translateText(pkg.badge)}}</b>
              <small>{{pkg.priceUsd}}</small>
            </button>
          </div>
          <button type="button" class="gold mp-cta" @click="openHub('shop')">{{L('Mağaza →','Store →')}}</button>
        </div>
        <button type="button" class="gold mp-toggle-pill" @click="togglePromoBar" :aria-label="L('Mağaza paketlerini aç/kapat','Toggle store packs')">
          <ShoppingBag :size="14"/> <span>{{L('Mağaza','Store')}}</span>
        </button>
      </div>
    </div>

    <!-- IN-GAME SIDE LAUNCHERS (RIGHT EDGE — SHARED/COMPETITIVE ITEMS GROUPED IN MEYDAN!) -->
    <aside class="edge-dock right" @click.capture="leaveDockPanel">
      <button type="button" data-tour="meydan" class="dock-tile meydan-tile" :class="{active:hubOpen}" @click="openHub('ranks')" title="Sıralamalar, 7 Bölge Fatihi, Savaş Kayıtları, Rakipler ve Mağaza">
        <Trophy :size="22"/>
        <span>Meydan</span>
        <em>Sıra · Mağaza</em>
      </button>
      <button type="button" data-tour="quiz" :disabled="!!s.march||s.boost" class="dock-tile" :class="{active:modal==='quiz',boosted:s.boost}" @click="infoTip=null;openModal('quiz')" :title="L('Tarih bonusu · +%15 güç ve daha düşük pusu riski','History bonus · +15% power and lower ambush risk')">
        <ScrollText :size="22"/>
        <span>Tarih</span>
        <em>{{s.boost?'+%15':quizCorrectCount+'/'+QUIZ_BANK_SIZE}}</em>
      </button>
      <button type="button" data-tour="treasury" class="dock-tile" :class="{active:modal==='treasury'}" @click="infoTip=null;openModal('treasury')" title="Sandıklar, izci keşfi ve günlük görevler">
        <Gift :size="22"/>
        <span>Hazine</span>
        <i v-if="hasTreasuryAlert" class="dot"/>
      </button>
      <button type="button" data-tour="divan" class="dock-tile" :class="{active:modal==='divan'}" @click="infoTip=null;openModal('divan')" title="Fermanlar, madalyalar ve sistem ayarları">
        <Landmark :size="22"/>
        <span>Divan</span>
        <em>Ferman</em>
      </button>
    </aside>

    <!-- 1. FIXED-SIZE BUILDING UPGRADE WINDOW WITH PURPOSE, HOURLY INCOME & NEXT-LEVEL GAIN -->
    <div v-if="modal==='build'" class="win-backdrop stage-panel" @click.self="modal=''">
      <div class="game-win wide-win build-win-fixed">
        <div class="win-head">
          <h3><Hammer :size="17"/> {{sites[site][0]}} · Sv. {{l[site]}} / 81</h3>
          <span class="win-tag">{{sites[site][1]}}</span>
          <button type="button" class="win-x" @click="modal=''"><X :size="16"/></button>
        </div>
        <div v-if="!panelGuideHidden.build" class="win-guide-strip">
          <span><Sparkles :size="12"/> {{L(panelGuideText.build[0],panelGuideText.build[1])}}</span>
          <button type="button" class="wg-x" @click="hidePanelGuide('build')"><X :size="12"/></button>
        </div>
        <div v-if="nextBuildSuggestion" class="build-suggest-bar">
          <span><Hammer :size="12"/> {{nextBuildSuggestion.text}}</span>
          <button v-if="nextBuildSuggestion.action==='targets'" type="button" class="mint" @click="modal='';pickRegion(0);switchStage('map');modal='targets'">{{L('Sefer Aç →','Open Map →')}}</button>
          <button v-else-if="site!==nextBuildSuggestion.siteId" type="button" class="gold" @click="site=nextBuildSuggestion.siteId">{{L('Seç →','Select →')}}</button>
        </div>
        <div class="build-split">
          <div class="build-list" data-tour="build-list">
            <button v-for="(x,id) in sites" :key="id" :class="{on:site===id,locked:lockedSites[id]}" @click="site=String(id)">
              <span>{{translateText(x[0])}}</span>
              <b v-if="lockedSites[id]"><Lock :size="11"/> Sv.{{siteMinKeep[id]}}</b>
              <b v-else>Sv.{{l[id]}}</b>
            </button>
          </div>
          <div class="build-detail">
            <div class="bld-info-card">
              <div v-for="bar in buildingDetailBars(site)" :key="bar.label" class="level98" :class="bar.tone || ''">
                <span>{{bar.label}} {{bar.cur}}{{bar.unit}} <b v-if="l[site]<81 && bar.next>bar.cur">+{{bar.next-bar.cur}}{{bar.unit}}</b> · Max {{bar.max}}{{bar.unit}}</span>
                <div><i :style="{width:Math.min(100,100*bar.next/Math.max(1,bar.max))+'%'}"/><i :style="{width:Math.min(100,100*bar.cur/Math.max(1,bar.max))+'%'}"/></div>
              </div>
            </div>
            <small v-if="s.stored42[site]">Önceki Sv. {{s.stored42[site]}} korundu. İç kale yükseldikçe ücretsiz açılır.</small>
            <div class="win-meta compact">
              <span><Clock3 :size="13"/> {{spanTime(duration)}}</span>
              <span><Hammer :size="13"/> {{Math.max(0,workers-s.jobs.length)}}/{{workers}} {{L('işçi','workers')}}</span>
            </div>
            <div v-if="site==='keep'&&keepLaggingBuildings.length" class="keep-req-strip">
              <small><b>⚠ {{L('İç Kale için tüm açık yapılar en az Sv. '+keepMinMaterialLevel+' olmalı (maks. 2 sv. fark):','All unlocked buildings must reach Lv. '+keepMinMaterialLevel+' (max 2-lv gap):')}}</b></small>
              <div class="keep-req-chips">
                <button v-for="b in keepLaggingBuildings" :key="b.id" type="button" class="kr-chip" @click="site=b.id">
                  {{translateText(b.name)}} <b>{{b.cur}}/{{b.req}}</b> →
                </button>
              </div>
            </div>
            <div class="cost-bars98">
              <div v-for="(v,i) in price" :key="i" class="cost-bar-item" :class="{poor:v>s.bag[i],ok:v<=s.bag[i]}">
                <span><component :is="materials[i]" :size="12"/> {{materialMeta[i].name.split(' ')[0]}} <b>{{Math.floor(s.bag[i])}}/{{v}}</b></span>
                <div><i :style="{width:Math.min(100,100*s.bag[i]/Math.max(1,v))+'%'}"/></div>
              </div>
            </div>
            <div class="win-foot">
              <button v-if="rewardAvailable91&&s.jobs.some(j=>j.site===site&&j.end-now>=45000&&buildSpeedAdsUsed(j)<BUILD_SPEED_AD_MAX)" class="mint full" :disabled="!!adBusy||buildSpeedDailyUsed(site)>=BUILD_SPEED_AD_MAX" @click="reward('speed',site)"><Play :size="14"/> <template v-if="buildSpeedDailyUsed(site)>=BUILD_SPEED_AD_MAX">{{L('Ortak günlük hak doldu','Shared daily limit reached')}} ({{BUILD_SPEED_AD_MAX}}/{{BUILD_SPEED_AD_MAX}})</template><template v-else>{{s.speedCredits93?L('Ücretsiz','Free'):rewardVerb91}} · {{L('İnşaat süresi −%10','Build time −10%')}} ({{L('Bugün ortak','Today shared')}} {{buildSpeedDailyUsed(site)}}/{{BUILD_SPEED_AD_MAX}})</template></button>
              <button class="gold full" data-tour="build-upgrade" :disabled="!!blocked" @click="build">{{jobs[site]||blocked||(l[site]?L('Yükselt','Upgrade'):L('İnşa Et','Build'))}}</button>
              <div class="ad-inline-row">
                <template v-for="(v,i) in price" :key="'rad_'+i">
                  <button v-if="rewardAvailable91&&v>s.bag[i]" class="gold" :disabled="!!adBusy||resAdsLeft91(RES_AD_KINDS[i])<=0" @click="reward(RES_AD_KINDS[i])">
                    <component :is="materials[i]" :size="13"/> {{adBusy===RES_AD_KINDS[i]?'…':resRewardLabel91(i)}}
                  </button>
                </template>
                <button v-if="rewardAvailable91&&workers<5&&s.adWorkers<maxAdWorkers" class="mint" :disabled="!!adBusy" @click="reward('helper')">
                  <Play :size="13"/> +1 İşçi ({{workers}}/5)
                </button>
                <button v-if="site==='keep'&&nextProvince" class="mint" @click="pickRegion(nextProvince.id);switchStage('map');modal='targets'">
                  <Flag :size="13"/> {{nextProvince.name}} ({{nextProvince.have}}/{{nextProvince.ids.length}})
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 2. KIŞLA (BARRACKS & PROGRESSIVE UNIT UNLOCKS) WINDOW -->
    <div v-if="modal==='army'" class="win-backdrop stage-panel" @click.self="autoMenuOpen=false;modal=''" @keydown.escape="autoMenuOpen?(autoMenuOpen=false):(modal='')">
      <div class="game-win wide-win full-win army-win">
        <div v-if="autoMenuOpen" class="auto44-away" @click="autoMenuOpen=false"></div>
        <div class="win-head">
          <h3><Swords :size="17"/> {{L('Kışla','Barracks')}} {{L('Sv.','Lv.')}} {{l.keep}} · {{army}}/{{capacity}} {{translateText(armyScale.unitLabel)}} ({{formatMen(totalMenInCastle)}} {{L('nefer','troops')}})</h3>
          <span class="win-tag">Güç +%{{power+(s.boost?15:0)}}{{s.boost?' (✦ Tarih +%15)':''}} · Kritik %{{rank.current.critBonus}} · Zırh %{{armor}}</span>
          <button type="button" class="win-x" @click="autoMenuOpen=false;modal=''"><X :size="16"/></button>
        </div>
        <div v-if="!panelGuideHidden.army" class="win-guide-strip">
          <span><Sparkles :size="12"/> {{L(panelGuideText.army[0],panelGuideText.army[1])}}</span>
          <button type="button" class="wg-x" @click="hidePanelGuide('army')"><X :size="12"/></button>
        </div>
        <Army20
          :types="scaledTypes" :troops="s.troops" :reserve="s.reserve42" @rotate="rotateTroop"
          :unlocked="unlockedUnits"
          :unit-caps="unitCaps98"
          :deployed-counts="deployedByType98"
          :capacity="Math.max(0,capacity-deployedCount91)"
          :bag="s.bag" :power="power+(s.boost?15:0)" :keep-level="l.keep"
          :commander-id="s.commander" :faster="edict===2" :instant-train="!!s.entitlements.instantTrain" :drill="boost43(2)"
          :training="s.training" :now="now" :auto-unit="s.auto44?s.autoUnit44:-1"
          @train="train" @commander="selectCommander"
        />
        <div class="win-foot row-foot army-foot">
          <div class="auto44-bar" data-tour="autotrain" :class="{on:s.auto44,open:autoMenuOpen}">
            <button type="button" class="auto44" :class="{on:s.auto44}" :aria-pressed="s.auto44" @click="toggleAutoTrain">
              <Users :size="14"/> {{L('Oto','Auto')}}: {{s.auto44?L('Açık','On'):L('Kapalı','Off')}}{{s.auto44&&!unlockedUnits[s.autoUnit44]?' 🔒':''}}
            </button>
            <button
              id="auto-unit-trigger"
              type="button"
              class="auto44-pick"
              :class="{open:autoMenuOpen}"
              :aria-expanded="autoMenuOpen"
              aria-controls="auto-unit-panel"
              @click="toggleAutoMenu"
            >
              <span class="auto44-dot" :style="{background:`linear-gradient(135deg,${selectedAutoUnit.colors[1]},${selectedAutoUnit.colors[0]})`}"></span>
              <span class="auto44-pick-name">{{translateText(selectedAutoUnit.name)}}</span>
              <small class="auto44-pick-cost">{{selectedAutoUnit.cost}}🪙</small>
              <ChevronRight :size="14" class="auto44-chev" :class="{open:autoMenuOpen}"/>
            </button>

            <div v-if="autoMenuOpen" id="auto-unit-panel" class="auto44-pop">
              <div class="auto44-pop-head">
                <span><Sparkles :size="12"/> {{L('Otomatik Üretilecek Birlik','Auto-Train Troop Class')}}</span>
                <button type="button" class="auto44-pop-x" :aria-label="L('Kapat','Close')" @click="autoMenuOpen=false"><X :size="13"/></button>
              </div>
              <div class="auto44-list">
                <button
                  v-for="u in types"
                  :key="u.id"
                  type="button"
                  class="auto44-opt"
                  :class="{active:s.autoUnit44===u.id,locked:!unlockedUnits[u.id]}"
                  :disabled="!unlockedUnits[u.id]"
                  @click="selectAutoUnit(u.id)"
                >
                  <span class="auto44-crest" :style="{background:`linear-gradient(145deg,${u.colors[1]},${u.colors[0]})`}">
                    <Lock v-if="!unlockedUnits[u.id]" :size="11"/>
                    <Check v-else-if="s.autoUnit44===u.id" :size="12"/>
                    <Swords v-else :size="11"/>
                  </span>
                  <span class="auto44-info">
                    <b>{{translateText(u.name)}}</b>
                    <small>{{translateText(u.role)}}</small>
                  </span>
                  <span v-if="unlockedUnits[u.id]" class="auto44-meta">
                    <span class="auto44-res">
                      <Coins :size="10"/>{{u.cost}}
                      <Wheat :size="10"/>{{u.food}}
                      <Clock3 :size="10"/>{{s.entitlements.instantTrain?'0s':Math.ceil(u.sec*(edict===2?.65:1)*(1-boost43(2)))+'s'}}
                    </span>
                    <em v-if="s.autoUnit44===u.id&&s.auto44" class="auto44-on-tag">⚡ {{L('Aktif','Active')}}</em>
                  </span>
                  <span v-else class="auto44-lock-tag"><Lock :size="10"/> {{translateText(u.unlockLabel)}}</span>
                </button>
              </div>
              <div class="auto44-pop-note">
                {{L('Yer açılıp altın ve erzak yettiğinde otomatik eğitime girer.','Automatically queues when garrison space opens and resources allow.')}}
              </div>
            </div>
          </div>
          <button v-if="rewardAvailable91" type="button" class="gold" :disabled="!!adBusy||goldAdsLeft91<=0" @click="reward('gold')"><Coins :size="14"/> {{adBusy==='gold'?'Hazırlanıyor…':goldRewardLabel91}}</button>
          <button type="button" class="mint" :disabled="s.boost||!!s.march" @click="openModal('quiz')"><ScrollText :size="14"/> {{s.boost?'✦ Tarih +%15 Aktif':'Tarih · +%15'}}</button>
          <button type="button" class="gold" :disabled="(!!s.march&&(!s.entitlements.secondArmy||!!s.march2))||!!s.war" @click="switchStage('map');modal='targets'"><Swords :size="14"/> {{s.march?(s.entitlements.secondArmy&&!s.march2?'2. Sefer Hedefi →':'Ordu Seferde…'):'Sefer Hedefi Seç →'}}</button>
        </div>
      </div>
    </div>

    <!-- 3. SEFER HEDEFLERİ (SIEGE TARGETS) WINDOW -->
    <div v-if="modal==='targets'" class="win-backdrop stage-panel" @click.self="modal=''">
      <div class="game-win wide-win">
        <div class="win-head">
          <h3><Flag :size="18"/> {{plan.closed?plan.first.name+" · "+plan.first.have+"/"+plan.first.ids.length:L("Sefer","Campaign")}} · {{front.length}} {{L("hedef","targets")}}</h3>
          <span class="win-tag" :class="{poor:envoyLimitReached}">📜 {{L(`Elçi: ${activeEnvoyIds.length}/${MAX_ACTIVE_ENVOYS} · 24 sa`,`Envoys: ${activeEnvoyIds.length}/${MAX_ACTIVE_ENVOYS} · 24h`)}}</span>
          <button type="button" class="win-x" @click="modal=''"><X :size="18"/></button>
        </div>
        <div v-if="!panelGuideHidden.targets" class="win-guide-strip">
          <span><Sparkles :size="12"/> {{L(panelGuideText.targets[0],panelGuideText.targets[1])}}</span>
          <button type="button" class="wg-x" @click="hidePanelGuide('targets')"><X :size="12"/></button>
        </div>
        <div class="win-rail">
          <button :class="{on:targetTab93==='ready'}" @click="targetTab93='ready'">📜 {{L('Elçi ulaşanlar','Ready')}} ({{ready93.length}})</button>
          <button :class="{on:targetTab93==='road'}" @click="targetTab93='road'">🐎 {{L('Yolda','En route')}} ({{road93.length}}) {{s.envoyTrip?left(s.envoyTrip.end):''}}</button>
          <button :class="{on:targetTab93==='all'}" @click="targetTab93='all'">{{L('Tüm hedefler','All targets')}} ({{inRegion93.length}})</button>
          <button v-for="r in revolts93" :key="'r'+r.id" style="background:#812b25;color:white" @click="attack(r.id,isSeaOnly(r.id))">⚔ {{L('İsyan','Uprising')}} · <span data-no-i18n>{{r.name}}</span></button>
        </div>
        <div class="win-rail">
          <button :class="{on:!focus}" @click="pickRegion(0)">{{L('Tüm iller','All provinces')}}</button>
          <button v-for="p in borderProvincesSorted" :key="p.id" :class="{on:focus===p.id}" @click="pickRegion(p.id)">
            <span data-no-i18n>{{p.name}}</span> {{p.have}}/{{p.ids.length}}
          </button>
        </div>
        <small v-if="!options.length&&front.length">{{targetTab93==='road'?L('Bu bölgede yolda elçi yok.','No envoy en route in this region.'):L('Bu bölgede hazır kale yok.','No ready castle in this region.')}} <button class="mint" @click="pickRegion(0);targetTab93='all'">{{L('Tüm illeri göster','Show all provinces')}}</button></small>
        <small v-if="envoyLimitReached" class="poor">
          ⚠ {{L(`En fazla ${MAX_ACTIVE_ENVOYS} ilçeye aynı anda elçi gönderilebilir (5/5). Yeni elçi için mevcut hedeflerden birini fethet veya 24 saatlik sürenin dolmasını bekle.`,`At most ${MAX_ACTIVE_ENVOYS} districts can hold active envoys at once (5/5). Conquer one of your targets or wait for a 24h mandate to expire.`)}}
        </small>
        <button v-if="!front.length&&plan.completed===80&&!canBesiegeIstanbul" class="gold" @click="modal='istanbul'">{{L('İstanbul hazırlıkları','İstanbul prep')}} · {{fatihDoneCount}}/8</button>
        <small v-else-if="!front.length">{{L('Bütün kaleler sende.','All castles belong to you.')}}</small>
        <div class="target-cards">
          <article v-for="d in choices" :key="d.id" class="t-card">
            <svg viewBox="-210 -335 420 365"><Stronghold :level="difficulty(d.id)" :health="1" :left="true" :right="true"/></svg>
            <div class="t-info">
              <b data-no-i18n>{{d.name}} <small>{{province(d.province_id)}}</small></b>
              <span :title="L('İl zorluğu · ','Difficulty · ')+stars46(d.province_id)+'/10'">★ {{stars46(d.province_id)}}/10 · {{translateText(fronts[theater(d.id)][0])}} · {{L('Sv.','Lv.')}} {{difficulty(d.id)}} · {{castle(d.id).keep}} {{L('can','HP')}}</span>
              <span v-if="castle(d.id).keepGateLocked" class="poor"><Lock :size="12"/> {{L('İç Kale Sv. '+castle(d.id).keepGateReq+' gerekli · İl sınırı doldu','Keep Lv. '+castle(d.id).keepGateReq+' required · Province cap reached')}}</span>
              <span v-else-if="castle(d.id).keepGapPct>0" class="poor">⚠ {{L('Aşırı fetih direnci +%' + castle(d.id).keepGapPct,'Overextension defense +' + castle(d.id).keepGapPct + '%')}}</span>
              <span v-if="castle(d.id).subLeft>0" class="poor">{{L('İlçe desteği','Sub-district support')}} +{{Math.round(100*castle(d.id).subLeft/Math.max(1,provinceSubTotal(d.id)))}}%</span>
              <span v-else-if="castle(d.id).ringMult>1.05" class="poor">{{L('Marmara/İstanbul Direnci','Marmara/İstanbul Resistance')}} ×{{castle(d.id).ringMult}} ({{L('Harita','Map')}} %{{Math.round(conquestPct*100)}})</span>
              <span v-else-if="d.province_id===34&&provinceCenterSet.has(d.id)&&!canBesiegeIstanbul" class="poor"><Lock :size="12"/> {{L('İstanbul Hazırlığı Gerekli','İstanbul Prep Required')}} ({{fatihDoneCount}}/8)</span>
              <span v-else-if="enemies.has(d.id)" :style="{color:factions[enemies.get(d.id)!].color}">{{rivalDisplayName(enemies.get(d.id)!)}}</span>
              <span v-if="s.envoys.includes(d.id)&&!uprisingIds.includes(d.id)&&envoyLeftText(d.id)" style="color:#8cf0c8;font-weight:700">⏳ {{L('Elçi geçerliliği: '+envoyLeftText(d.id),'Envoy valid: '+envoyLeftText(d.id))}}</span>
            </div>
            <button v-if="activeBuyoutFor(d.id)" class="gold t-go" @click="openActiveBuyout(d.id)">
              <Coins :size="14"/> {{activeBuyoutFor(d.id)!.goldOffer}} {{L('Altın · Teklif','Gold Offer')}} ({{left(activeBuyoutFor(d.id)!.expiresAt)}})
            </button>
            <button v-if="castle(d.id).keepGateLocked" class="gold t-go" @click="site='keep';openModal('build')">
              <Lock :size="14"/> {{L('İç Kale Sv. '+castle(d.id).keepGateReq+' Gerekli','Need Keep Lv. '+castle(d.id).keepGateReq)}}
            </button>
            <button v-else-if="!s.envoys.includes(d.id)" class="mint t-go" :disabled="!!s.envoyTrip||envoyLimitReached" @click="sendEnvoy(d.id)">
              <ScrollText :size="14"/>
              {{s.envoyTrip?.id===d.id?(envoyState.phase==='talk'?L('Görüşmede · '+left(s.envoyTrip.end),'In Talks · '+left(s.envoyTrip.end)):envoyState.phase==='back'?L('Dönüyor · '+left(s.envoyTrip.end),'Returning · '+left(s.envoyTrip.end)):L('Gidiyor · '+left(s.envoyTrip.end),'En Route · '+left(s.envoyTrip.end))):envoyLimitReached?L('Elçi Sınırı (5/5)','Envoy Limit (5/5)'):L('Elçi Gönder','Send Envoy')}}
            </button>
            <button v-else-if="!army" class="gold t-go" @click="modal='army'">{{L('Kışlaya git','Go to Barracks')}}</button>
            <button v-else-if="!isSeaOnly(d.id)" class="gold t-go" :disabled="!!s.march&&(!s.entitlements.secondArmy||!!s.march2)" @click="attack(d.id)">
              <Lock v-if="d.province_id===34&&provinceCenterSet.has(d.id)&&!canBesiegeIstanbul" :size="14"/>
              <Swords v-else :size="14"/>
              {{d.province_id===34&&provinceCenterSet.has(d.id)&&!canBesiegeIstanbul?L('8 Aşama','8 Stages'):s.entitlements.instantAttack?L('Anında Kuşat ⚡','Instant Siege ⚡'):L('Kuşat','Besiege')+' · '+clock(route(d.id).sec)}}
            </button>
            <button v-if="!castle(d.id).keepGateLocked&&army&&(coast46.has(d.id)||isSeaOnly(d.id))&&envoyReady93(d.id)" class="mint naval-target46" :disabled="!!s.march&&(!s.entitlements.secondArmy||!!s.march2)" @click="attack(d.id,true)">
              <Ship :size="14"/> {{isSeaOnly(d.id)?L('🏝 Denizden Kuşat (Ada)','🏝 Naval Siege (Island)'):L('Denizden Kuşat','Naval Siege')}}
            </button>
          </article>
          <aside v-if="choices.length<3&&centerGoal" class="objective42" :style="{gridColumn:'span '+(3-choices.length)}">
            <svg viewBox="-216 -322 432 354"><Stronghold :level="difficulty(centerGoal.id)" :health="1" :left="true" :right="true" theme="palace"/></svg>
            <div><b><component :is="centerGoal.left?Lock:Crown" :size="15"/> <span data-no-i18n>{{centerGoal.name}}</span></b>
            <p>{{centerGoal.left?L(centerGoal.left+' ilçe daha al, merkezi aç.','Take '+centerGoal.left+' more district(s) to unlock the center.'):translateText(fronts[theater(centerGoal.id)][1])}}</p>
            <small>{{s.crowned.includes(choices[0].province_id)?L('Topraklarını geri al','Reclaim your lost territory'):L('+1 iç kale yükseltme hakkı','+1 inner keep upgrade permit')}}</small></div>
          </aside>
        </div>
        <div class="win-foot row-foot">
          <button v-if="options.length>3" @click="page=(page+1)%Math.ceil(options.length/3)">{{L('Sonraki 3 Hedef','Next 3 Targets')}} ({{page+1}}/{{Math.ceil(options.length/3)}}) <ChevronRight :size="15"/></button>
          <button class="mint" :disabled="s.boost||!!s.march" @click="openModal('quiz')"><ScrollText :size="15"/> {{s.boost?L('Bonus hazır','Bonus ready'):L('Tarih · +%15','History · +15%')}}</button>
        </div>
      </div>
    </div>

    <!-- 4. İSTANBUL FETHİ 8-STAGE EPIC CONQUEST CAMPAIGN WINDOW -->
    <div v-if="modal==='istanbul'" class="win-backdrop stage-panel" @click.self="modal=''">
      <div class="game-win wide-win ist-win">
        <div class="win-head">
          <h3><Crown :size="19"/> {{L('İstanbul’un Fethi — 8 Aşamalı Büyük Kuşatma','Conquest of İstanbul — 8-Stage Grand Siege')}} ({{fatihDoneCount}}/8)</h3>
          <button type="button" class="win-x" @click="modal=''"><X :size="18"/></button>
        </div>
        <div v-if="!panelGuideHidden.istanbul" class="win-guide-strip">
          <span><Sparkles :size="12"/> {{L(panelGuideText.istanbul[0],panelGuideText.istanbul[1])}}</span>
          <button type="button" class="wg-x" @click="hidePanelGuide('istanbul')"><X :size="12"/></button>
        </div>
        <p class="win-sub">{{L('İlerleme:','Progress:')}} <b>{{plan.completed}}/80 {{L('il','prov.')}}</b> · {{L('Mevcut Ordu:','Army:')}} <b>{{formatMen(totalMenInCastle)}} / {{formatMen(ISTANBUL_REQUIRED_MEN)}} {{L('nefer','troops')}}</b> · {{L('Çeşitlilik:','Diversity:')}} <b>{{troopDiversityFromCounts(s.troops).kinds}}/5 {{L('sınıf','classes')}}</b> · {{L('Donanma:','Fleet:')}} <b>{{myFleet.count}} {{L('gemi','ships')}} (%{{myFleet.hullPct}})</b> · {{L('İç İsyanlar:','Uprisings:')}} <b>{{s.uprising.defeated}}/{{UPRISING_REQUIRED_COUNT}}</b>{{s.uprising.finished?L(' ✓ Tamamlandı',' ✓ Done'):''}}</p>
        <p class="win-sub ist-opt-note"><Sparkles :size="12"/> {{L('Önerilen Denge: 5/5 sınıf (Piyade · Süvari · Tüfekli · Lağımcı · Topçu), 26 kıyı ilinde Sv. 3 liman, ≥26 hasarsız Sv. 3 gemi (Haliç için 41). Tüm görevler bitse bile İstanbul fethinde oran gösterilmez — zafer tamamen son stratejine bağlıdır!','Optimal Balance: 5/5 classes (Infantry · Cavalry · Musket · Sapper · Cannon), Lv. 3 harbors in all 26 coastal provinces, ≥26 intact Lv. 3 ships (41 for Golden Horn). Even when all tasks are done, İstanbul shows no win odds — victory depends solely on your final strategy!')}}</p>
        <div v-if="s.uprising.active.length" class="ist-uprising-bar">
          <Flame :size="15"/> <span>Aktif İsyan: <b>{{s.uprising.active[0].name}}</b> ({{s.uprising.active[0].provinceName}})</span>
          <button class="danger-btn" @click="focusUprising(s.uprising.active[0].districtIds[0])">Haritada Göster →</button>
        </div>
        <div class="ist-grid">
          <article v-for="st in ISTANBUL_STAGES" :key="st.id" class="ist-step" :class="{done:s.fatih[st.id]}">
            <div class="ist-top">
              <span class="ist-num">{{st.step}}</span>
              <div>
                <b>{{translateText(st.title)}}</b>
                <small>{{translateText(st.subtitle)}}</small>
              </div>
              <Check v-if="s.fatih[st.id]" :size="18" class="ok-ic"/>
              <Ship v-else-if="st.id==='halic'||st.id==='donanma'" :size="18" class="gold-ic"/>
              <Flame v-else-if="st.kind==='battle'" :size="18" class="gold-ic"/>
              <Castle v-else :size="18" class="gold-ic"/>
            </div>
            <span class="ist-eff"><Sparkles :size="12"/> {{translateText(st.effect)}}</span>
            <div v-if="!s.fatih[st.id]" class="ist-req">
              <small>{{st.minProvinces}} {{L('il','prov.')}} · {{L('Kale Sv.','Keep Lv.')}}{{st.minKeep}}{{st.minShips?L(` · ≥${st.minShips} hasarsız gemi`,` · ≥${st.minShips} intact ships`):''}}{{st.minDiversity?L(` · ≥${st.minDiversity} çeşit birlik`,` · ≥${st.minDiversity} unit types`):''}}{{st.minMen?` · ≥${formatMen(st.minMen)} ${L('nefer','troops')}`:''}}</small>
              <small v-if="istStageBlocker(st)" class="poor">{{translateText(istStageBlocker(st))}}</small>
              <div class="win-costs mini">
                <span v-for="(v,i) in st.cost" :key="i" :class="{poor:s.bag[i]<v}"><component :is="materials[i]" :size="12"/>{{v}}</span>
              </div>
              <div v-if="st.id==='fatih_son'&&!istStageBlocker(st)&&!s.war&&!s.march&&!s.march2">
                <b v-if="s.finalBoost98||s.boost">{{L('Son kuşatma +%15','Final siege +15%')}}</b>
                <template v-else-if="finalQuestion">
                  <button class="mint" @click="finalQuizOpen=!finalQuizOpen">{{L('İstanbul sorusu','Istanbul question')}} {{s.quiz98+1}}/20 · +15%</button>
                  <div v-if="finalQuizOpen"><p>{{finalQuestion.title}}</p><button v-for="opt in finalQuestion.options" :key="opt.text" class="mint" @click="answerFinal98(st,opt.correct)">{{opt.text}}</button></div>
                </template>
              </div>
              <button class="gold" :disabled="!!istStageBlocker(st)||st.cost.some((v,i)=>s.bag[i]<v)" @click="completeIstanbulStage(st)">
                {{st.kind==='battle'?L('⚔ Kuşatmayı Başlat','⚔ Launch Siege'):L('Hazırla','Prepare')}}
              </button>
            </div>
            <span v-else class="done-badge">{{L('Tamamlandı ✓','Completed ✓')}}</span>
          </article>
        </div>
        <div v-if="s.fatih.fatih_son" class="ist-ready-bar">
          <Crown :size="18"/> {{L('Osmanlı İmparatorluğu · Balkanlar ve Mısır seferleri henüz kapalı','Ottoman Empire · Balkan and Egyptian campaigns are still locked')}}
          <button class="gold" style="margin-left:auto" @click="modal='';fatihFinaleOpen=true"><Trophy :size="14"/> {{L('Zafer ve yeni hedefler','Victory & future goals')}}</button>
        </div>
      </div>
    </div>

    <!-- 5. OTTOMAN HISTORY BONUS QUIZ WINDOW -->
    <div v-if="modal==='quiz'" class="win-backdrop stage-panel" @click.self="closeQuiz()">
      <div class="game-win">
        <div class="win-head">
          <h3><ScrollText :size="18"/> Tarih meydanı</h3>
          <span class="win-tag">{{L('Doğru:','Correct:')}} {{quizCorrectCount}}/{{QUIZ_BANK_SIZE}} · {{L('Tur','Rnd')}} {{(s.quizCycle||0)+1}}/2</span>
          <span class="win-tag">{{L('Hak:','Lives:')}} {{Math.max(0,3-quizFails)}}/3</span>
          <button type="button" class="win-x" @click="closeQuiz()"><X :size="18"/></button>
        </div>
        <div v-if="!panelGuideHidden.quiz" class="win-guide-strip">
          <span><Sparkles :size="12"/> {{L(panelGuideText.quiz[0],panelGuideText.quiz[1])}}</span>
          <button type="button" class="wg-x" @click="hidePanelGuide('quiz')"><X :size="12"/></button>
        </div>
        <div v-if="s.boost&&!quizResult" class="quiz-done">
          <Sparkles :size="22"/>
          <b>Sıradaki 1 kuşatma için +%15 Tarih Gücü aktif! (Sefer bitince yeni soru açılır)</b>
          <button v-if="returnToBriefId" class="gold" @click="finishQuizToBrief()">Sefere Dön (+%15 Aktif) →</button>
          <button v-else class="gold" :disabled="!!s.march||!!s.war" @click="switchStage('map');modal='targets'">{{s.march?'Ordu Seferde…':'Sefer Başlat →'}}</button>
        </div>
        <div v-else-if="quizLockedSession&&!quizResult" class="quiz-done poor">
          <Lock :size="22"/>
          <b>{{L('3 hakkını doldurdun! Çıkış-giriş yaptığında sıfırlanır ya da reklam izleyerek hemen devam edebilirsin.','You used all 3 lives! Exit & reopen to reset, or watch an ad to continue right now.')}}</b>
          <button v-if="rewardAvailable91" type="button" class="gold" :disabled="!!adBusy||adBlockUntil>now" @click="reward('quiz_retry')"><Play :size="14"/> {{s.entitlements.noAds?L('Hakları Sıfırla (3 Hak)','Reset Lives (3 Lives)'):adBlockUntil>now?L(`Engellendi · ${Math.ceil((adBlockUntil-now)/1000)} sn`,`Blocked · ${Math.ceil((adBlockUntil-now)/1000)}s`):L('Reklam İzle · 3 Hak Yenile','Watch Ad · Reset 3 Lives')}}</button>
          <small v-if="adBlockWarn" class="poor">{{adBlockWarn}}</small>
          <button type="button" @click="modal=''">{{L('Tamam','OK')}}</button>
        </div>
        <div v-else-if="!ottomanQ&&!quizResult" class="quiz-done">
          <Crown :size="22"/>
          <template v-if="canRefreshQuiz">
            <b>{{L(`Tebrikler Hünkârım! 1. turdaki ${QUIZ_BANK_SIZE}/${QUIZ_BANK_SIZE} sorunun tamamını doğru bildin.`,`Congratulations, my Sultan! You answered all ${QUIZ_BANK_SIZE}/${QUIZ_BANK_SIZE} questions in Round 1!`)}}</b>
            <button type="button" class="gold" @click="refreshQuizRound">{{L('↻ Soruları Yenile (2. ve Son Tur)','↻ Refresh Questions (Final Round 2)')}}</button>
          </template>
          <template v-else>
            <button v-if="historyComplete&&rewardAvailable91" class="gold" :disabled="!!adBusy||s.quizTicket" @click="reward('history')">{{s.entitlements.noAds?L('Bir soru aç','Unlock one question'):L('Video izle · Bir soru aç','Watch video · Unlock one question')}}</button>
            <small>{{L('Doğru yanıt bir sefere +%15 güç verir.','A correct answer grants +15% power for one march.')}}</small>
            <b>{{L('Tebrikler Hünkârım! Her iki turdaki toplam 400 soruyu (2×200) doğru tamamlayarak tarih meydanını bitirdin!','Congratulations, my Sultan! You mastered both rounds of 200 history questions (400 total)!')}}</b>
            <button @click="modal=''">{{L('Tamam','OK')}}</button>
          </template>
        </div>
        <template v-else>
          <div v-if="ottomanQ" class="quiz-tag">{{ottomanQ.badge}} · {{ottomanQ.question.topic}} · +%15 bonus</div>
          <p v-if="ottomanQ" class="quiz-q">{{ottomanQ.question.prompt}}</p>
          <div v-if="ottomanQ" class="quiz-grid">
            <button
              v-for="ch in shuffledChoices" :key="ch.idx"
              type="button" class="quiz-opt"
              :disabled="!!quizResult"
              @click="answerOttoman(ch.idx)"
            >
              {{ch.text}}
            </button>
          </div>
          <div v-if="quizResult" class="quiz-fact" :class="{ok:quizResult.ok}">
            <b>{{quizResult.ok?'✦ Doğru! +%15 Tarih Bonusu Anında Eklendi · +25 XP':'Tarihî Bilgi:'}}</b>
            <p>{{quizResult.fact}}</p>
            <button class="gold" @click="nextHistory()">{{s.boost?(returnToBriefId?'Sefere Dön (+%15 Aktif) →':'Tamam · +%15 Aktif'):quizLockedSession?'Tamam':'Yeni Soru ('+(3-quizFails)+' hak)'}}</button>
          </div>
        </template>
      </div>
    </div>

    <!-- 6. TREASURY WINDOW -->
    <div v-if="modal==='treasury'" class="win-backdrop stage-panel" @click.self="modal=''">
      <div class="game-win wide-win treasury98">
        <div class="win-head treasury-head">
          <h3><Gift :size="17"/> Hazine ×{{s.chests}}</h3>
          <div v-if="rewardAvailable91" class="treasury-ad-group">
            <button v-for="i in [0,1,2,3]" :key="'tr_ad_'+i" type="button" class="gold ad-gold-btn" :disabled="!!adBusy||resAdsLeft91(RES_AD_KINDS[i])<=0" @click="reward(RES_AD_KINDS[i])"><component :is="materials[i]" :size="12"/> +{{currentResourceReward96}}</button>
            <button type="button" class="mint ad-chest-btn" :disabled="!!adBusy||!chestLeft93" @click="reward('chest')"><Play :size="12"/> {{adBusy==='chest'?'…':'+1 Sandık ('+chestLeft93+'/3)'}}</button>
            <small class="tr-quota">{{goldAdsLeft91}}/10</small>
          </div>
          <button type="button" class="win-x" @click="modal=''"><X :size="16"/></button>
        </div>
        <div v-if="!panelGuideHidden.treasury" class="win-guide-strip">
          <span><Sparkles :size="12"/> {{L(panelGuideText.treasury[0],panelGuideText.treasury[1])}}</span>
          <button type="button" class="wg-x" @click="hidePanelGuide('treasury')"><X :size="12"/></button>
        </div>
        <small v-if="s.delivery93.some(Boolean)" style="color:#f4d490">{{L('Depoda yer açıldıkça teslim edilecek','Pending storage space')}} · {{s.delivery93.map((v,i)=>v?resAdName(i)+' +'+v:'').filter(Boolean).join(' · ')}}</small>
        <Treasury22 @victory="claimVictory47" @equip-theme="t=>{s.castleTheme=t as ''|'classic'|'voyager'|'palace';playSfx('select');tell(L('Kale görünümü uygulandı!','Castle appearance equipped!'))}" :state="s" :now="now" :ready="ready" :scout-target="scoutTargetName" :scout-available="!scoutReason" :scout-reason="scoutReason" :scout-left="scoutRemaining" :scout-quota="scoutQuota" @open="openChest" @scout="scout" @claim="claim" @start="embark" @collect="recover"/>
      </div>
    </div>

    <!-- 7. CLEAN, STREAMLINED DIVAN WINDOW (SHARED/COMPETITIVE TOPICS MOVED TO RIGHT MEYDAN PANEL!) -->
    <div v-if="modal==='divan'" class="win-backdrop stage-panel" @click.self="modal=''">
      <div class="game-win wide-win divan43">
        <div class="win-head">
          <h3><Landmark :size="18"/> Divan · {{rank.current.title}} ({{s.xp}} XP)</h3>
          <button type="button" class="win-x" @click="modal=''"><X :size="18"/></button>
        </div>
        <div v-if="!panelGuideHidden.divan" class="win-guide-strip">
          <span><Sparkles :size="12"/> {{L(panelGuideText.divan[0],panelGuideText.divan[1])}}</span>
          <button type="button" class="wg-x" @click="hidePanelGuide('divan')"><X :size="12"/></button>
        </div>
        <div class="divan-grid">
          <section class="win-box">
            <h4>{{L('Fermanlar','Edicts')}} <small>60🪙 · {{L('1 saat','1 hour')}}</small></h4>
            <div class="edicts">
              <button v-for="(e,i) in edicts" :key="e.name" :class="{on:edict===i+1}" @click="decree(i+1)">
                <component :is="e.icon" :size="20"/><b>{{e.name}}</b><small>{{e.note}}</small>
              </button>
            </div>
            <small v-if="edict">{{edicts[edict-1].name}} aktif · {{left(s.edictUntil)}}</small>
            <div class="mission-note-box">
              <small><b>{{L('Günün Emri (Ödül: +2 Sandık):','Daily Order (+2 Chests):')}}</b> {{translateText(missionText)}}</small>
            </div>
            <button v-if="rewardAvailable91&&workers<5" class="mint full" :disabled="!!adBusy||s.adWorkers>=maxAdWorkers" @click="reward('helper')"><Play :size="14"/> {{rewardVerb91}} · +1 Tek Görevlik İşçi ({{workers}}/5)</button>
            <div class="ad-inline-row">
              <button class="gold" @click="medalsOpen44=true"><Trophy :size="14"/> {{L('Madalyalar','Medals')}} ({{s.medals44.length}}/{{MEDALS_44.length}})</button>
              <button class="mint" @click="modal='banners'"><Flag :size="14"/> {{L('İl Armaları & Yıldızlar','Province Crests & Stars')}} ({{s.crowned.length}}/81)</button>
            </div>
          </section>
          <section class="win-box">
            <h4>Yönetim, Davet &amp; Ayarlar</h4>
            <div v-if="cloud.uid" class="invite-box">
              <div class="inv-top">
                <b>Davet Kodun: <code>{{friendCode}}</code></b>
                <button type="button" class="gold" @click="inviteFriend">Davet Et ({{s.invitedCount}})</button>
              </div>
              <div class="inv-redeem" v-if="!s.claimedRef">
                <input v-model="refInput" placeholder="Arkadaş kodu (HAN-…)" maxlength="16"/>
                <button type="button" class="mint" @click="redeemFriendCode()" :disabled="friendBusy">Ödül Al</button>
              </div>
              <button v-if="pendingFriends" class="gold full" :disabled="friendBusy" @click="redeemFriendCode(true)">Onaylanan davet ({{pendingFriends}}) · Ödülü al</button>
            </div>
            <button v-else class="mint full" @click="modal='';realm=true"><UserRound :size="14"/> Bulut &amp; Davet Hesabını Aç</button>
            <div class="ad-inline-row">
              <button class="mint" @click="modal='';settingsOpen=true"><Settings :size="14"/> Ses &amp; Bildirim Ayarları</button>
              <button @click="openHub('shop')" class="gold"><ShoppingBag :size="14"/> Mağaza</button>
            </div>
            <div class="ad-inline-row">
              <button v-if="native?.privacy" @click="native.privacy()">Reklam Tercihleri</button>
              <button class="danger-btn" @click="modal='';newGame46()">Yeni Oyun Başlat</button>
            </div>
          </section>
        </div>
        <div class="win-foot row-foot wide-foot99">
          <button class="mint" @click="openHub('ranks')"><Trophy :size="14"/> {{L('Sıralamalar & 7 Bölge','Rankings & 7 Regions')}}</button>
          <button class="mint" @click="openHub('history')"><ScrollText :size="14"/> {{L('Savaş Kayıtları','War History')}}</button>
          <button class="gold" @click="modal='';realm=true"><UserRound :size="14"/> {{L('İttifak','Alliance')}}</button>
          <button @click="openModal('privacy')">{{L('Gizlilik','Privacy')}}</button>
        </div>
      </div>
    </div>

    <!-- 8B. PROVINCE CRESTS & CONQUEST STARS (banners43.ts) -->
    <div v-if="modal==='banners'" class="win-backdrop stage-panel" @click.self="modal='divan'">
      <div class="game-win wide-win">
        <div class="win-head">
          <h3><Flag :size="17"/> {{L('İl Armaları & Fetih Yıldızları','Province Crests & Conquest Stars')}}</h3>
          <span class="win-tag">{{s.crowned.length}}/81 {{L('İl','Prov.')}} · {{s.flag43?banner(s.flag43).title:L('Arma Seçilmedi','None Equipped')}}</span>
          <button type="button" class="win-x" @click="modal='divan'"><X :size="16"/></button>
        </div>
        <p class="win-sub">{{L('Fethettiğin her il 1 fetih yıldızı ve özel bir arma bonusu açar. 3 ve 6 zaferle 2. ve 3. yıldız dolar. Bir armayı kuşanarak bonusunu etkinleştir!','Every conquered province unlocks a crest & 1 star (3 & 6 victories fill stars 2–3). Equip a conquered crest to activate its bonus!')}}</p>
        <div class="banners-grid99">
          <button
            v-for="pid in 81" :key="'bn_'+pid"
            type="button" class="bn-card99"
            :class="{own:s.crowned.includes(pid), eq:s.flag43===pid}"
            :disabled="!s.crowned.includes(pid)"
            @click="s.flag43=pid;playSfx('select');tell(province(pid)+' '+L('arması kuşanıldı!','crest equipped!'))"
          >
            <span class="bn-dot99" :style="{background:banner(pid,s.master43[pid]||0,s.crowned.includes(pid)).color}"/>
            <div class="bn-body99">
              <b data-no-i18n>{{province(pid)}} <em class="bn-stars">{{'★'.repeat(star(s.master43[pid]||0,s.crowned.includes(pid)))}}{{'☆'.repeat(3-star(s.master43[pid]||0,s.crowned.includes(pid)))}}</em></b>
              <small>{{translateText(banner(pid,s.master43[pid]||0,s.crowned.includes(pid)).effect)}}</small>
            </div>
            <span v-if="s.flag43===pid" class="bn-eq99">✓</span>
          </button>
        </div>
        <div class="win-foot row-foot wide-foot99">
          <button @click="modal='divan'">{{L('Divana Dön','Back to Divan')}}</button>
          <button class="gold" @click="modal=''">{{L('Tamam','OK')}}</button>
        </div>
      </div>
    </div>

    <!-- 8. HANEDANLIK RÜTBE & 81 SEVİYE KALE YOLCULUĞU MODAL (KALE SANCAKLARI KALDIRILDI!) -->
    <div v-if="modal==='ranks'" class="win-backdrop stage-panel" @click.self="modal=''">
      <div class="game-win wide-win">
        <div class="win-head">
          <h3><Award :size="17"/> {{s.hanlik||'Hanedanlık'}} · {{L('Hanlık Bilgileri','Realm Details')}}</h3>
          <span class="win-tag">{{s.owned.length}} Kale · {{rank.next?('Sonraki: '+rank.next.title+' ('+(rank.next.minCastles-s.owned.length)+' kale kaldı)'):'En Yüksek Rütbe!'}}</span>
          <button type="button" class="win-x" @click="modal=''"><X :size="16"/></button>
        </div>
        <div class="ranks-split realm-record">
          <section class="win-box">
            <div class="cap-move-box">
              <div class="cap-move-head">
                <small>{{L('Başkent Taşı (Günde 1 · En fazla 300 km)','Move Capital (1/day · Max 300 km)')}}</small>
                <span>{{canMoveCapitalToday?L('Bugün 1 hak','1 left today'):L('Yarın açılır','Tomorrow')}}</span>
              </div>
              <small v-if="moveNotice" class="move-notice">{{moveNotice}}</small>
              <div v-if="ownedProvinceCapitals.length" class="cap-grid">
                <button
                  v-for="c in ownedProvinceCapitals" :key="c.id"
                  type="button" class="cap-btn"
                  :class="{on:c.isCurrent, nearest:c.isNearest}"
                  :disabled="c.isCurrent||!c.inRange||!canMoveCapitalToday||!!s.march||!!s.march2||!!s.war||!!s.world.raid"
                  @click="requestMoveCapital(c.id)"
                >
                  <MapPin :size="12"/>
                  <span>
                    <b data-no-i18n>{{c.province}}{{c.isNearest?' ★':''}}</b>
                    <small>{{c.isCurrent?L('Mevcut Başkent','Current Capital'):c.inRange?(c.km+' km · '+(c.isNearest?L('En yakın','Nearest'):c.name)):(c.km+' km · >300 km')}}</small>
                  </span>
                </button>
              </div>
            </div>
            <div class="dynasty-path">
              <b><Crown :size="15"/> {{throne.title}} · {{throne.won?L('Osmanlı İmparatorluğu','Ottoman Empire'):L('Hükümdar unvanı','Sovereign title')}}</b>
              <small v-if="!throne.won">{{L('Sıradaki','Next')}} · {{throne.next?.name}} · {{throne.index===6?L('İstanbul’u fethet','Conquer Istanbul'):throne.count+' / '+throne.next?.min+L(' il',' provinces')}}</small>
              <small v-else>{{L('Gelecek seferler · Balkanlar ve Mısır · Henüz kapalı','Future campaigns · Balkans and Egypt · Locked')}}</small>
              <div><span v-for="(step,n) in throne.steps" :key="step.min" :class="{earned:n<=throne.index}">{{step.name}} · {{n===7?L('İstanbul','Istanbul'):step.min}}</span></div>
            </div>
            <h4>{{L('Hanlık rütbeleri · Fethedilen kale sayısı','Khanate Ranks · Castles Conquered')}}</h4>
            <div class="rank-list">
              <div v-for="r in RANKS" :key="r.title" class="rank-row" :class="{cur:r.title===rank.current.title,done:s.owned.length>=r.minCastles&&r.title!==rank.current.title}">
                <b>{{translateText(r.title)}}</b>
                <span>{{r.minCastles}} {{L('Kale','Castles')}}</span>
                <em>+%{{r.powerBonus}} {{L('Güç','Power')}} · %{{r.critBonus}} {{L('Kritik','Crit')}}</em>
              </div>
            </div>
          </section>
          <section class="win-box rank-keep-box">
            <h4>{{L('Ülke Nüfusu','Realm Population')}}: <b>{{realmPop.total.toLocaleString(lang==='en'?'en-US':'tr-TR')}}</b></h4>
            <div class="keep-bars98">
              <div class="level98 mint">
                <span>{{L('Toplam Ülke Nüfusu','Total Realm Pop.')}} <b>{{realmPop.total.toLocaleString(lang==='en'?'en-US':'tr-TR')}}</b> · Max {{realmPop.max.toLocaleString(lang==='en'?'en-US':'tr-TR')}}</span>
                <div><i :style="{width:Math.min(100,100*realmPop.total/Math.max(1,realmPop.max))+'%'}"/><i :style="{width:Math.min(100,100*realmPop.total/Math.max(1,realmPop.max))+'%'}"/></div>
              </div>
              <div class="level98 eff">
                <span>{{L('Kale & İlçe Halkı','District & Castle Pop.')}} {{(realmPop.districts+realmPop.castle).toLocaleString(lang==='en'?'en-US':'tr-TR')}} ({{s.owned.length}}/973)</span>
                <div><i :style="{width:Math.min(100,100*(realmPop.districts+realmPop.castle)/Math.max(1,realmPop.districtMax+realmPop.castleMax))+'%'}"/><i :style="{width:Math.min(100,100*(realmPop.districts+realmPop.castle)/Math.max(1,realmPop.districtMax+realmPop.castleMax))+'%'}"/></div>
              </div>
              <div class="level98 amber">
                <span>{{L('İl & Bölge Nüfusu','Province & Region Pop.')}} {{realmPop.provinceBonus.toLocaleString(lang==='en'?'en-US':'tr-TR')}} ({{s.crowned.length}}/81 {{L('il','prov.')}})</span>
                <div><i :style="{width:Math.min(100,100*realmPop.provinceBonus/Math.max(1,realmPop.provinceBonusMax))+'%'}"/><i :style="{width:Math.min(100,100*realmPop.provinceBonus/Math.max(1,realmPop.provinceBonusMax))+'%'}"/></div>
              </div>
            </div>
            <h4>İç Kale Sv. {{l.keep}}/81 · Başkent: {{district(s.capital||home)?.name}}</h4>
            <div class="keep-bars98">
              <div v-for="bar in buildingDetailBars('keep')" :key="'rk_'+bar.label" class="level98" :class="bar.tone || ''">
                <span>{{bar.label}} {{bar.cur}}{{bar.unit}} <b v-if="l.keep<81 && bar.next>bar.cur">+{{bar.next-bar.cur}}{{bar.unit}}</b> · Max {{bar.max}}{{bar.unit}}</span>
                <div><i :style="{width:Math.min(100,100*bar.next/Math.max(1,bar.max))+'%'}"/><i :style="{width:Math.min(100,100*bar.cur/Math.max(1,bar.max))+'%'}"/></div>
              </div>
              <div class="level98 eff">
                <span>{{L('Kale Zırhı','Castle Armor')}} %{{armor}} · Max %{{Math.round(81*.94)}}</span>
                <div><i :style="{width:Math.min(100,100*armor/Math.max(1,Math.round(81*.94)))+'%'}"/><i :style="{width:Math.min(100,100*armor/Math.max(1,Math.round(81*.94)))+'%'}"/></div>
              </div>
            </div>
            <div class="titles-strip99">
              <h4>{{L('Bölge & Rakip Beylik Ünvanları','Region & Rival Beylik Titles')}}</h4>
              <div class="titles-badges99">
                <span v-for="reg in REGIONS_7" :key="reg.id" class="t-badge99" :class="{on:s.crowned.filter(pid=>reg.provinces.includes(pid)).length===reg.provinces.length}">{{translateText(reg.title)}}</span>
              </div>
              <div class="titles-badges99">
                <span v-for="(bt,bi) in BOT_CONQUERED_TITLES" :key="bt[0]" class="t-badge99 bot" :class="{on:Array.isArray(s.world.lands[bi])&&s.world.lands[bi].length===0}">{{L(bt[0],bt[1])}}</span>
              </div>
            </div>
            <button class="gold full" @click="modal='';openBuilding('keep')"><Hammer :size="14"/> {{L('İç Kale’yi İncele / Yükselt','Inspect / Upgrade Keep')}} ({{L('Hak:','Permits:')}} {{keepPermits}})</button>
          </section>
        </div>
      </div>
    </div>

    <!-- 9. OYUN & BUTON REHBERİ MODAL -->
    <div v-if="modal==='help'" class="win-backdrop stage-panel" @click.self="modal=''">
      <div class="game-win wide-win">
        <div class="win-head">
          <h3><HelpCircle :size="17"/> Oyun Rehberi · Butonlar &amp; Malzemeler</h3>
          <button type="button" class="win-x" @click="modal=''"><X :size="16"/></button>
        </div>
        <div class="help-strategy-banner">
          <Flag :size="16"/>
          <div>
            <b>{{L('Strateji & Fetih Oyunu · Amaç: En Kısa Sürede İstanbul’u Fethetmek','Strategy & Conquest Game · Goal: Conquer İstanbul in the Shortest Time')}}</b>
            <small>{{L('Bu oyun yüksek 3B aksiyon veya ağır savaş grafikleri yerine harita hâkimiyeti, diplomasi, kaynak ve ordu yönetimine dayalı bir strateji oyunudur. Amacın; akıllı hamlelerle 81 ili birleştirip İstanbul’u rakiplerinden önce en kısa sürede fethetmektir.','This is a strategy game built on map mastery, diplomacy, economy, and tactical planning rather than heavy 3D action visuals. Your mission is to unite all 81 provinces and conquer İstanbul in the shortest time possible.')}}</small>
          </div>
        </div>
        <div class="help-grid">
          <div class="help-item"><b>{{L('Bilgi Çubuğu','Info Bar')}}</b><small>{{L('Üstteki Bilgi butonundan kaynakları, rütbeyi, havayı ve mağazayı aç (30 sn sonra gizlenir).','Tap Info on the top bar to reveal resources, rank, weather, and store (auto-hides after 30s).')}}</small></div>
          <div class="help-item"><b>{{L('Kale / Harita','Castle / Map')}}</b><small>{{L('Yapıları yükselt veya haritadan komşu ilçelere elçi gönderip kuşat.','Upgrade castle buildings or send envoys and besiege border castles on the map.')}}</small></div>
          <div class="help-item"><b>{{L('Kışla & Oto Asker','Barracks & Auto-Train')}}</b><small>{{L('10 Osmanlı birliği yetiştir. Alt soldaki Oto düğmesiyle otomatik üretimi aç; Bilgi butonuyla görevleri gör.','Train 10 Ottoman unit classes. Toggle Auto at bottom-left for automatic training; use Guide for roles.')}}</small></div>
          <div class="help-item"><b>{{L('İç Kale & İşçiler','Keep & Workers')}}</b><small>{{L('İlk il fethiyle İç Kale Sv. 0 → 1 açılır. Sonrasında boş işçilerinle diğer yapıları yükselt.','Your 1st province unlocks Keep Lv. 0 → 1. Afterward keep your other workers upgrading buildings.')}}</small></div>
          <div class="help-item"><b>{{L('İstanbul (8 Aşama)','İstanbul (8 Stages)')}}</b><small>{{L('Rumeli Hisarı, Donanma (26 Sv. 3 liman), Haliç (41 gemi), Mancınık & Okçu Kuleleri, Şahi Topları & Dış Sur, 1. ve 2. İç Kale ve son taarruzu tamamla.','Complete Rumeli Fortress, Fleet (26 Lv. 3 harbors), Golden Horn (41 ships), Trebuchets & Archer Towers, Şahi Cannons & Outer Walls, both inner walls, and the final assault.')}}</small></div>
          <div class="help-item"><b>{{L('İl Armaları & Yıldızlar','Province Crests & Stars')}}</b><small>{{L('Divan → İl Armaları’ndan fethettiğin illerin yıldızlarını ve kuşandığında güç/üretim veren bonuslarını gör.','Under Divan → Province Crests, inspect your stars and equip crests for real combat or economy bonuses.')}}</small></div>
          <div class="help-item"><b>{{L('Kale Görünümü','Castle Appearance')}}</b><small>{{L('Zaferlerle büyüyen kale görünümü İç Kale seviyeni ve sur katmanlarını (Çit / İç Sur / Kule) yansıtır; gerçek savunma bonusu yapı seviyelerinden gelir.','Upgraded castle visuals reflect your Keep tier and fortification layers; real defense bonuses come from building levels.')}}</small></div>
          <div class="help-item"><b>{{L('Günün Emri & Tarih','Daily Order & History')}}</b><small>{{L('Divan’daki günün savaş emriyle kazanılan ilk zafer +2 sandık verir. Doğru tarih sorusu sonraki sefere +%15 güç ve pusu koruması sağlar.','Winning with the daily battle order grants +2 chests. Correct history answers give +15% power and border ambush protection.')}}</small></div>
        </div>
        <div class="win-foot row-foot">
          <button type="button" class="gold" @click="modal='';coachStep=null;tourOpen=true"><Sparkles :size="14"/> {{L('15 Dk İnteraktif Rehberi Başlat','Start 15-Min Interactive Guide')}}</button>
          <button type="button" @click="modal='changelog'"><Sparkles :size="14"/> Sürüm v{{releaseMeta.versionName}} ({{releaseMeta.versionCode}})</button>
          <button type="button" @click="modal='privacy'"><ScrollText :size="14"/> Gizlilik Politikası</button>
          <button v-if="native?.privacy" type="button" @click="native.privacy()"><Shield :size="14"/> Reklam Gizliliği Ayarları</button>
          <span v-if="native?.testAds" class="win-tag">{{native.testAds()?'Reklam Modu: Test':'Reklam Modu: Canlı AdMob'}}</span>
        </div>
      </div>
    </div>

    <!-- 9C. SÜRÜM NOTLARI (IN-APP RELEASE CHANGELOG) -->
    <div v-if="modal==='changelog'" class="win-backdrop stage-panel" @click.self="modal=''">
      <div class="game-win wide-win">
        <div class="win-head">
          <h3><Sparkles :size="17"/> Sürüm Notları · v{{releaseMeta.versionName}} (Derleme {{releaseMeta.versionCode}})</h3>
          <span class="win-tag">{{releaseMeta.releaseDate}}</span>
          <button type="button" class="win-x" @click="modal=''"><X :size="16"/></button>
        </div>
        <div class="help-grid">
          <div v-for="(note,idx) in releaseMeta.notes" :key="idx" class="help-item">
            <b>Yenilik #{{idx+1}}</b>
            <small>{{note}}</small>
          </div>
          <div class="help-item">
            <b>Kayıt Güvencesi</b>
            <small>Her sürüm güncellemesinde mevcut Hanlık ilerlemen otomatik korunur ve geçiş öncesi cihaz içi yedek alınır.</small>
          </div>
        </div>
        <div class="win-foot row-foot">
          <button type="button" @click="modal='help'">Oyun Rehberine Dön</button>
          <button type="button" class="gold" @click="modal=''">Tamam</button>
        </div>
      </div>
    </div>

    <!-- 9B. GİZLİLİK POLİTİKASI (IN-APP POLICY VIEWER FOR GOOGLE PLAY COMPLIANCE) -->
    <div v-if="modal==='privacy'" class="win-backdrop stage-panel" @click.self="modal=''">
      <div class="game-win wide-win">
        <div class="win-head">
          <h3><Shield :size="17"/> Gizlilik Politikası · Türkiye Fethi (tr.fetih.akin)</h3>
          <button type="button" class="win-x" @click="modal=''"><X :size="16"/></button>
        </div>
        <div class="help-grid">
          <div class="help-item"><b>{{L('Yerel & Bulut Kayıt','Local & Cloud Save')}}</b><small>{{L('İlerleme cihazında saklanır. İsteğe bağlı İttifak/bulut hesabı açarsan takma adın ve oyun kaydın eşitleme için sunucuda tutulur.','Progress saves locally. If you opt into an Alliance/cloud profile, your commander name and save sync via our server.')}}</small></div>
          <div class="help-item"><b>{{L('Reklam & Platform Hizmetleri','Ads & Platform Services')}}</b><small>{{L('İsteğe bağlı ödüllü reklamlar Google AdMob üzerinden sunulur; Android’de Google Play Oyunlar, iOS’ta Apple ile Giriş desteklenir.','Optional rewarded ads use Google AdMob; Google Play Games (Android) and Sign in with Apple (iOS) are supported.')}}</small></div>
          <div class="help-item"><b>{{L('İletişim & Veri Silme','Contact & Data Deletion')}}</b><small>{{L('Veriler satılmaz. Hesabını uygulama içinden kalıcı olarak silebilir veya veri silme/destek için tezkahini@gmail.com adresine yazabilirsin.','Data is never sold. Delete your account anytime in-app, or email tezkahini@gmail.com for data deletion and support.')}}</small></div>
        </div>
        <div class="win-foot row-foot">
          <button v-if="native?.privacy" type="button" class="mint" @click="native.privacy()"><Shield :size="14"/> Reklam Gizliliği Ayarları</button>
          <button type="button" class="gold" @click="modal=''">Tamam</button>
        </div>
      </div>
    </div>

    <!-- 10. COMMANDER PRE-SIEGE BRIEFING MODAL (ARMY COUNT + WIN CHANCE + ADVICE) -->
    <div v-if="siegeBrief" class="win-backdrop stage-panel" @click.self="briefTargetId=0">
      <div class="game-win wide-win brief-win">
        <div class="win-head">
          <h3><Award :size="16"/> {{siegeBrief.name}} <small class="brief-prov">{{siegeBrief.prov}}</small></h3>
          <span class="win-tag">★{{stars46(district(siegeBrief.id).province_id)}}/10 · {{siegeBrief.km}} km · {{clock(siegeBrief.sec)}}</span>
          <button type="button" class="win-x" @click="briefTargetId=0"><X :size="15"/></button>
        </div>
        <div class="brief-grid">
          <section class="win-box brief-card-col">
            <div class="bg-kpi-row">
              <div class="bg-kpi"><small>{{L('Ordu','Army')}}</small><b>{{siegeBrief.armyCount}}/{{capacity}}</b><div class="bg-bar"><i :style="{width:Math.min(100,100*siegeBrief.armyCount/Math.max(1,capacity))+'%'}"/></div></div>
              <div class="bg-kpi"><small>{{L('Nefer','Troops')}}</small><b>{{formatMen(siegeBrief.totalMenNow)}}</b><div class="bg-bar teal"><i :style="{width:Math.min(100,Math.max(12,100*siegeBrief.diversity.kinds/5))+'%'}"/></div></div>
              <div class="bg-kpi"><small>{{L('Hedef','Target')}}</small><b>Sv.{{siegeBrief.level}}</b><div class="bg-bar gold"><i :style="{width:Math.min(100,100*siegeBrief.level/81)+'%'}"/></div></div>
            </div>
            <div class="brief-pills compact">
              <span v-for="row in siegeBrief.troopRows" :key="row.name" class="brief-unit">{{row.name}} <b>×{{row.count}}</b></span>
            </div>
            <div class="bg-tag-row">
              <span class="div-badge" :class="'div-'+siegeBrief.diversity.tone"><Sparkles :size="11"/> <b>{{siegeBrief.diversity.label}}</b></span>
              <span v-if="s.boost" class="ok-txt compact">✦ Tarih +%15</span>
              <span v-else class="poor compact">⚠ Tarih bonusu yok</span>
            </div>
            <div class="def-bars98">
              <div class="db-row"><span>{{L('Kale','Keep')}}</span><div><i class="keep" :style="{width:Math.min(100,100*siegeBrief.keep/Math.max(1,siegeBrief.totalHp))+'%'}"/></div><b>{{siegeBrief.keep}}</b></div>
              <div v-if="siegeBrief.towers" class="db-row"><span>{{siegeBrief.fortTier.towerLabel}} ({{siegeBrief.towerCount}})</span><div><i class="twr" :style="{width:Math.min(100,100*siegeBrief.towers/Math.max(1,siegeBrief.totalHp))+'%'}"/></div><b>{{siegeBrief.towers}}</b></div>
              <div v-if="siegeBrief.fence" class="db-row"><span>{{siegeBrief.fortTier.outerLabel}}</span><div><i class="wall" :style="{width:Math.min(100,100*siegeBrief.fence/Math.max(1,siegeBrief.totalHp))+'%'}"/></div><b>{{siegeBrief.fence}}</b></div>
              <div v-if="siegeBrief.wall2" class="db-row"><span>{{siegeBrief.fortTier.innerLabel}}</span><div><i class="wall2" :style="{width:Math.min(100,100*siegeBrief.wall2/Math.max(1,siegeBrief.totalHp))+'%'}"/></div><b>{{siegeBrief.wall2}}</b></div>
            </div>
            <div v-if="siegeBrief.navalInfo && !siegeBrief.isIstanbul" class="naval-brief-card compact" :class="'nc-'+siegeBrief.navalInfo.corridor.status">
              <div class="nb-head"><Ship :size="12"/> <b>{{siegeBrief.navalInfo.corridor.routeLabel}}</b> · <span :class="{blocked:siegeBrief.navalInfo.blocked}">{{siegeBrief.navalInfo.blocked?L('KAPALI %0','BLOCKED 0%'):odds98(siegeBrief.navalInfo.seaWinPct)}}</span></div>
              <div v-if="!siegeBrief.navalInfo.blocked" class="nb-stats">
                <span data-no-i18n>⚓ {{siegeBrief.navalInfo.portName}} (Sv.{{siegeBrief.navalInfo.portLevel}})</span>
                <span>{{translateText(ships46[s.ship46].name)}} <b>×{{siegeBrief.navalInfo.fleetCount}}</b> (%{{siegeBrief.navalInfo.fleetHullPct}})</span>
                <span>{{L('Kayıp','Lost')}}: <b>~{{siegeBrief.navalInfo.estShipsLost}}</b></span>
                <span>{{L('Kara','Land')}}: <b>{{odds98(siegeBrief.navalInfo.landChance)}}</b></span>
              </div>
              <small v-else class="nb-reason blocked">{{siegeBrief.navalInfo.reason}}</small>
            </div>
            <div v-if="siegeBrief.isIstanbul && siegeBrief.istFit" class="div-badge" :class="'div-'+siegeBrief.istFit.tone">
              <Crown :size="11"/> <b>{{siegeBrief.istFit.label}}</b>
            </div>
          </section>
          <section class="win-box brief-right" :class="siegeBrief.isIstanbul?'tier-mid':'tier-'+siegeBrief.tier">
            <template v-if="siegeBrief.isIstanbul">
              <div class="chance-head">
                <span>{{L('Zafer Oranı','Victory Odds')}}</span>
                <strong>?</strong>
              </div>
              <div class="chance-bar ist-mystery-bar"><i/></div>
              <small class="win-sub"><b>{{L('Son Stratejiye Bağlı','Depends on Final Strategy')}}</b></small>
            </template>
            <template v-else>
              <div class="chance-head">
                <span>{{siegeBrief.navalInfo?L('Deniz Kuşatması Şansı','Naval Siege Odds'):L('Kazanma İhtimali','Win Chance')}}</span>
                <strong>{{odds98(siegeBrief.chance)}}</strong>
              </div>
              <div class="chance-bar"><i :style="{width:siegeBrief.chance+'%'}"/></div>
              <div class="bg-kpi-row two">
                <div class="bg-kpi"><small>{{L('Tahmini Zayiat','Est. Loss')}}</small><b>~%{{siegeBrief.lossPct||0}} ({{siegeBrief.estLost}})</b><div class="bg-bar loss"><i :style="{width:Math.min(100,siegeBrief.lossPct||0)+'%'}"/></div></div>
                <div class="bg-kpi"><small>{{L('Toplam Sur Canı','Fort HP')}}</small><b>{{siegeBrief.totalHp}}</b><div class="bg-bar gold"><i :style="{width:Math.min(100,100*siegeBrief.totalHp/Math.max(1,siegeBrief.totalHp+siegeBrief.armyCount*18))+'%'}"/></div></div>
              </div>
            </template>
            <small v-if="!siegeBrief.isIstanbul">{{L('Kule dayanımı','Tower durability')}} +{{siegeBrief.towerBonus}}% <template v-if="siegeBrief.keepGapPct>0">· <b>{{L('Aşırı fetih direnci +%' + siegeBrief.keepGapPct,'Overextension +' + siegeBrief.keepGapPct + '%')}}</b></template> · {{L('Pusu riski','Ambush risk')}} {{siegeBrief.risk*100}}% <template v-if="siegeBrief.risk">· {{L('Pususuz zafer','Win without ambush')}} {{odds98(siegeBrief.fullChance)}}</template></small>
            <div class="brief-tip-badge" :class="siegeBrief.hop>=2&&!siegeBrief.navalInfo?'tier-low':'tier-'+siegeBrief.tier">
              <AlertTriangle v-if="siegeBrief.hop>=2&&!siegeBrief.navalInfo||siegeBrief.navalInfo?.blocked||siegeBrief.subLeft>0||siegeBrief.tier==='low'" :size="13"/>
              <Sparkles v-else :size="13"/>
              <span>{{siegeBrief.risk?L('Pusu %'+siegeBrief.risk*100+' · Kayıp %50 ('+Math.ceil(siegeBrief.armyCount/2)+') · Pusu sonrası zafer '+(siegeBrief.afterChance?odds98(siegeBrief.afterChance):'%0'),'Ambush '+siegeBrief.risk*100+'% · Loss 50% ('+Math.ceil(siegeBrief.armyCount/2)+') · Win after ambush '+(siegeBrief.afterChance?odds98(siegeBrief.afterChance):'0%')):siegeBrief.navalInfo?.blocked?L('Boğaz/deniz hattı kapalı — önce geçişi aç.','Strait/sea lane blocked.'):siegeBrief.subLeft>0?L(`İlçe desteği +%${Math.round(100*siegeBrief.subLeft/Math.max(1,provinceSubTotal(siegeBrief.id)))} (${siegeBrief.subLeft}/${provinceSubTotal(siegeBrief.id)} ilçe kaldı).`,`Sub-district support +${Math.round(100*siegeBrief.subLeft/Math.max(1,provinceSubTotal(siegeBrief.id)))}% (${siegeBrief.subLeft}/${provinceSubTotal(siegeBrief.id)} left).`):siegeBrief.tier==='high'?L('Ordu hazır! Kuşatmayı başlatabilirsin.','Army ready for siege!'):siegeBrief.tier==='mid'?L(`${siegeBrief.needMore?siegeBrief.needMore+' birlik daha veya ':''}Tarih +%15 önerilir.`,`${siegeBrief.needMore?'+'+siegeBrief.needMore+' squads or ':''}History +15% advised.`):L('Risk yüksek! Birlik eğit veya komşu ilçeye saldır.','High risk! Train more troops first.')}}</span>
            </div>
          </section>
        </div>
        <div class="win-foot row-foot wide-foot99">
          <button :class="siegeBrief.tier==='high'||siegeBrief.isFull?'':'gold'" @click="briefTargetId=0;modal='army'">
            <Shield :size="14"/> {{L('Kışla','Barracks')}} ({{siegeBrief.armyCount}}/{{capacity}})
          </button>
          <button v-if="!s.boost&&!quizLockedSession" class="mint" @click="returnToBriefId=briefTargetId;target=briefTargetId;briefTargetId=0;openModal('quiz')">
            <ScrollText :size="14"/> {{L('Tarih +%15','History +15%')}}
          </button>
          <button @click="briefTargetId=0;modal='targets'">
            <Flag :size="14"/> {{L('Sefer Listesi','Targets')}}
          </button>
          <button :disabled="!!siegeBrief.navalInfo?.blocked" :class="siegeBrief.navalInfo?.blocked?'danger-btn':siegeBrief.isIstanbul?'gold':siegeBrief.tier==='high'?'gold':siegeBrief.tier==='mid'?'mint':'danger-btn'" @click="confirmAttack">
            <Swords :size="14"/> {{siegeBrief.navalInfo?.blocked?L('Kapalı (%0)','Blocked (0%)'):(siegeBrief.isIstanbul||siegeBrief.tier==='high'?L('Kuşat','Besiege'):L('Saldır','Attack'))+' · '+(siegeBrief.sec===0?'ANINDA ⚡':clock(siegeBrief.sec))}}
          </button>
        </div>
      </div>
    </div>

    <!-- 11. CAPITAL POPULATION & GARRISON INSPECTOR MODAL (Item 17b) -->
    <div v-if="capitalInfoOpen" class="win-backdrop stage-panel" @click.self="capitalInfoOpen=false">
      <div class="game-win">
        <div class="win-head">
          <h3><Castle :size="18"/> {{L('Merkez Kale','Capital Castle')}} · <span data-no-i18n>{{district(s.capital||home)?.name}}</span></h3>
          <button type="button" class="win-x" @click="capitalInfoOpen=false"><X :size="16"/></button>
        </div>
        <div class="cap-stats-grid">
          <div class="cs-card"><small>{{L('ÜLKE NÜFUSU','REALM POPULATION')}}</small><b>{{realmPop.total.toLocaleString(lang==='en'?'en-US':'tr-TR')}} {{L('kişi','people')}}</b></div>
          <div class="cs-card"><small>{{L('KALE NÜFUSU','CASTLE POPULATION')}}</small><b>{{population.toLocaleString(lang==='en'?'en-US':'tr-TR')}} {{L('kişi','people')}}</b></div>
          <div class="cs-card"><small>GARNİZON ASKERİ</small><b>{{formatMen(totalMenInCastle)}} nefer ({{army}} {{armyScale.pluralLabel}})</b></div>
          <div class="cs-card"><small>KALE İŞÇİLERİ</small><b>{{Math.max(0,workers-s.jobs.length)}} boş / {{workers}} toplam</b></div>
          <div class="cs-card"><small>TOPLAM SAVUNMA</small><b>{{defense}} (+%{{regionDefPct}} Bölge Bonusu)</b></div>
          <div class="cs-card"><small>FETİH DURUMU</small><b>{{s.owned.length}}/973 İlçe · {{s.crowned.length}}/81 İl</b></div>
          <div class="cs-card"><small>DONANMA FİLOSU</small><b>{{myFleet.count}} Gemi (%{{myFleet.hullPct}} Dayanım)</b></div>
          <div class="cs-card"><small>{{L('BASKIN NÖBETİ','RAID WATCH')}}</small><b>{{s.firstCrowned.length===0 ? L('🛡️ Saldırmazlık Anlaşması (İlk il fethine kadar)','🛡️ Non-Aggression Pact (Until 1st province)') : s.world.raid ? L('⚔️ ŞU AN BASKIN VAR!','⚔️ UNDER ATTACK NOW!') : new Date(s.world.attackAt).toLocaleTimeString(L('tr-TR','en-US'),{hour:'2-digit',minute:'2-digit'}) + ' (' + left(s.world.attackAt) + ')'}}</b></div>
        </div>
        <div class="win-foot row-foot">
          <button class="mint" @click="capitalInfoOpen=false;openModal('ranks')"><MapPin :size="14"/> {{L('Başkent Taşı / Rütbe','Move Capital / Rank')}}</button>
          <button class="gold" @click="capitalInfoOpen=false;openBuilding('keep')"><Hammer :size="14"/> İç Kaleyi Yükselt</button>
        </div>
      </div>
    </div>

    <Harbor46 v-if="harborOpen46&&!w&&!s.march?.sea45" :s="s" :now="now" :keep="l.keep" :starter-port-exempt="starterPortExempt" :pending-target-id="pendingNavalTargetId" :pending-target-name="pendingNavalTargetId?district(pendingNavalTargetId)?.name||'':''" @close="harborOpen46=false;pendingNavalTargetId=0" @port="portBuild46" @design="shipDesign46" @select="shipSelect46" @repair="repairFleet70" @build-ship="buildShip70" @upgrade-fleet="upgradeFleetToTier3" @continue-siege="continuePendingNavalSiege"/>
    <CityCampaign44 v-if="cityOpen44&&!w" :s="s" :now="now" :available="cityAvailable44" :level="l.keep" @service="fleetService45" :focus="cityFocus44" @harbor="harborOpen46=true" @prepare="project44" @close="cityOpen44=false"/>
    <Medals44 v-if="medalsOpen44&&!w" :s="s" @claim="medalClaim44" @close="medalsOpen44=false"/>
    <CompetitionHub70 v-if="hubOpen&&!w" :key="hubVisit" :s="s" :entitlements="s.entitlements" :initial-tab="hubTab" @close="hubOpen=false" @buy="handleBuyPackage" @restore="handleRestorePurchases" @open-alliance="hubOpen=false;realm=true"/>

    <!-- 13. MOTIVATING NOTIFICATION-ENTRY BRIEFING (Item 20) -->
    <div v-if="notifyBrief" class="win-backdrop" @click.self="notifyBrief=null">
      <div class="game-win disc-win">
        <span class="disc-badge"><Swords :size="14"/> ACİL CEPHE HABERİ</span>
        <h3>{{notifyBrief.title}}</h3>
        <p>{{notifyBrief.body}}</p>
        <button class="gold full" @click="confirmNotifyBrief">{{notifyBrief.cta}}</button>
      </div>
    </div>

    <!-- March ambush -->
    <div v-if="ambushModal" class="win-backdrop" @click.self="ambushModal=null">
      <div class="game-win disc-win ambush-win">
        <span class="disc-badge"><AlertTriangle :size="14"/> {{L("DÜŞMAN PUSUSU!","ENEMY AMBUSH!")}}</span>
        <h3>{{ambushModal.rivalName}} · {{ambushModal.targetName}}</h3>
        <p>{{ambushModal.deep?L('Sınırdan sonraki 2. il derinliklerine girildiği için tüm ordu pusuya düşürüldü! (%50 kayıp) · Kayıp','Deep 2nd-province territory entered — full army ambushed! (50% loss) · Losses'):L('Tarih bonusu olmadan düşman toprağına girdik. Kayıp','Enemy territory entered without the history bonus. Losses')}} · <b>{{formatMen(ambushModal.lostMen)}} {{L('nefer','troops')}}</b>. {{ambushModal.wiped?L('Ordumuz dağıldı!','Army wiped out!'):L('Sağ kalanlar sefere devam ediyor.','Survivors continue their march.')}}</p>
        <button class="gold full" @click="ambushModal=null">{{L('Anlaşıldı','Understood')}}</button>
      </div>
    </div>

    <!-- 11. CAPITAL RELOCATION PROMPT MODAL (only after war screen dismissed!) -->
    <div v-if="!w && capitalPrompt && !discovery" class="win-backdrop" @click.self="capitalPrompt=null">
      <div class="game-win disc-win">
        <span class="disc-badge"><Crown :size="14"/> YENİ İL HÂKİMİYETİ</span>
        <h3>Başkenti {{capitalPrompt.province}} İline Taşı?</h3>
        <p><b>{{capitalPrompt.name}}</b> ({{capitalPrompt.province}}) seçildi. Ana kalenden <b>{{distance(s.capital||home,capitalPrompt.id)}} km</b> uzaklıkta. Başkenti buraya taşımayı onaylıyor musun? (Günde 1 kez, en fazla 300 km)</p>
        <div class="win-foot row-foot full">
          <button class="full" @click="capitalPrompt=null">Mevcut Başkentte Kal</button>
          <button class="gold full" @click="moveCapitalTo(capitalPrompt.id)"><MapPin :size="14"/> Başkenti Buraya Taşı</button>
        </div>
      </div>
    </div>

    <!-- 11. PER-CASTLE DISCOVERY CELEBRATION MODAL (only after war screen dismissed!) -->
    <div v-if="!w && discovery" class="win-backdrop" @click.self="discovery=null">
      <div class="game-win disc-win">
        <span class="disc-badge"><Sparkles :size="14"/> {{discovery.badge}}</span>
        <h3>{{discovery.title}}</h3>
        <p>{{discovery.detail}}</p>
        <button class="gold full" @click="discovery=null">Fetihlere Devam Et!</button>
      </div>
    </div>

    <!-- PERIODIC 5-SECOND ON-SCREEN STRATEGY TIP BANNER (Item 7) -->
    <div v-if="activeTip && !inBattleScreen && !w && !modal && !hubOpen" class="tip-banner70" @click="activeTip=''">
      <Sparkles :size="14"/>
      <span>{{activeTip}}</span>
      <X :size="13"/>
    </div>
  </div>

  <ChestOpenModal v-if="chestAnim" :key="chestAnim.id" :rewards="chestAnim.rewards" :remaining="s.chests" :batch-count="chestAnim.batchCount" @again="openChest" @open-all="openAllChests" @close="chestAnim=null"/>
  <GuidedTour79 :active="(tourOpen||!!coachStep)&&!w&&!hubOpen&&!intro&&!startScreen&&s.founded" :focus-step-id="coachStep" :modal-open="!!modal" @switch-view="v=>switchStage(v)" @do-action="handleTourAction" @close="closeTour"/>
  <Alliance22 v-if="realm" :s="s" :limits="bagCaps" :now="now" @close="realm=false" @open-ranks="realm=false;openHub('ranks')"/>
  <output v-if="notice && !inBattleScreen" class="toast-out">{{notice}}</output>
</div>

<!-- RARE GOLD BUYOUT ENVOY OFFER MODAL (~0.5% OF CASTLES!) -->
<Teleport to="body">
<div v-if="goldBuyoutModal" class="win-backdrop settings-back" @click.self="deferGoldBuyout()">
  <div class="game-win disc-win diplo-win">
    <span class="disc-badge"><Coins :size="14"/> 🪙 {{L('GİZLİ ELÇİ ANLAŞMASI','SECRET ENVOY OFFER')}} <template v-if="goldBuyoutModal.expiresAt">· {{left(goldBuyoutModal.expiresAt)}}</template></span>
    <h3>{{goldBuyoutModal.headline}}</h3>
    <p>{{goldBuyoutModal.message}}</p>
    <div class="win-costs mini">
      <span :class="{poor:s.bag[0]<(goldBuyoutModal.goldOffer||0)}"><Coins :size="14"/> {{L('Bedel:','Price:')}} {{goldBuyoutModal.goldOffer}} {{L('Altın','Gold')}} ({{L('Mevcut:','Have:')}} {{Math.floor(s.bag[0])}} · {{L('Depo:','Cap:')}} {{bagCaps[0]}})</span>
    </div>
    <div class="win-foot row-foot full wide-foot99">
      <button class="danger-btn" @click="rejectGoldBuyout()">⚔️ {{L('Reddet (Teklif Kapanır)','Reject Forever')}}</button>
      <button @click="deferGoldBuyout()">⏳ {{L('Sonra (24 sa)','Later (24h)')}}</button>
      <button class="gold" :disabled="s.bag[0]<(goldBuyoutModal.goldOffer||0)" @click="acceptGoldBuyout()">🪙 {{goldBuyoutModal.goldOffer}} {{L('Öde & Al','Pay & Take')}}</button>
    </div>
  </div>
</div>
</Teleport>

<!-- PEACEFUL ENVOY SURRENDER CELEBRATION MODAL (v0.73) -->
<Teleport to="body">
<div v-if="diplomacyModal" class="win-backdrop settings-back" @click.self="diplomacyModal=null">
  <div class="game-win disc-win diplo-win">
    <span class="disc-badge diplo-badge"><ScrollText :size="14"/> 🕊️ ELÇİ DİPLOMASİ ZAFERİ · SAVAŞSIZ TESLİM</span>
    <h3>{{diplomacyModal.outcome.headline}}</h3>
    <p>{{diplomacyModal.outcome.message}}</p>
    <div class="win-costs mini">
      <span v-for="(v,i) in diplomacyModal.paid" :key="i"><component :is="materials[i]" :size="12"/> +{{v}}</span>
      <span>✦ +{{diplomacyModal.outcome.xp}} XP</span>
    </div>
    <small v-if="diplomacyModal.crownedNow" class="ok-txt">👑 {{diplomacyModal.outcome.provinceName}} ili tamamen fethedildi (+1 İç Kale hakkı)!</small>
    <small class="win-sub">Barışçıl Elçi Fethi: <b>{{diplomacyModal.totalDiplomatic}} kale</b> · Tek damla kan dökülmeden sancağımıza katıldı.</small>
    <button class="gold full" @click="diplomacyModal=null">Fetihlere Devam Et!</button>
  </div>
</div>
</Teleport>

<!-- ENVOY RETURN REPORT: REFUSAL / WAR DECISION -->
<Teleport to="body">
<div v-if="envoyReturnModal" class="win-backdrop settings-back" @click.self="envoyReturnModal=null">
  <div class="game-win disc-win">
    <span class="disc-badge"><Swords :size="14"/> 🐎 {{L('ELÇİ GERİ DÖNDÜ · SAVAŞ KARARI','ENVOY RETURNED · WAR DECISION')}}</span>
    <h3>{{envoyReturnModal.headline}}</h3>
    <p>{{envoyReturnModal.message}}</p>
    <small class="win-sub">{{L('24 saatlik elçi yetkisi aktif. Teklif veya teslimiyet çıkmadı; kuşatma kararı size ait.','24h envoy mandate active. No offer or surrender; the siege decision is yours.')}}</small>
    <div class="win-foot row-foot full wide-foot99">
      <button @click="envoyReturnModal=null">{{L('Tamam','OK')}}</button>
      <button class="gold" @click="openEnvoyReturnSiege()">⚔️ {{L('Seferi Gör','View Siege')}}</button>
    </div>
  </div>
</div>
</Teleport>

<!-- RIVAL BOT GOLD-BRIBE TAKEOVER REPORT (up to 10 border sub-districts across Keep 1..81) -->
<Teleport to="body">
<div v-if="botBribeModal" class="win-backdrop settings-back" @click.self="botBribeModal=null">
  <div class="game-win disc-win uprising-win">
    <span class="disc-badge uprising-badge"><Coins :size="14"/> 🪙 {{L('KALE ALTINLA EL DEĞİŞTİRDİ','CASTLE LOST TO GOLD')}} ({{botBribeModal.lostCount>1?botBribeModal.lostCount+' '+L('kale','castles'):L('Toplam','Total')+' '+botBribeModal.count}})</span>
    <h3>{{botBribeModal.castleName}} · {{botBribeModal.provinceName}}</h3>
    <p>{{L(botBribeModal.rivalName+' beyliği bu kaleyi savaşsız altınla kendi tarafına çekti. '+botBribeModal.lootSummary,botBribeModal.rivalName+' acquired this castle with gold without battle. '+botBribeModal.lootSummary)}}</p>
    <small class="win-sub">{{L('Kazanılmış İç Kale hakları ve il geçmişi korundu. Dilersen tekrar saldırıp ilçeyi geri alabilirsin!','Earned Keep permits and province history are preserved. Attack to recapture it anytime!')}}</small>
    <div class="win-foot row-foot full wide-foot99">
      <button @click="botBribeModal=null">{{L('Tamam','OK')}}</button>
      <button class="danger-btn" @click="openBotBribeOnMap()">⚔️ {{L('Haritada Gör','View on Map')}}</button>
    </div>
  </div>
</div>
</Teleport>

<!-- URGENT NEW UPRISING / SPLINTER STRUCTURE CRISIS MODAL (v0.72) -->
<Teleport to="body">
<div v-if="uprisingAlert" class="win-backdrop settings-back" @click.self="uprisingAlert=null">
  <div class="game-win disc-win uprising-win">
    <span class="disc-badge uprising-badge"><Flame :size="14"/> {{uprisingAlert.headline}}</span>
    <h3>{{uprisingAlert.uprising.name}} · {{uprisingAlert.uprising.provinceName}}</h3>
    <p>{{uprisingAlert.body}}</p>
    <small class="win-sub">Anadolu’daki ayaklanmaları bastırmadan Kostantiniyye’ye son taarruz açılamaz!</small>
    <div class="win-foot row-foot full">
      <button class="full" @click="uprisingAlert=null">Daha Sonra</button>
      <button class="danger-btn full" @click="focusUprising(uprisingAlert.takenIds[0])"><Swords :size="15"/> Haritada Gör &amp; Geri Al →</button>
    </div>
  </div>
</div>
</Teleport>

<!-- GRAND FINALE "TEBRİKLER HÜNKÂRIM!" FATİH CELEBRATION SCREEN (v0.72) -->
<Teleport to="body">
  <FatihFinale72
    v-if="fatihFinaleOpen"
    :dynasty-name="s.hanlik"
    :rank-title="rank.current.title"
    :completed-regions="completedRegions(s.crowned)"
    :conquered-castles="s.owned.length"
    :conquered-provinces="s.crowned.length"
    :uprisings-crushed="s.uprising.defeated"
    :medals-count="s.medals44.length"
    :max-men="Math.max(s.record44.maxMen||0,totalMenInCastle)"
    :keep-level="l.keep"
    @close="fatihFinaleOpen=false"
    @share="shareFatihVictory"
  />
</Teleport>

<!-- IN-GAME NEW GAME CONFIRMATION DIALOG (WORKS FROM BOTH MENU AND IN-GAME!) -->
<Teleport to="body">
<div v-if="confirmResetOpen" class="win-backdrop settings-back" @click.self="confirmResetOpen=false">
  <div class="game-win disc-win">
    <span class="disc-badge"><AlertTriangle :size="14"/> YENİ HANLIK KURULUŞU</span>
    <h3>Yeni Oyun Başlatılsın mı?</h3>
    <p>Mevcut <b>{{s.hanlik||'Hanlığın'}}</b> ({{s.owned.length}} kale) sıfırlanacak ve baştan yeni bir Hanlık kuracaksın. Satın aldığın kalıcı paketlerin korunur ve mevcut ilerlemenin bir yedeği cihazda saklanır.</p>
    <div class="win-foot row-foot full">
      <button class="full" @click="confirmResetOpen=false">Vazgeç</button>
      <button class="danger-btn full" @click="executeNewGame">Evet, Yeni Oyun Başlat</button>
    </div>
  </div>
</div>
</Teleport>

<!-- GRANULAR AUDIO & NOTIFICATION SETTINGS MODAL (ACCESSIBLE FROM MENU, HUD & DIVAN!) -->
<Teleport to="body">
<div v-if="settingsOpen" class="win-backdrop settings-back" @click.self="settingsOpen=false">
  <div class="game-win wide-win settings-win" role="dialog" aria-label="Ayarlar">
    <div class="win-head">
      <h3><Settings :size="18"/> Ayarlar · Ses &amp; Bildirim Tercihleri</h3>
      <button type="button" class="win-x" @click="settingsOpen=false"><X :size="17"/></button>
    </div>
    <div class="settings-grid">
      <!-- LEFT: AUDIO CHANNELS -->
      <section class="win-box">
        <h4><Volume2 :size="15"/> Ses Ayarları</h4>
        <label class="set-row master" @click.prevent="toggleSound()">
          <div><b>Ana Ses (Tümü)</b><small>Oyundaki tüm ses ve müzikleri açar veya kapatır</small></div>
          <span class="sw" :class="{on:soundEnabled}"><i></i></span>
        </label>
        <label class="set-row" :class="{dim:!soundEnabled}" @click.prevent="toggleMusic()">
          <div><b>Osmanlı &amp; Savaş Müzikleri</b><small>Mehter marşları, kale, sefer ve savunma müzikleri</small></div>
          <span class="sw" :class="{on:soundEnabled&&musicEnabled}"><i></i></span>
        </label>
        <label class="set-row" :class="{dim:!soundEnabled}" @click.prevent="toggleAudioPref('voices')">
          <div><b>Türkçe Savaş Nidaları</b><small>Allah Allah, Hücum, Saldırın, Ateş, Şahi Topu, Kaleyi Koruyun</small></div>
          <span class="sw" :class="{on:soundEnabled&&audioPrefs.voices}"><i></i></span>
        </label>
        <label class="set-row" :class="{dim:!soundEnabled}" @click.prevent="toggleAudioPref('combatSfx')">
          <div><b>Savaş &amp; Silah Efektleri</b><small>Top, Şahi, tüfek, kılıç, süvari, borazan ve zafer sesleri</small></div>
          <span class="sw" :class="{on:soundEnabled&&audioPrefs.combatSfx}"><i></i></span>
        </label>
        <label class="set-row" :class="{dim:!soundEnabled}" @click.prevent="toggleAudioPref('weather')">
          <div><b>Hava Durumu Sesleri</b><small>Yağmur, fırtına, rüzgar ve güneşli ortam sesleri</small></div>
          <span class="sw" :class="{on:soundEnabled&&audioPrefs.weather}"><i></i></span>
        </label>
        <label class="set-row" :class="{dim:!soundEnabled}" @click.prevent="toggleAudioPref('uiSfx')">
          <div><b>Arayüz &amp; Buton Sesleri</b><small>Tıklama, altın, sandık ve inşaat bildirim sesleri</small></div>
          <span class="sw" :class="{on:soundEnabled&&audioPrefs.uiSfx}"><i></i></span>
        </label>
      </section>

      <!-- RIGHT: NOTIFICATION CATEGORIES + GENERAL -->
      <section class="win-box">
        <h4><Bell :size="15"/> Bildirim Ayarları</h4>
        <label class="set-row master" @click.prevent="bell()">
          <div><b>Genel Bildirimler</b><small>Cihaz bildirimlerini topluca açar veya kapatır</small></div>
          <span class="sw" :class="{on:s.bell}"><i></i></span>
        </label>
        <label class="set-row" :class="{dim:!s.bell}" @click.prevent="toggleNotifyPref('raids')">
          <div><b>Baskın &amp; Kale Saldırısı</b><small>Rakipler kalene saldırdığında acil uyarı gönder</small></div>
          <span class="sw" :class="{on:s.bell&&s.notifyPrefs.raids}"><i></i></span>
        </label>
        <label class="set-row" :class="{dim:!s.bell}" @click.prevent="toggleNotifyPref('march')">
          <div><b>Ordu Varışı &amp; Kuşatma</b><small>Ordun hedef kaleye ulaştığında haber ver</small></div>
          <span class="sw" :class="{on:s.bell&&s.notifyPrefs.march}"><i></i></span>
        </label>
        <label class="set-row" :class="{dim:!s.bell}" @click.prevent="toggleNotifyPref('build')">
          <div><b>İnşaat &amp; Tersane Bitişi</b><small>Kale binaları, liman ve gemi planları bitince bildir</small></div>
          <span class="sw" :class="{on:s.bell&&s.notifyPrefs.build}"><i></i></span>
        </label>
        <label class="set-row" :class="{dim:!s.bell}" @click.prevent="toggleNotifyPref('train')">
          <div><b>Asker Eğitimi</b><small>Kışladaki birliklerin eğitimi tamamlanınca bildir</small></div>
          <span class="sw" :class="{on:s.bell&&s.notifyPrefs.train}"><i></i></span>
        </label>
        <label class="set-row" :class="{dim:!s.bell}" @click.prevent="toggleNotifyPref('daily')">
          <div><b>İzci, Keşif &amp; Günlük Görev</b><small>İzci dönüşü, keşif ve günlük ödül hatırlatmaları</small></div>
          <span class="sw" :class="{on:s.bell&&s.notifyPrefs.daily}"><i></i></span>
        </label>
        <label class="set-row" :class="{dim:!s.bell}" @click.prevent="toggleNotifyPref('quietHours')">
          <div><b>{{L('Gece Bildirimlerini Kapat (22:00–08:00)','Quiet Hours (22:00–08:00)')}}</b><small>{{L('22:00–08:00 arası bildirim gönderilmez','No notifications sent between 22:00 and 08:00')}}</small></div>
          <span class="sw" :class="{on:s.bell&&s.notifyPrefs.quietHours}"><i></i></span>
        </label>
        <div class="set-extra">
          <div class="set-row lang-set-row">
            <div><b>{{L('Oyun Dili / Language','Game Language / Dil')}}</b><small>{{L('İl ve ilçe adları korunur; tüm menü ve metinler anında değişir','Turkish province & district names stay authentic; all UI switches instantly')}}</small></div>
            <div class="lang-pills">
              <button type="button" :class="{on:lang==='tr'}" @click="setLang('tr')">🇹🇷 TR</button>
              <button type="button" :class="{on:lang==='en'}" @click="setLang('en')">🇬🇧 EN</button>
            </div>
          </div>
          <label class="set-row" @click.prevent="s.tipsMuted=!s.tipsMuted">
            <div><b>5 sn İpucu Bilgi Panosu</b><small>Oyun içi püf noktası ipuçlarını göster</small></div>
            <span class="sw" :class="{on:!s.tipsMuted}"><i></i></span>
          </label>
          <label class="set-row" @click.prevent="toggleMotion()">
            <div><b>Pil Tasarrufu Modu</b><small>Arka plan hareketlerini azaltır</small></div>
            <span class="sw" :class="{on:motionPaused}"><i></i></span>
          </label>
        </div>
      </section>
    </div>
    <div class="win-foot row-foot">
      <button v-if="native?.privacy" @click="native.privacy()">Reklam Gizliliği</button>
      <button class="gold" style="margin-left:auto" @click="settingsOpen=false">Kaydet ve Kapat</button>
    </div>
  </div>
</div>
</Teleport>
</template>

<style>
/* Global copy-protection across the game UI (Item 11) — only inputs/codes selectable! */
*{box-sizing:border-box;touch-action:manipulation;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
input,textarea,code{user-select:text;-webkit-user-select:text}
.ist-top-pill{display:inline-flex;align-items:center;gap:4px;padding:calc(4px * var(--ui-scale)) calc(9px * var(--ui-scale));border-radius:999px;background:linear-gradient(135deg,#6f2630,#36161f);border:1px solid #f0b063;color:#ffe6aa;font-size:var(--fs-xs);white-space:nowrap}
.ist-top-pill.ready{background:linear-gradient(135deg,#cf8c2c,#7b3b18);border-color:#fff2b8}
.ist-top-pill em{font-style:normal;color:#9cf2cb;font-weight:800}
.weather-pill{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;background:#0c2b35;border:1px solid #3c6a72;color:#dfeff0;font-size:var(--fs-xs);font-weight:700;white-space:nowrap}
.dock-tile.meydan-tile{background:linear-gradient(155deg,#4f3a1b,#231d12);border-color:#f2c265;color:#ffebb0}
.build-win-fixed{width:min(calc(820px * var(--ui-scale)),calc(100% - 8px)) !important;height:min(calc(430px * var(--ui-scale)),calc(var(--vh,100vh) - var(--inset-top) - var(--inset-bottom) - 16px)) !important;overflow:hidden !important}
.build-win-fixed .build-split{flex:1;min-height:0;overflow:hidden}
.build-win-fixed .build-list,.build-win-fixed .build-detail{overflow-y:auto;min-height:0}
.bld-info-card{padding:8px 10px;border-radius:10px;background:#0a2630;border:1px solid #356069;display:grid;gap:6px}
.bld-purpose{margin:0;font-size:11.5px;color:#d6ece5;line-height:1.35}
.bld-stat-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.bld-stat-grid>div{padding:5px 7px;border-radius:8px;background:#061a21;border:1px solid #2b4f56}
.bld-stat-grid small{display:block;font-size:9.5px;color:#94bfb6;font-weight:700}
.bld-stat-grid b{display:block;font-size:11px;color:#ffe6a5;margin-top:2px}
.bld-stat-grid .next-gain{border-color:#4ea18a;background:rgba(20,94,81,.24)}
.bld-stat-grid .next-gain b{color:#8cf2c8}
.ad-inline-row{display:flex;gap:6px;flex-wrap:wrap}.ad-inline-row button{flex:1;font-size:11.5px;padding:6px 8px}
.map-action-card{position:absolute;right:10px;top:10px;z-index:12;width:min(310px,calc(100% - 20px));padding:10px 12px;border-radius:13px;background:rgba(8,29,37,.96);border:1px solid #e6b865;box-shadow:0 12px 32px rgba(0,0,0,.65);display:grid;gap:7px}
.mac-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}
.mac-head b{display:block;font-size:13.5px;color:#ffe49c}.mac-head small{color:#9bc7be;font-weight:500}
.mac-head span{display:block;font-size:11px;color:#cde4dd;margin-top:2px}
.mac-titles{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}
.mac-titles em{font-style:normal;padding:1px 7px;border-radius:999px;background:rgba(244,200,117,.16);border:1px solid rgba(244,200,117,.45);color:#ffe29a;font-size:10px;font-weight:800}
.mac-titles em.crown{background:linear-gradient(135deg,#ffe294,#d48e31);border-color:#fff2c2;color:#271404}
.mac-envoy-tag{display:inline-flex;align-items:center;gap:4px;margin-top:4px;padding:2px 8px;border-radius:999px;font-size:10.5px;font-weight:800;background:rgba(255,216,122,.14);border:1px solid rgba(255,216,122,.5);color:#ffe296}
.mac-envoy-tag.sent{background:rgba(82,226,174,.18);border-color:#68f2c2;color:#a5ffe0}
.mac-envoy-tag.busy{background:rgba(104,218,245,.18);border-color:#7ce5ff;color:#c2f4ff}
.lang-hud-btn{font-size:11px !important;font-weight:900;min-width:30px;color:#ffe296 !important}
.lang-set-row{cursor:default}
.lang-pills{display:inline-flex;gap:4px;flex-shrink:0}
.lang-pills button{padding:4px 9px;min-height:26px;border-radius:8px;border:1px solid #3c6a74;background:#0a222b;color:#cde4dd;font-size:11px;font-weight:800;cursor:pointer}
.lang-pills button.on{background:linear-gradient(135deg,#ffe296,#d48f32);border-color:#fff2bf;color:#261405}
.mac-far{margin:0;display:flex;align-items:flex-start;gap:6px;padding:6px 8px;border-radius:8px;background:rgba(168,54,44,.28);border:1px solid #ff947c;font-size:11.5px;color:#ffe1d8}
.mac-btns{display:flex;gap:6px;flex-wrap:wrap}.mac-btns button{flex:1;padding:6px 9px;font-size:12px}
.cap-stats-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
.cs-card{padding:8px 10px;border-radius:10px;background:#082027;border:1px solid #325a62}.cs-card small{display:block;font-size:10px;color:#99c4bc;font-weight:700}.cs-card b{display:block;font-size:12.5px;color:#ffe6a5;margin-top:2px}
.ambush-win{border-color:#ff7e66 !important;background:radial-gradient(ellipse at top,#572024,#0d1b22 70%) !important}
.tip-banner70{position:fixed;top:max(44px,calc(var(--inset-top) + 40px));right:max(10px,var(--inset-right));left:auto;transform:none;z-index:55;display:inline-flex;align-items:center;gap:6px;max-width:min(300px,62vw);padding:5px 10px;border-radius:10px;background:rgba(10,36,44,.94);border:1px solid rgba(244,200,117,.65);color:#ffefc9;font-size:10.5px;font-weight:700;box-shadow:0 8px 22px rgba(0,0,0,.55);cursor:pointer}
.tip-banner70 svg:first-child{color:#ffd97a;flex-shrink:0}
.tip-banner70 span{line-height:1.25}
.settings-back{z-index:110 !important}
.settings-win{max-height:calc(var(--vh,100vh) - var(--inset-top) - var(--inset-bottom) - 18px) !important}
.settings-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;min-height:0;overflow-y:auto}
.set-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 9px;border-radius:10px;background:#071d24;border:1px solid #2b5058;cursor:pointer;transition:opacity .15s}
.set-row.master{background:rgba(244,200,117,.14);border-color:rgba(244,200,117,.5)}
.set-row.dim{opacity:.48}
.set-row div{min-width:0;flex:1}
.set-row b{display:block;font-size:var(--fs-xs);color:#fff2d4;line-height:1.2}
.set-row small{display:block;font-size:var(--fs-2xs);color:#a0c8c0;line-height:1.25;margin-top:1px}
.set-extra{display:grid;gap:6px;padding-top:4px;border-top:1px solid rgba(255,255,255,.1)}
.sw{position:relative;width:40px;height:22px;border-radius:999px;background:#1c3840;border:1px solid #487078;flex-shrink:0;transition:background .18s}
.sw i{position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#c4dad5;transition:transform .18s,background .18s}
.sw.on{background:#1f7a62;border-color:#78f0c6}
.sw.on i{transform:translateX(18px);background:#fff5d4}
@media(max-width:640px){.settings-grid{grid-template-columns:1fr}}
html,body,#app{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:#071a21;color:#fff0ce;font:var(--fs-md) var(--font-ui);-webkit-text-size-adjust:100%;text-size-adjust:100%}
button{font:700 var(--fs-sm) var(--font-ui);cursor:pointer;color:inherit;background:#13353d;border:1px solid #3f6668;border-radius:var(--btn-r);padding:var(--btn-py) var(--btn-px);min-height:var(--btn-h-sm);display:inline-flex;align-items:center;justify-content:center;gap:var(--gap-sm)}
button:active{transform:scale(.97)}button:disabled{opacity:.52;cursor:default}
.gold,.on{background:linear-gradient(135deg,#ffe096,#d8983f);color:#2a1808;border-color:#ffe5a8}
.mint{background:#145e51;border-color:#4ea18a;color:#eafff5}
.poor{color:#ff9482 !important}

.game-viewport{display:flex;flex-direction:column;width:100%;width:var(--vw,100vw);height:100%;height:100vh;height:var(--vh,100dvh);overflow:hidden;background:radial-gradient(ellipse at top,#1c464c,#071920 70%)}
.hud-top-bar{display:flex;align-items:center;gap:var(--gap-sm);padding:max(4px,var(--inset-top)) max(10px,var(--inset-right)) 4px max(10px,var(--inset-left));background:rgba(7,26,33,.96);border-bottom:1px solid rgba(244,200,117,.35);z-index:20;flex-shrink:0;flex-wrap:nowrap;overflow:hidden;contain:layout style}
.hud-pinned{display:flex;align-items:center;gap:var(--gap-xs);flex-shrink:0;padding-right:6px;border-right:1px solid rgba(244,200,117,.28);box-shadow:6px 0 10px -6px rgba(0,0,0,.65);z-index:2}
.hud-scroll{display:flex;align-items:center;justify-content:space-between;gap:var(--gap-sm);flex:1;min-width:0;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch;scroll-behavior:smooth}
.hud-scroll::-webkit-scrollbar{display:none}
.hud-brand,.hud-resources,.hud-actions{display:flex;align-items:center;gap:var(--gap-xs);flex-shrink:0}
.rank-chip{padding:calc(4px * var(--ui-scale)) calc(9px * var(--ui-scale));border-radius:999px;background:linear-gradient(135deg,#204f52,#0e2d34);border-color:rgba(244,200,117,.55);color:#ffe4a0;font-size:var(--fs-sm);white-space:nowrap}
.rank-chip em{font-style:normal;color:#99e6cf;margin-left:4px;font-weight:600}
.xp-bar{display:inline-block;width:calc(32px * var(--ui-scale));height:5px;border-radius:999px;background:#071b21;overflow:hidden}
.xp-bar b{display:block;height:100%;background:linear-gradient(90deg,#f5c463,#8cf0c8)}
.conq-pill{display:inline-flex;align-items:center;gap:4px;padding:calc(4px * var(--ui-scale)) calc(8px * var(--ui-scale));border-radius:999px;background:#0c2a32;border:1px solid #355a5e;font-size:var(--fs-xs);font-weight:700;color:#ffe6aa;white-space:nowrap}
.boost-pill{display:inline-flex;align-items:center;gap:4px;padding:calc(3px * var(--ui-scale)) calc(8px * var(--ui-scale));border-radius:999px;background:linear-gradient(135deg,#186a55,#0f4439);border:1px solid #78efc6;font-size:var(--fs-xs);font-weight:800;color:#c7ffea;white-space:nowrap;box-shadow:0 0 12px rgba(120,239,198,.28)}
.treasury-head{flex-wrap:nowrap;gap:6px}
.treasury-head h3{white-space:nowrap;flex-shrink:0}
.treasury-ad-group{display:inline-flex;align-items:center;gap:4px;margin-left:auto;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;min-width:0}
.treasury-ad-group::-webkit-scrollbar{display:none}
.treasury-ad-group button{white-space:nowrap;flex-shrink:0;min-height:26px;padding:3px 7px;font-size:11px}
.tr-quota{font-size:10px;color:#9fd3c8;font-weight:700;white-space:nowrap;flex-shrink:0;padding:0 3px}
.ad-gold-btn,.ad-chest-btn{padding:4px 10px;font-size:11.5px;white-space:nowrap}
.pop-gold-btn{margin-top:4px;padding:4px 10px;font-size:11.5px;width:max-content}
.res-btn{display:inline-flex;align-items:center;gap:4px;padding:calc(4px * var(--ui-scale)) calc(8px * var(--ui-scale));border-radius:8px;background:#0b242c;border:1px solid #355e63;font-size:var(--fs-sm);color:#ffd484;white-space:nowrap}
.res-btn b{color:#fff4dc}
.res-btn b small{font-weight:500;color:#9bc5be;font-size:var(--fs-2xs)}
.res-btn.cap-full{border-color:#ff8b6b;background:#3a191c}
.res-btn.cap-full b{color:#ffc2ad}
.res-btn.icon-only-res{position:relative;padding:5px 7px;min-width:30px;justify-content:center}
.res-dot{position:absolute;right:2px;top:2px;width:6px;height:6px;border-radius:999px;background:#4ee6b4}
.res-dot.full{background:#ffd25c;box-shadow:0 0 6px #ffd25c}
.res-dot.low{background:#ff6b6b;box-shadow:0 0 6px #ff6b6b}
.alert-pill.compact{padding:4px 7px;cursor:pointer;gap:2px}
.alert-pill .dot-tag{font-size:10px;font-weight:900;color:#ffe49c}
.march-promo-wrap{flex-shrink:0;z-index:18;display:flex;align-items:center;justify-content:flex-end;gap:5px;margin:2px 4px 3px;transition:all .26s ease}
.march-promo-wrap .march-promo-bar{flex:1;margin:0;animation:promoSlideIn .22s ease-out}
.mp-toggle-pill{flex-shrink:0;display:inline-flex;align-items:center;gap:4px;padding:4px 9px;min-height:28px;border-radius:999px;font-size:11px;font-weight:800;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,.45)}
@keyframes promoSlideIn{from{opacity:0;transform:translateX(28px)}to{opacity:1;transform:translateX(0)}}
.invite-box{display:grid;gap:5px;padding-top:6px;border-top:1px solid rgba(255,255,255,.12)}
.inv-top{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11.5px;color:#ffe4a0}
.inv-top code{background:#061a21;padding:2px 6px;border-radius:6px;color:#8cf0c8;font-weight:800}
.inv-top button{padding:4px 9px;font-size:11px}
.inv-redeem{display:flex;gap:5px}
.inv-redeem input{flex:1;min-width:0;padding:5px 8px;border-radius:8px;border:1px solid #3e676b;background:#061a21;color:#fff2d4;font-size:11.5px}
.inv-redeem button{padding:4px 9px;font-size:11px;white-space:nowrap}
.collect-chip{padding:4px 9px;border-radius:999px;background:linear-gradient(135deg,#ffe28a,#e2a038);color:#231405;border-color:#fff2c2;font-size:11.5px;white-space:nowrap}
.icon-btn{padding:5px 7px;min-height:30px;border-radius:9px}
.ally-btn,.store-top-btn{padding:4px 9px;font-size:11.5px;gap:4px;white-space:nowrap}
.march-promo-bar{flex-shrink:0;z-index:18;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px 8px;margin:2px 4px 3px;border-radius:10px;background:linear-gradient(90deg,rgba(45,27,12,.96),rgba(13,42,48,.96));border:1px solid rgba(255,212,115,.65);box-shadow:0 4px 14px rgba(0,0,0,.45);overflow-x:auto;scrollbar-width:none}
.mp-label{display:inline-flex;align-items:center;gap:4px;font-size:var(--fs-2xs);color:#ffe4a0;white-space:nowrap;flex-shrink:0}
.mp-items{display:flex;align-items:center;gap:5px;flex:1;min-width:0;overflow-x:auto;scrollbar-width:none}
.mp-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;background:rgba(255,224,140,.14);border:1px solid rgba(255,212,115,.48);color:#fff1cc;font-size:var(--fs-2xs);white-space:nowrap;flex-shrink:0}
.mp-chip small{color:#8cf0c8;font-weight:800}
.mp-cta{padding:3px 9px;font-size:var(--fs-2xs);border-radius:999px;white-space:nowrap;flex-shrink:0}
.div-badge{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;font-size:11px;width:max-content;border:1px solid rgba(255,255,255,.18);background:#082027;color:#d6ece5}
.div-badge.div-high{border-color:#78efc6;background:rgba(20,94,81,.48);color:#c7ffea}
.div-badge.div-mid{border-color:#ffd878;background:rgba(138,94,28,.45);color:#ffeeb3}
.div-badge.div-neutral{border-color:#688b8d;color:#cde4dd}
.div-badge.div-low{border-color:#ff8f7c;background:rgba(128,36,42,.52);color:#ffd4cc}
.naval-brief-card{display:grid;gap:4px;padding:6px 9px;border-radius:10px;background:rgba(10,44,58,.72);border:1px solid #4ba5b8;font-size:11px;color:#d6f0f7}
.naval-brief-card.nc-contested{border-color:#f5b95b;background:rgba(76,46,12,.62);color:#ffe9bf}
.naval-brief-card.nc-blocked{border-color:#ff7e66;background:rgba(98,22,26,.78);color:#ffd8d0}
.nb-head{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.nb-reason{margin:0;line-height:1.3;font-size:11px}
.nb-reason.blocked{font-weight:800;color:#ffc2b8}
.nb-stats{display:flex;flex-wrap:wrap;gap:8px;font-size:10.5px;color:#bfeaf5}
.nb-stats b{color:#ffe49c}
.ist-opt-note{display:flex;align-items:center;gap:5px;color:#ffe4a0 !important;background:rgba(92,58,18,.38);border:1px solid rgba(255,212,115,.4);border-radius:8px;padding:4px 8px;margin-top:-2px}
.ist-mystery-bar i{width:100% !important;background:repeating-linear-gradient(45deg,#c98a32,#c98a32 8px,#6b4214 8px,#6b4214 16px) !important;opacity:.82}
.win-guide-strip{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 8px;border-radius:8px;background:rgba(16,66,74,.65);border:1px solid rgba(120,239,198,.32);font-size:11px;line-height:1.3;color:#d6f5ec;flex-shrink:0}
.win-guide-strip span{display:flex;align-items:center;gap:5px;min-width:0}
.win-guide-strip svg,.build-suggest-bar svg{flex-shrink:0}
.wg-x{padding:2px 4px;min-height:20px;border-radius:6px;background:rgba(0,0,0,.3);border-color:rgba(255,255,255,.2);color:#d6f5ec;flex-shrink:0}
.build-suggest-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 9px;border-radius:9px;background:rgba(92,58,18,.52);border:1px solid rgba(255,212,115,.55);font-size:11.5px;color:#ffe9b8;flex-shrink:0}
.build-suggest-bar span{display:flex;align-items:center;gap:5px;min-width:0}
.build-suggest-bar button{padding:3px 9px;min-height:24px;font-size:11px;white-space:nowrap;flex-shrink:0}
.keep-req-strip{display:grid;gap:4px;padding:6px 8px;border-radius:9px;background:rgba(120,42,24,.32);border:1px solid rgba(255,152,110,.45);color:#ffd7c2}
.keep-req-strip small{font-size:10.5px;line-height:1.25}
.keep-req-chips{display:flex;flex-wrap:wrap;gap:4px}
.kr-chip{min-height:24px !important;padding:2px 8px !important;font-size:10.5px !important;border-radius:999px !important;background:rgba(36,22,18,.88) !important;border:1px solid rgba(255,180,120,.5) !important;color:#ffe6b5 !important}

/* INSTANT TAP-TO-EXPLAIN INFO POPOVER */
.info-popover{position:fixed;top:44px;left:50%;transform:translateX(-50%);z-index:65;display:flex;align-items:flex-start;gap:10px;max-width:min(520px,92vw);padding:9px 13px;border-radius:13px;background:rgba(9,33,41,.97);border:1px solid #f4c875;box-shadow:0 12px 32px rgba(0,0,0,.65);cursor:pointer;color:#fff2d4}
.info-pop-body{display:grid;gap:2px}
.info-pop-body strong{font-size:13px;color:#ffe49c}
.info-pop-body p{margin:0;font-size:12px;line-height:1.35;color:#d6ece5}
.info-pop-body small{font-size:11px;color:#8cf0c8;font-weight:700}

/* 3-COLUMN FULL-VIEWPORT WORLD STAGE (LEFT DOCK | STAGE-MAIN | RIGHT DOCK) */
.world-stage{position:relative;flex:1;min-height:0;overflow:hidden;display:flex;align-items:stretch;justify-content:space-between;background:#06171e}
.stage-main{flex:1;min-width:0;min-height:0;height:100%;display:flex;flex-direction:column;overflow:hidden}
.canvas-center{flex:1;min-width:0;min-height:0;display:flex;align-items:center;justify-content:center;padding:4px;contain:layout paint style}
.canvas-center .diorama{width:100%;height:100%;display:flex;align-items:center;justify-content:center;border-radius:12px;overflow:hidden;border:1px solid rgba(244,200,117,.36);background:#1f3827}
.canvas-center .diorama > svg{width:100%;height:100%;max-width:100%;max-height:100%}
.canvas-center.map-fill .world{width:100%;height:100%;display:flex;flex-direction:column}
.canvas-center.map-fill .world > svg{flex:1;min-height:0;width:100%;height:100%}

/* DEDICATED NON-OVERLAPPING TOP STATUS STRIP ABOVE CANVAS (NEVER COLLIDES WITH BUILDING BADGES) */
.top-alerts{flex-shrink:0;z-index:18;display:flex;flex-wrap:nowrap;align-items:center;gap:5px;padding:3px 4px 1px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.alert-pill{flex-shrink:0;white-space:nowrap;display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;font-size:var(--fs-xs);font-weight:700;background:rgba(10,36,42,.95);border:1px solid rgba(244,200,117,.5);color:#fff2d4;box-shadow:0 3px 10px rgba(0,0,0,.35)}
.alert-pill.raid{background:#8f2c2f;border-color:#ff9675}
.alert-pill.march{background:#124d47;border-color:#68dfbe}
.alert-pill.job-pill{cursor:pointer;background:rgba(20,56,62,.92)}
.mini-x{padding:2px 8px;font-size:var(--fs-2xs);border-radius:999px;background:rgba(0,0,0,.35);border-color:rgba(255,255,255,.25)}

/* RESPONSIVE FULL-HEIGHT SIDE DOCKS (LINEAR SCALE + REAL CUTOUT/NAV SAFE AREA) */
.edge-dock{width:calc(var(--dock-w) + var(--inset-left));flex-shrink:0;height:100%;z-index:19;display:flex;flex-direction:column;justify-content:space-between;gap:var(--gap-sm);padding:var(--gap-sm) var(--gap-xs) max(var(--gap-sm),var(--inset-bottom));contain:layout style}
.edge-dock.left{width:calc(var(--dock-w) + var(--inset-left));padding-left:max(6px,var(--inset-left))}
.edge-dock.right{width:calc(var(--dock-w) + var(--inset-right));padding-right:max(6px,var(--inset-right))}
.dock-tile{position:relative;flex:1;min-height:0;width:100%;flex-direction:column;padding:var(--gap-sm) var(--gap-xs);gap:calc(3px * var(--ui-scale));border-radius:calc(12px * var(--ui-scale));background:rgba(10,34,42,.95);border:1px solid rgba(244,200,117,.45);color:#f3e6c8;font-size:var(--fs-xs);box-shadow:0 6px 18px rgba(0,0,0,.42)}
.dock-tile svg{width:calc(20px * var(--ui-scale));height:calc(20px * var(--ui-scale));flex-shrink:0}
.dock-tile.primary{background:linear-gradient(155deg,#276661,#12393d);border-color:#ffd782;color:#ffefbc}
.dock-tile.istanbul-tile{background:linear-gradient(155deg,#5e252e,#2b151e);border-color:#f0a860;color:#ffe6b0}
.dock-tile.istanbul-tile.ready{background:linear-gradient(155deg,#c98628,#7a3c19);border-color:#fff0b2}
.dock-tile.active{border-color:#fff0b5;box-shadow:0 0 0 2px rgba(255,224,140,.5)}
.dock-tile.boosted{border-color:#78efc6}
.dock-tile em{font-style:normal;font-size:var(--fs-2xs);padding:1px calc(6px * var(--ui-scale));border-radius:999px;background:rgba(0,0,0,.4);color:#ffe099;white-space:nowrap}
.dock-tile .dot{position:absolute;top:5px;right:5px;width:8px;height:8px;border-radius:50%;background:#ff6c54}

/* FULL-BLEED WIDE-SCREEN BATTLE */
.battle-fullscreen{position:relative;flex:1;min-height:0;overflow:hidden;padding:3px max(5px,var(--inset-right)) max(3px,var(--inset-bottom)) max(5px,var(--inset-left));display:flex;flex-direction:column;gap:3px;width:100%;contain:layout paint style}
.battle-topbar{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-shrink:0;width:100%;min-width:0;padding:0 2px}
.battle-exit46{display:flex;align-items:center;gap:5px;flex-shrink:0}
.battle-exit46 button,.battle-return46{background:#153846;color:#ffdf9a;border:1px solid #c6a05e;padding:3px 9px;min-height:var(--btn-h-sm);border-radius:8px;font-size:var(--fs-xs);white-space:nowrap}
.battle-return46{position:fixed;left:50%;transform:translateX(-50%);top:calc(var(--inset-top) + 46px);z-index:42}
.salvo-btn{padding:3px 10px;min-height:var(--btn-h-sm);font-size:var(--fs-xs);border-radius:999px;white-space:nowrap}

/* ZERO-SCROLL LANDSCAPE FLOATING GAME WINDOWS */
.win-backdrop{position:fixed;inset:0;z-index:45;display:grid;place-items:center;padding:max(6px,var(--inset-top)) max(8px,var(--inset-right)) max(6px,var(--inset-bottom)) max(8px,var(--inset-left));background:rgba(3,14,19,.78)}
.game-win{width:min(calc(580px * var(--ui-scale)),calc(100% - 8px));max-height:calc(var(--vh,100vh) - var(--inset-top) - var(--inset-bottom) - 12px);overflow-y:auto;padding:calc(11px * var(--ui-scale)) calc(14px * var(--ui-scale));border-radius:calc(14px * var(--ui-scale));background:linear-gradient(165deg,#133a42,#082027);border:1px solid rgba(244,200,117,.62);box-shadow:0 20px 56px rgba(0,0,0,.75);display:flex;flex-direction:column;gap:var(--gap-sm);contain:layout style}
.game-win.wide-win{width:min(calc(860px * var(--ui-scale)),calc(100% - 8px))}
.game-win.full-win{height:calc(var(--vh,100vh) - var(--inset-top) - var(--inset-bottom) - 14px);overflow:hidden}
.start-screen{position:fixed;inset:0;z-index:80;display:grid;place-items:center;padding:max(10px,var(--inset-top)) max(10px,var(--inset-right)) max(10px,var(--inset-bottom)) max(10px,var(--inset-left));background:radial-gradient(ellipse at 50% 18%,#245a5d,#071a21 72%)}
.start-card{max-height:calc(var(--vh,100vh) - var(--inset-top) - var(--inset-bottom) - 12px);overflow-y:auto;box-sizing:border-box;width:min(calc(540px * var(--ui-scale)),94vw);padding:calc(12px * var(--ui-scale)) calc(16px * var(--ui-scale));border-radius:calc(15px * var(--ui-scale));text-align:center;display:grid;gap:6px;justify-items:center;background:linear-gradient(165deg,rgba(19,58,66,.96),rgba(7,26,33,.98));border:1px solid rgba(244,200,117,.68);box-shadow:0 24px 64px rgba(0,0,0,.78)}
.start-eyebrow{display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border-radius:999px;background:rgba(244,200,117,.16);border:1px solid rgba(244,200,117,.45);color:#ffe49c;font-size:var(--fs-xs);font-weight:800;letter-spacing:1.2px}
.start-card h1{margin:0;font:700 var(--fs-hero) var(--font-display);color:#fff4da;text-shadow:0 4px 18px rgba(0,0,0,.55)}
.start-meta{margin:0;font-size:var(--fs-sm);color:#cde4dd;line-height:1.4}
.start-meta b{color:#ffe49c}
.strategy-note{margin:0;display:inline-flex;align-items:flex-start;gap:6px;padding:6px 10px;border-radius:10px;background:rgba(7,26,33,.72);border:1px solid rgba(244,200,117,.36);color:#d7efe8;font-size:var(--fs-xs);line-height:1.35;text-align:left;max-width:100%}
.strategy-note svg{color:#ffe08a;flex-shrink:0;margin-top:2px}
.help-strategy-banner{display:flex;align-items:flex-start;gap:8px;padding:8px 11px;border-radius:11px;background:linear-gradient(135deg,rgba(217,154,62,.2),rgba(11,44,52,.92));border:1px solid rgba(244,200,117,.58);color:#fff2d4;flex-shrink:0}
.help-strategy-banner svg{color:#ffe08a;flex-shrink:0;margin-top:2px}
.help-strategy-banner b{display:block;font-size:12.5px;color:#ffe49c;margin-bottom:2px}
.help-strategy-banner small{display:block;font-size:11.2px;color:#d6eee7;line-height:1.38}
.start-btns{display:grid;gap:5px;width:min(calc(460px * var(--ui-scale)),100%);margin-top:2px}
.start-play{width:100%;min-height:36px;padding:6px 14px;font-size:var(--fs-md);border-radius:calc(11px * var(--ui-scale))}
.start-sub-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(78px,1fr));gap:5px}
.start-sub-row button{padding:4px 7px;min-height:28px;font-size:11px;white-space:nowrap}
.win-head{display:flex;align-items:center;justify-content:space-between;gap:var(--gap-sm);flex-shrink:0}
.win-head h3{margin:0;display:inline-flex;align-items:center;gap:6px;font:700 var(--fs-lg) var(--font-display);color:#ffe4a0}
.win-tag{font-size:var(--fs-xs);color:#a8d5cb;margin-left:auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.win-x{padding:4px 6px;border-radius:8px;background:rgba(255,255,255,.1)}
.win-sub{margin:0;font-size:12px;color:#c3ddd6;line-height:1.35}
.win-rail{display:flex;gap:5px;overflow-x:auto;padding-bottom:2px;scrollbar-width:none;flex-shrink:0}
.win-rail button{white-space:nowrap;padding:5px 9px;font-size:11.5px}
.win-meta,.win-costs{display:flex;flex-wrap:wrap;gap:6px;font-size:12px;color:#dfefe9}
.win-meta span,.win-costs span{display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border-radius:8px;background:#082026;border:1px solid #305559}
.win-costs.mini span{padding:2px 6px;font-size:11px}
.win-foot{display:grid;gap:6px;flex-shrink:0}.win-foot.row-foot{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px}
.full{width:100%}

/* 2-COLUMN BUILDING UPGRADE */
.build-split{display:grid;grid-template-columns:1.1fr 1fr;gap:10px;min-height:0}
.build-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
.build-list button{justify-content:space-between;padding:6px 8px;font-size:11.5px}
.build-list button.locked{opacity:.58;border-color:#3b4d52}
.build-detail{display:flex;flex-direction:column;justify-content:space-between;gap:8px;padding:10px;border-radius:12px;background:#082027;border:1px solid #31585c}

/* 3-COLUMN TARGETS */
.target-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.t-card{display:flex;flex-direction:column;justify-content:space-between;gap:6px;padding:8px;border-radius:12px;background:#0a252d;border:1px solid #396063}
.t-card>svg{width:100%;max-height:62px}
.t-card .t-go svg{width:15px;flex:none}
.objective42{display:flex;align-items:center;justify-content:center;gap:8px;background:radial-gradient(ellipse at 22% 52%,#994b2d66,transparent 65%),linear-gradient(#233443,#0a192c);border:1px solid #966e45;border-radius:13px;padding:9px}
.objective42>svg{width:40%;max-height:120px}
.objective42 b,.front42{color:#ffd287;font-weight:700}
.objective42 p,.front42{font-size:12px;margin:5px 0}
.objective42 small{font-size:11px;color:#92ead6}
.objective42 b{display:flex;align-items:center;gap:6px;font-size:14px}
@media(max-height:390px){.objective42>svg{max-height:76px}}
.t-info{display:grid;gap:2px;font-size:11.5px;color:#bed7d0}
.t-info b{font-size:13px;color:#ffe4a0}
.t-info small{color:#9bc0b8;font-weight:500}
.t-go{width:100%;padding:6px 8px;font-size:12px}

/* 2x2 ISTANBUL */
.ist-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
.ist-step{display:grid;gap:4px;padding:8px 10px;border-radius:11px;background:#0a242c;border:1px solid #416568}
.ist-step.done{border-color:#68e0a4;background:rgba(20,76,64,.45)}
.ist-top{display:flex;align-items:flex-start;gap:7px}
.ist-num{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:#e5aa4c;color:#241406;font-weight:900;font-size:11px;flex-shrink:0}
.ist-top b{display:block;font-size:12.5px;color:#ffe7aa}
.ist-top small{display:block;font-size:11px;color:#b2d0c8}
.ist-eff{display:inline-flex;align-items:center;gap:4px;font-size:11px;color:#8bf0c6;font-weight:700}
.ist-req{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:5px;padding-top:4px;border-top:1px solid rgba(255,255,255,.1)}
.ist-req small{font-size:10.5px;color:#d8c49a}
.ist-req button{padding:4px 10px;font-size:11.5px}
.ok-ic{color:#79efb8;margin-left:auto}.gold-ic{color:#ffd57e;margin-left:auto}
.done-badge{font-size:11.5px;font-weight:800;color:#85f0be}
.ist-ready-bar{display:flex;align-items:center;gap:7px;padding:7px 10px;border-radius:10px;background:linear-gradient(135deg,#6b351e,#3c201b);border:1px solid #ffd57c;color:#ffebb3;font-weight:700;font-size:12px}

/* QUIZ */
.quiz-tag{display:inline-block;padding:3px 9px;border-radius:999px;background:rgba(244,200,117,.16);border:1px solid rgba(244,200,117,.45);color:#ffe4a0;font-size:11.5px;font-weight:700;width:max-content}
.quiz-q{margin:0;font-size:14px;line-height:1.35;color:#fff4dc;font-weight:600}
.quiz-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.quiz-opt{padding:9px 10px;text-align:left;justify-content:flex-start;background:#0c2b33;border-color:#446c70;font-size:12.5px}
.quiz-opt:hover:enabled{border-color:#ffd780}
.quiz-fact{padding:9px 11px;border-radius:11px;background:#1f3033;border:1px solid #d49862;display:grid;gap:5px}
.quiz-fact.ok{border-color:#68e0a4;background:#103a35}
.quiz-fact p{margin:0;font-size:12px;color:#d8ece6}
.quiz-done{display:grid;place-items:center;gap:8px;padding:12px;text-align:center;color:#9cf2cb}

.canvas-center.map-fill{position:relative}.mapSky43{pointer-events:none;position:absolute;inset:0;width:100%;height:100%;z-index:2;opacity:.7}
.naval-target46{grid-column:1/-1;justify-content:center}.sea-brief46{display:flex;align-items:center;gap:5px;color:#a6e8e2;font-size:12px}
.game-win.army-win{position:relative;overflow-y:auto;overscroll-behavior:contain}.army-win>.win-guide-strip{flex-shrink:0}
.auto44-away{position:fixed;inset:0;z-index:32;background:rgba(2,10,14,.32)}
.auto44-bar{position:relative;z-index:34;display:inline-flex;align-items:center;gap:4px;padding:2px;border-radius:10px;background:#09252b;border:1px solid #356366;min-width:0;max-width:100%}
.auto44-bar.on{border-color:#7be0b4;background:#0d3336}
.auto44-bar.open{border-color:#ffd77a;box-shadow:0 0 0 1px rgba(255,215,122,.4)}
.auto44{background:#174a48;color:#d6e6e5;white-space:nowrap;flex-shrink:0}.auto44.on{border-color:#8fe2bb;color:#b1ffd1}
.auto44-pick{display:inline-flex;align-items:center;gap:5px;min-width:0;max-width:clamp(132px,30vw,216px);min-height:var(--btn-h-sm);padding:4px 8px;border-radius:8px;border:1px solid #9b7a44;background:linear-gradient(180deg,#153f47,#0a262d);color:#ffefc9;font:700 var(--fs-xs) var(--font-sans);cursor:pointer;text-align:left}
.auto44-pick:hover,.auto44-pick.open{border-color:#ffe08c;background:linear-gradient(180deg,#1c4f57,#0f3239)}
.auto44-pick:focus-visible,.auto44-opt:focus-visible{outline:2px solid #ffe08a;outline-offset:2px}
.auto44-dot{width:10px;height:10px;border-radius:50%;flex-shrink:0;border:1px solid rgba(255,232,168,.8);box-shadow:0 0 6px rgba(0,0,0,.5)}
.auto44-pick-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#fff1cf}
.auto44-pick-cost{font-size:10px;color:#ffd57a;font-weight:800;flex-shrink:0}
.auto44-chev{color:#ffe094;flex-shrink:0;transform:rotate(-90deg);transition:transform .16s ease}
.auto44-chev.open{transform:rotate(90deg)}
.auto44-pop{position:absolute;left:0;bottom:calc(100% + 7px);z-index:36;width:min(342px,calc(100vw - 32px));max-height:min(62vh,312px);max-height:min(62dvh,312px);display:flex;flex-direction:column;border-radius:13px;background:linear-gradient(180deg,#123a43 0%,#071d24 100%);border:1.5px solid #d9a44e;box-shadow:0 16px 38px rgba(1,8,12,.88),inset 0 1px 0 rgba(255,232,168,.24);overflow:hidden;animation:autoPopIn .14s ease-out}
@keyframes autoPopIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
.auto44-pop-head{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 10px;background:linear-gradient(90deg,rgba(217,154,62,.24),rgba(13,47,56,.6));border-bottom:1px solid rgba(244,200,117,.36);color:#ffe49c;font:700 12px var(--font-display);flex-shrink:0}
.auto44-pop-head span{display:inline-flex;align-items:center;gap:5px}
.auto44-pop-x{padding:3px 5px;min-height:24px;border-radius:7px;background:rgba(255,255,255,.08);border:1px solid rgba(244,200,117,.3);color:#ffebc0}
.auto44-list{flex:1;min-height:0;overflow-y:auto;padding:5px;display:grid;grid-auto-rows:max-content;align-content:start;gap:4px;scrollbar-width:thin;scrollbar-color:#c69447 #071b21}
.auto44-opt{width:100%;display:flex;align-items:center;justify-content:flex-start;gap:8px;padding:6px 8px;border-radius:9px;background:rgba(9,35,43,.88);border:1px solid rgba(92,138,142,.42);color:#fff2d6;text-align:left;cursor:pointer}
.auto44-opt:hover:not(:disabled){background:linear-gradient(90deg,#194c54,#0d323a);border-color:#f4c875}
.auto44-opt.active{background:linear-gradient(90deg,rgba(24,102,82,.72),rgba(14,56,58,.92));border-color:#7be8b9;box-shadow:inset 0 0 0 1px rgba(123,232,185,.28)}
.auto44-opt.locked{opacity:.56;background:#071920;border-color:rgba(82,108,112,.32);cursor:not-allowed}
.auto44-crest{width:26px;height:26px;border-radius:8px;flex-shrink:0;display:grid;place-items:center;color:#fff7e2;border:1px solid rgba(255,226,153,.7);box-shadow:0 2px 6px rgba(0,0,0,.45)}
.auto44-opt.active .auto44-crest{border-color:#98ffd0}
.auto44-opt.locked .auto44-crest{filter:grayscale(.75) brightness(.75);border-color:rgba(160,180,184,.35)}
.auto44-info{display:grid;min-width:0;flex:1;line-height:1.18}
.auto44-info b{font:700 12px var(--font-display);color:#ffe8b3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.auto44-opt.active .auto44-info b{color:#c2ffe3}
.auto44-info small{font-size:10px;color:#9fc8c2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.auto44-meta{display:grid;justify-items:end;gap:2px;flex-shrink:0}
.auto44-res{display:inline-flex;align-items:center;gap:3px;font-size:10.5px;font-weight:700;color:#ffe09b;background:rgba(4,18,23,.72);padding:2px 6px;border-radius:6px;border:1px solid rgba(244,200,117,.25);white-space:nowrap}
.auto44-res svg{color:#f4c875}
.auto44-on-tag{font-style:normal;font-size:9.5px;font-weight:800;color:#98ffd0;letter-spacing:.2px}
.auto44-lock-tag{display:inline-flex;align-items:center;gap:3px;font-size:10px;font-weight:700;color:#ffc48c;background:rgba(36,24,18,.75);border:1px solid rgba(244,180,110,.35);padding:2px 6px;border-radius:6px;white-space:nowrap;flex-shrink:0}
.auto44-pop-note{padding:5px 10px;background:#05141a;border-top:1px solid rgba(244,200,117,.2);font-size:10px;color:#9cc5be;line-height:1.25;flex-shrink:0}
.game-win.divan43{max-height:calc(100vh - 22px);max-height:calc(100dvh - 22px);overflow:hidden;padding:9px;gap:6px}
.divan43 .divan-grid{min-height:0;overflow:auto;align-items:start}
.divan43 .rivals20 button{flex-direction:row;gap:4px;padding:5px 2px}.divan43 .rivals20 button small{font-size:10px}.divan43 .win-box{min-width:0;padding:6px;gap:5px}
.divan43 .win-foot.row-foot{flex-wrap:nowrap}
.divan43 .win-tag{flex:1;min-width:0;text-overflow:ellipsis;overflow:hidden;white-space:nowrap}
.divan43 button{padding:5px 7px;font-size:12px}
@media(max-width:620px){.divan43 .divan-grid{grid-template-columns:1fr}.divan43 .win-tag{display:none}}
.alert-pill.march button{padding:2px 7px;min-height:22px;font-size:var(--fs-2xs)}
.divan-grid,.ranks-split{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;min-height:0;flex:1 1 auto;overflow:hidden}
.ranks-split>.win-box{overflow-y:auto;overscroll-behavior:contain;min-height:0;max-height:100%}
.win-box{display:grid;gap:6px;padding:9px;border-radius:11px;background:#09232b;border:1px solid #355a5e;align-content:start;min-width:0;max-width:100%}
.rank-keep-box{display:flex;flex-direction:column;gap:5px;min-height:0;max-height:100%;overflow-y:auto;overscroll-behavior:contain;padding:7px}
.rank-keep-box .win-meta{gap:4px;font-size:11px}
.rank-keep-box .win-meta span{padding:3px 6px}
.cap-move-box{display:flex;flex-direction:column;gap:5px;min-width:0;max-width:100%;padding:6px;border-radius:9px;background:#061a21;border:1px solid #2b4c50;flex:0 0 auto}
.cap-move-head{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-shrink:0}
.cap-move-head small{font-size:11px;font-weight:700;color:#ffe299}
.cap-move-head span{font-size:10.5px;color:#8cf0c8;background:rgba(140,240,200,.12);padding:1px 7px;border-radius:999px;flex-shrink:0}
.cap-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:max-content;align-content:start;gap:5px;max-height:clamp(104px,34vh,164px);max-height:clamp(104px,34dvh,164px);overflow-y:auto;overflow-x:hidden;padding-right:3px;min-width:0}
.cap-btn{display:flex;align-items:center;gap:5px;justify-content:flex-start;min-width:0;width:100%;min-height:36px;padding:5px 7px;font-size:11px;text-align:left;overflow:hidden;box-sizing:border-box}
.cap-btn svg{flex-shrink:0}
.cap-btn span{display:grid;min-width:0;overflow:hidden;line-height:1.15}
.cap-btn b,.cap-btn small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block}
.cap-btn b{font-size:11.5px}
.cap-btn small{font-size:10px;opacity:.82;font-weight:500}
.cap-btn.on{border-color:#ffd77a;background:rgba(217,152,63,.28);color:#fff2cc}
.cap-btn.nearest{border-color:#78efc6;background:rgba(20,94,81,.38)}
.cap-btn.on small{color:#ffe6a8;opacity:.95}
@media(max-width:560px){.cap-grid{grid-template-columns:1fr}}
.win-box h4{margin:0;color:#ffe299;font-size:13px}
.edicts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
.edicts button{flex-direction:column;padding:6px 4px;font-size:11px;text-align:center}
.edicts small{font-size:9.5px;font-weight:500;color:#b8d4cc}
.edicts .on small{color:#3a220a}
.rivals20{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
.rivals20 button{flex-direction:column;padding:6px 5px;font-size:11px}
.ad-row{display:flex;gap:5px;flex-wrap:wrap}

.rank-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}
.rank-row{display:grid;gap:1px;padding:5px 7px;border-radius:8px;background:#061a21;border:1px solid #2b4c50;font-size:11px}
.rank-row b{color:#ffe4a0;font-size:12px}
.rank-row span{color:#9fd4c7;font-size:10px}
.rank-row em{font-style:normal;color:#8cf0c8;font-size:10px}
.rank-row.cur{border-color:#ffd77a;background:rgba(217,152,63,.22)}
.rank-row.done{border-color:#4ea18a;opacity:.85}

.help-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.help-item{padding:7px 9px;border-radius:10px;background:#082027;border:1px solid #32575b;display:grid;gap:2px}
.help-item b{font-size:12px;color:#ffe4a0}
.help-item small{font-size:11px;color:#c3ddd6;line-height:1.3}

.disc-win{text-align:center;justify-items:center;border-color:#ffe08a;background:radial-gradient(ellipse at top,#385640,#0a2229 70%)}
.brief-prov{font-size:11px;font-weight:600;color:#9fc9c7;margin-left:4px}
.brief-grid{display:grid;grid-template-columns:1.2fr 1fr;gap:7px;min-height:0}
.brief-card-col{display:flex;flex-direction:column;gap:5px;min-height:0}
.bg-kpi-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
.bg-kpi-row.two{grid-template-columns:repeat(2,minmax(0,1fr))}
.bg-kpi{background:#061b21;border:1px solid #2b5458;border-radius:8px;padding:4px 6px}
.bg-kpi small{display:block;font-size:9.5px;color:#9bc4c0}
.bg-kpi b{display:block;font-size:12px;color:#fff2cc;line-height:1.2}
.bg-bar{height:4px;border-radius:999px;background:#031115;overflow:hidden;margin-top:3px}
.bg-bar i{display:block;height:100%;background:#78efc6;border-radius:999px}
.bg-bar.teal i{background:#4ed0ff}.bg-bar.gold i{background:#ffd876}.bg-bar.loss i{background:#ff7c66}
.bg-tag-row{display:flex;flex-wrap:wrap;align-items:center;gap:5px}
.brief-pills{display:flex;flex-wrap:wrap;gap:4px}
.brief-pills.compact .brief-unit{padding:2px 6px;font-size:10.5px}
.brief-unit{display:inline-flex;align-items:center;gap:3px;padding:3px 7px;border-radius:7px;background:#071d24;border:1px solid #3f6a6f;font-size:11px;color:#e6f6f0}
.brief-unit b{color:#ffe08c}
.def-bars98{display:grid;gap:3px;padding:5px 7px;border-radius:8px;background:#061a20;border:1px solid #2d5357}
.db-row{display:grid;grid-template-columns:76px 1fr 44px;align-items:center;gap:6px;font-size:10px;color:#cde4dd}
.db-row div{height:6px;border-radius:999px;background:#031115;overflow:hidden}
.db-row i{display:block;height:100%;border-radius:999px}
.db-row i.keep{background:#ffd876}.db-row i.twr{background:#6ec6ff}.db-row i.wall{background:#52e3b0}.db-row i.wall2{background:#ff9f6e}
.db-row b{text-align:right;color:#fff2cc;font-variant-numeric:tabular-nums}
.naval-brief-card.compact{padding:4px 7px;gap:2px}
.ok-txt{font-size:11px;color:#8cf0c8;font-weight:700}.ok-txt.compact,.poor.compact{font-size:10.5px}
.brief-right{display:flex;flex-direction:column;justify-content:center;gap:6px}
.chance-head{display:flex;align-items:baseline;justify-content:space-between;font-size:12px;color:#cde4dd}
.chance-head strong{font:800 24px Georgia,serif}
.chance-bar{height:9px;border-radius:999px;background:#06171d;overflow:hidden;border:1px solid rgba(255,255,255,.15)}
.chance-bar i{display:block;height:100%;transition:width .25s ease}
.tier-high .chance-head strong{color:#8cf0c8}.tier-high .chance-bar i{background:linear-gradient(90deg,#3ec98e,#8cf0c8)}
.tier-mid .chance-head strong{color:#ffd878}.tier-mid .chance-bar i{background:linear-gradient(90deg,#d88a2e,#ffe08a)}
.tier-low .chance-head strong{color:#ff8b78}.tier-low .chance-bar i{background:linear-gradient(90deg,#b82e36,#ff8266)}
.brief-tip-badge{display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:9px;font-size:11px;font-weight:700;background:rgba(10,44,48,.75);border:1px solid #4ba18c;color:#d6f5ec}
.brief-tip-badge.tier-mid{border-color:#d8a140;color:#ffeab5;background:rgba(82,52,14,.5)}
.brief-tip-badge.tier-low{border-color:#e06c5c;color:#ffd4cc;background:rgba(98,26,26,.55)}
.brief-quote{margin:0;font-size:11.5px;line-height:1.35;color:#fff2d4;font-style:italic}
.danger-btn{background:linear-gradient(135deg,#992d35,#5e1b22);border-color:#ff8f7c;color:#ffece6}
.game-win.brief-win{gap:6px;padding:9px 12px}
@media(max-height:460px){.game-win{gap:4px;padding:7px 10px}.game-win .win-head h3{font-size:14px}.game-win .win-box{padding:6px 8px}.chance-head strong{font-size:20px}.brief-win .win-foot button{min-height:28px;padding:4px 8px;font-size:11px}}
@media(max-width:600px){.brief-grid{grid-template-columns:1fr}}
.disc-badge{display:inline-flex;align-items:center;gap:5px;padding:4px 12px;border-radius:999px;background:rgba(244,200,117,.22);border:1px solid #ffd87a;color:#ffebb0;font-size:11.5px;font-weight:800;letter-spacing:1px}
.disc-win h3{margin:0;font:700 18px Georgia,serif;color:#ffe7a6}
.disc-win p{margin:0;font-size:13px;color:#d6ece5;line-height:1.4}

.toast-out{position:fixed;bottom:max(12px,var(--inset-bottom));left:max(12px,var(--inset-left));transform:none;background:#fff2c9;color:#2e1a0c;font-weight:800;z-index:70;padding:calc(6px * var(--ui-scale)) calc(12px * var(--ui-scale));border-radius:11px;box-shadow:0 8px 24px rgba(0,0,0,.52);max-width:min(340px,56vw);text-align:left;font-size:11.5px;line-height:1.25}
.hud-toggle-btn{background:#123d46;border-color:rgba(124,245,208,.48);color:#caffef;font-weight:800;padding:2px 8px}
.hud-toggle-btn.on{background:linear-gradient(135deg,#ffe29a,#d99a3e);color:#261504;border-color:#fff2c0}
.win-foot.wide-foot99{display:flex;gap:6px;width:100%;flex-wrap:wrap}
.win-foot.wide-foot99>button{flex:1 1 0;min-width:92px;min-height:36px;font-size:12px}
.mission-note-box{padding:5px 8px;border-radius:8px;background:rgba(244,200,117,.12);border:1px solid rgba(244,200,117,.38);color:#ffeab5;font-size:10.5px;line-height:1.3}
.banners-grid99{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;max-height:54vh;overflow-y:auto;padding-right:2px}
.bn-card99{display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:9px;background:#071d26;border:1px solid #2b4d55;color:#dbece8;text-align:left;opacity:.52}
.bn-card99.own{opacity:1;border-color:#4ea18a;background:#0c2d37}
.bn-card99.eq{border-color:#ffe08a;background:rgba(217,152,63,.24)}
.bn-dot99{width:14px;height:14px;border-radius:4px;flex-shrink:0;border:1px solid rgba(255,255,255,.35)}
.bn-body99{min-width:0;flex:1;display:grid;gap:1px}
.bn-body99 b{font-size:11px;color:#ffe4a2;display:flex;align-items:center;justify-content:space-between;gap:4px}
.bn-stars{font-style:normal;color:#ffd86b;font-size:10px}
.bn-body99 small{font-size:9.5px;color:#b2d4cf;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bn-eq99{color:#7cf5c4;font-weight:900;font-size:13px}
@media(max-width:640px){.banners-grid99{grid-template-columns:repeat(2,minmax(0,1fr))}}

@media(max-height:430px){
 .hud-top-bar{padding:max(3px,var(--inset-top)) max(8px,var(--inset-right)) 3px max(8px,var(--inset-left));gap:4px}
 .rank-chip,.conq-pill,.res-btn,.collect-chip,.ally-btn{padding:2px 6px;font-size:var(--fs-xs)}
 .icon-btn{padding:3px 6px;min-height:calc(26px * var(--ui-scale))}
 .edge-dock{gap:4px;padding:4px 3px max(4px,var(--inset-bottom))}
 .dock-tile{padding:4px 2px;gap:2px;border-radius:10px}
 .game-win{padding:8px 11px;gap:6px;border-radius:12px}
 .t-card svg{max-height:46px}
 .ist-step{padding:6px 8px;gap:3px}
 .build-list button{padding:4px 6px;font-size:var(--fs-xs)}
 .start-screen{padding:max(4px,var(--inset-top)) max(6px,var(--inset-right)) max(4px,var(--inset-bottom)) max(6px,var(--inset-left))}
 .start-card{padding:8px 14px;gap:4px;border-radius:13px}
 .start-card h1{font-size:22px;line-height:1.1}
 .start-meta{font-size:11px;line-height:1.2;margin:0}
 .strategy-note{font-size:10px;padding:3px 7px;margin:0}
 .start-btns{gap:4px;margin-top:1px}
 .start-play{min-height:32px;padding:5px 12px;font-size:13px}
 .start-sub-row button{padding:3px 6px;min-height:25px;font-size:10.5px}
}
@media(orientation:portrait),(max-aspect-ratio:11/10){
 .hud-top-bar{flex-wrap:nowrap;overflow:hidden}
 .hud-scroll{gap:6px}
 .hud-brand{flex:0 0 auto;min-width:0}
 .hud-actions{margin-left:0}
 .hud-resources{width:auto;justify-content:flex-start}
 .world-stage{display:grid;grid-template-columns:1fr;grid-template-rows:1fr auto auto;gap:4px;padding:0 0 max(6px,var(--inset-bottom))}
 .stage-main{grid-row:1;width:100%;height:100%}
 .canvas-center{width:100%;padding:4px max(6px,var(--inset-right)) 4px max(6px,var(--inset-left))}
 .edge-dock{width:100% !important;height:auto;flex-direction:row;padding:0 max(6px,var(--inset-right)) 0 max(6px,var(--inset-left));gap:5px}
 .edge-dock.left{grid-row:2}
 .edge-dock.right{grid-row:3}
 .dock-tile{flex:1;min-height:var(--btn-h-lg);padding:5px 4px;font-size:var(--fs-xs)}
 .dock-tile svg{width:calc(18px * var(--ui-scale));height:calc(18px * var(--ui-scale))}
 .top-alerts{padding:3px max(6px,var(--inset-right)) 1px max(6px,var(--inset-left))}
}
@media(max-width:640px){
 .ranks-split,.divan-grid,.build-split,.brief-grid,.ist-grid,.target-cards,.help-grid,.quiz-grid{grid-template-columns:1fr}
 .game-win.divan43{overflow-y:auto}
 .divan43 .win-foot.row-foot{flex-wrap:wrap}
 .win-head{flex-wrap:wrap;gap:5px}
 .win-head h3{font-size:14px}
 .win-tag{margin-left:0}
 .start-sub-row{grid-template-columns:1fr 1fr}
}
html[data-motion="paused"] *{animation:none!important;transition:none!important}
.alert-pill.uprising-pill{background:linear-gradient(135deg,#8f182d,#581020);border-color:#ff6b81;color:#ffe6ec;cursor:pointer;font-weight:800;box-shadow:0 0 18px rgba(255,56,92,.4)}
.ist-uprising-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:7px 11px;border-radius:10px;background:rgba(138,24,42,.42);border:1px solid #ff6b81;color:#ffdbe2;font-size:var(--fs-xs)}
.ist-uprising-bar button{margin-left:auto;padding:5px 10px;min-height:30px;font-size:var(--fs-2xs)}
.uprising-win{border-color:#ff5a72 !important;background:linear-gradient(160deg,#3b111d,#141d29) !important}
.uprising-badge{background:linear-gradient(135deg,#ff4b66,#b81d38) !important;color:#fff !important}
.diplo-win{border-color:#68f0c8 !important;background:linear-gradient(160deg,#113c3e,#0c212b) !important}
.diplo-badge{background:linear-gradient(135deg,#4ce3b6,#1e8b77) !important;color:#082022 !important}
</style>

<style>
.game-win.treasury98,.game-win.build-win-fixed{box-sizing:border-box;min-height:0;max-height:calc(var(--vh,100dvh) - var(--inset-top,0px) - var(--inset-bottom,0px) - 18px)!important;gap:5px;padding:8px}
@media(min-width:581px) and (max-height:500px){
 .treasury98 .treasury22 .t-left,.treasury98 .treasury22 .t-right{gap:3px}
 .treasury98 .treasury22 .selectors,.treasury98 .treasury22 .tasks{margin:0}
 .treasury98 .treasury22 .sheet,.treasury98 .treasury22 .progress{padding:4px;margin-top:2px}
 .treasury98 .treasury22 .scout{min-height:56px}
 .treasury98 .treasury22 small,.treasury98 .treasury22 p{font-size:11px;line-height:1.2}
}
.game-win.treasury98 .treasury22{min-height:0;overflow:auto;overscroll-behavior:contain;flex:1 1 auto}
.treasury98 .treasury-ad-group{gap:3px;justify-content:flex-end}
.treasury98 .treasury-ad-group button{font-size:11px;min-height:26px;padding:3px 6px}
.game-win.build-win-fixed .build-detail{justify-content:flex-start;gap:5px;padding:5px;overflow:auto}
.build-win-fixed .build-detail>*{flex-shrink:0}
.build-win-fixed .bld-info-card{padding:5px;gap:4px}
.level98{font-size:10.5px;color:#f2f7f5;line-height:1.15;background:transparent}.level98 b{color:#7cf5d0}
.level98 div{position:relative;background:#041518;height:6px;border-radius:6px;overflow:hidden;margin:3px 0}
.level98 i{position:absolute;inset:0 auto 0 0;background:#e6cf85;opacity:.75}.level98 i+i{background:#22c997;opacity:1}
.level98.eff b{color:#7ee3ff}.level98.eff i{background:#8bd2f2;opacity:.72}.level98.eff i+i{background:#1899e0;opacity:1}
.level98.amber b{color:#ffd08a}.level98.amber i{background:#f5d27a;opacity:.72}.level98.amber i+i{background:#d95b26;opacity:1}
.level98.mint b{color:#7cf5c4}.level98.mint i{background:#93e5c7;opacity:.72}.level98.mint i+i{background:#129e6f;opacity:1}
.keep-bars98{display:grid;gap:3px;padding:4px 6px;border-radius:8px;background:#061a20;border:1px solid #2d5357}
.titles-strip99{display:grid;gap:4px;padding:5px 6px;border-radius:8px;background:#061a20;border:1px solid #2d5357}
.titles-strip99 h4{margin:0;font-size:10.5px;color:#d6f5ec}
.titles-badges99{display:flex;flex-wrap:wrap;gap:3px}
.t-badge99{font-size:9.5px;font-weight:700;padding:2px 6px;border-radius:99px;background:#0c2b33;border:1px solid #2b4d54;color:#8bb4b8;line-height:1.2}
.t-badge99.on{background:#129e6f;border-color:#7cf5c4;color:#05221a}
.t-badge99.bot.on{background:#c97b18;border-color:#ffe09c;color:#1f1100}
.pulse-red-hint{border-color:#ff4757 !important;animation:pulseRedAlert .95s ease-in-out infinite !important}
@keyframes pulseRedAlert{
  0%,100%{box-shadow:0 0 0 1px rgba(255,71,87,.72),0 0 10px rgba(255,56,76,.48)}
  50%{box-shadow:0 0 0 2.5px rgba(255,95,109,1),0 0 22px rgba(255,46,67,.95)}
}
.cost-bars98{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 8px}
.cost-bar-item{font-size:10.5px;color:#d6f5ec}.cost-bar-item span{display:flex;align-items:center;gap:4px}.cost-bar-item b{margin-left:auto;font-variant-numeric:tabular-nums}
.cost-bar-item div{height:5px;border-radius:5px;background:#041518;overflow:hidden;margin-top:2px}
.cost-bar-item i{display:block;height:100%;background:#37ccac;border-radius:5px}
.cost-bar-item.poor i{background:#ff7c66}.cost-bar-item.poor b{color:#ff9c8a}
.bld-stat-grid.compact{gap:4px}.bld-stat-grid.compact b{font-size:10.5px;line-height:1.15}
.win-meta.compact{gap:8px;font-size:11px;padding:0}
@media(max-height:445px){.game-win .win-guide-strip,.game-win .build-suggest-bar{padding:3px 6px;font-size:10px}.build-win-fixed .bld-stat-grid b{font-size:11px;line-height:1.15}.build-win-fixed .win-foot{gap:3px}.build-win-fixed .win-foot button{min-height:26px;padding:4px 7px}}
@media(min-width:581px) and (max-height:390px){
 .game-win.treasury98 .treasury22{zoom:.85}
 .build-win-fixed .build-detail>.bld-info-card,.build-win-fixed .build-detail>.win-meta,.build-win-fixed .build-detail>.win-costs{zoom:.86}
 .game-win.build-win-fixed .build-detail{gap:3px;padding:3px}
 .build-win-fixed .build-detail .win-foot{position:sticky;bottom:0;background:#082027;z-index:1}
 .build-win-fixed .build-detail .win-foot button{font-size:11px}
}
@media(max-width:580px){.game-win.build-win-fixed .build-split{grid-template-rows:minmax(54px,24%) minmax(0,1fr)}.game-win.treasury98 .win-head{flex-wrap:wrap}}
</style>

<style>
.world-stage.scene-covered{visibility:hidden;pointer-events:none}
.world-stage.scene-covered *{animation-play-state:paused!important}
.win-backdrop{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr);box-sizing:border-box}
.win-backdrop>.game-win{box-sizing:border-box;max-width:100%;min-width:0;overscroll-behavior:contain}
.game-win>.win-head,.game-win>.win-foot{flex-shrink:0;min-width:0}
.game-win .win-head h3{min-width:0;overflow-wrap:anywhere}
.game-win .win-x{flex-shrink:0}
@media(max-height:375px),(max-width:560px){
 .world-stage .edge-dock{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
 .edge-dock>.dock-tile{min-height:40px}
 .win-backdrop>.game-win{max-height:100%}
 .game-win .win-head{flex-wrap:wrap}
 .game-win .win-foot{flex-wrap:wrap;gap:4px}
 .game-win .win-foot button{min-width:0;white-space:normal}
}
@media(orientation:portrait){
 .battle-stage.akin20>svg{max-width:100%;object-fit:contain}
}
</style>

<style>
.ranks-split.realm-record{overflow:auto;grid-template-rows:minmax(0,1fr)}
.realm-record>.win-box{display:block;min-width:0}
.realm-record .cap-move-box{margin:0 0 8px}
.realm-record .cap-grid{overflow-y:auto;max-height:clamp(104px,32vh,184px)}
.move-notice{font-size:12px;color:#ffdb93;line-height:1.35}
.dynasty-path{display:grid;gap:5px;margin-bottom:10px;padding:9px;border-radius:10px;border:1px solid #986e38;background:linear-gradient(120deg,#3b3021,#102936);color:#ffdc91}
.dynasty-path div{display:flex;gap:4px;flex-wrap:wrap}
.dynasty-path span{font-size:11px;color:#b2c4c8;padding:3px 6px;border-radius:6px;background:#10232c}
.dynasty-path span.earned{color:#8ceacb;background:#104d48}
@media(max-width:620px),(max-height:360px){
 .ranks-split.realm-record{display:block;flex:1 1 auto;min-height:0;overflow-y:auto}
 .realm-record>.win-box{overflow:visible;max-height:none;height:auto}
}
</style>

<style>
/* The board and its non-blocking panels occupy exactly the same grid cell. */
.world-stage{
 --dock-w:clamp(50px,6vw,62px);
 display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-rows:minmax(0,1fr);
 justify-content:stretch
}
.game-viewport .world-stage>.stage-main{grid-area:1/2}
.game-viewport .world-stage>.edge-dock{
 grid-row:1;box-sizing:border-box;gap:5px;padding:4px 3px max(4px,var(--inset-bottom));overflow:hidden
}
.game-viewport .world-stage>.edge-dock.left{grid-column:1;padding-left:calc(3px + var(--inset-left))}
.game-viewport .world-stage>.edge-dock.right{grid-column:3;padding-right:calc(3px + var(--inset-right))}
.world-stage .edge-dock .dock-tile{
 flex:1 1 0;min-height:0;min-width:0;width:100%;box-sizing:border-box;
 display:flex;align-items:center;justify-content:center;padding:0;gap:0;
 border-radius:11px;touch-action:manipulation;transform:none;transition:background-color .12s,border-color .12s
}
.edge-dock .dock-tile svg{width:22px;height:22px;max-height:80%}
.edge-dock .dock-tile>span,.edge-dock .dock-tile>em{
 position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden;white-space:nowrap
}
.edge-dock .dock-tile .dot{width:7px;height:7px;top:4px;right:4px}
.world-stage .edge-dock .dock-tile.active{
 color:#ffe7a0;border-color:#ffdc82;background:linear-gradient(140deg,#22655e,#103c43);
 box-shadow:inset 0 0 0 1px #ffd67c88
}
.game-viewport .world-stage>.stage-panel,.game-viewport .world-stage>.hub-back,.game-viewport .world-stage>.portback46,
.game-viewport .world-stage>.cityback44,.game-viewport .world-stage>.curtain44{
 position:absolute;grid-area:1/2/2/3;inset:0;contain:layout;box-sizing:border-box;
 padding:4px 2px max(4px,var(--inset-bottom));display:grid;place-items:center;
 grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr);overflow:hidden
}
.game-viewport .world-stage>.stage-panel>.game-win,.game-viewport .world-stage>.hub-back>.hub-win,
.game-viewport .world-stage>.portback46>.portwin46,.game-viewport .world-stage>.cityback44>.citywin44,.game-viewport .world-stage>.curtain44>*{
 box-sizing:border-box;min-width:0;min-height:0;max-width:100%;max-height:100%!important
}
.game-viewport .world-stage>.stage-panel>.wide-win,.game-viewport .world-stage>.hub-back>.hub-win{width:100%}
@media(orientation:portrait),(max-aspect-ratio:11/10){
 .world-stage{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) 44px 44px}
 .game-viewport .world-stage>.stage-main,.game-viewport .world-stage>.stage-panel,.game-viewport .world-stage>.hub-back,.game-viewport .world-stage>.portback46,
 .game-viewport .world-stage>.cityback44,.game-viewport .world-stage>.curtain44{grid-area:1/1/2/2}
 .game-viewport .world-stage>.edge-dock.left,.game-viewport .world-stage>.edge-dock.right{
  grid-column:1;flex-direction:row;height:44px;
  padding:0 max(5px,var(--inset-right)) 0 max(5px,var(--inset-left))
 }
 .game-viewport .world-stage>.edge-dock.left{grid-row:2}
 .game-viewport .world-stage>.edge-dock.right{grid-row:3}
}

.world-stage.single-coach>.edge-dock{z-index:166}
/* Size controls from the actual panel after the two action rails and safe areas. */
.start-screen .start-card,.game-win,.hub-win,.portwin46,.citywin44,.army-modal-win,.settings-win{
 box-sizing:border-box;min-width:0;max-width:100%;overflow-wrap:anywhere
}
.start-screen .start-card,.game-viewport .hub-win,.win-backdrop>.game-win,.game-viewport .portwin46,.game-viewport .citywin44{
 container-type:inline-size;container-name:gamepanel
}
.start-card .start-sub-row{grid-template-columns:repeat(auto-fit,minmax(min(100%,102px),1fr))}
.start-card .start-sub-row button,.start-card .start-play,
.game-win .win-foot button,.game-win .win-box button,.settings-win button,
.hub-win .pkg-btn,.hub-win .restore-btn,.portwin46 button,.citywin44 button{
 box-sizing:border-box;max-width:100%;min-width:0;white-space:normal;overflow-wrap:anywhere;
 line-height:1.2;min-height:30px;height:auto
}
.start-card .start-sub-row button,.hub-win .pkg-btn,.hub-win .restore-btn,.settings-win .settings-grid button{
 padding:5px 7px;font-size:clamp(11px,2.4cqi,14px)
}
.game-win .win-foot,.game-win .win-head,.game-win .row-foot{flex-wrap:wrap}
.game-win .win-head>*:not(.win-x),.game-win .win-foot>*,.game-win .win-box,.hub-win .hub-body,
.hub-win .rank-row>*,.hub-win .pkg-card,.hub-win .shop-top>*{min-width:0;max-width:100%;box-sizing:border-box}
.game-win .win-head .win-tag{white-space:normal;overflow-wrap:anywhere}
.game-viewport .hub-win .shop-grid{
 grid-template-columns:repeat(auto-fit,minmax(min(100%,164px),1fr));gap:6px;flex-shrink:0
}
.game-viewport .hub-win .pkg-card{padding:clamp(6px,1.7cqi,12px);gap:4px}
.game-viewport .hub-win .pkg-card h4{font-size:clamp(12px,2.5cqi,16px)}
.game-viewport .hub-win .pkg-card :is(p,small){font-size:clamp(11px,2cqi,13px);line-height:1.3}
.game-viewport .hub-win .pkg-btn{margin-top:auto;min-height:34px}
.game-viewport .hub-win .hub-body>*{flex-shrink:0}
.game-viewport .hub-win .hub-tabs button{padding:5px 7px;min-height:30px}
.game-win .academy .top-strip,.game-win .academy .tier-tabs{
 flex-wrap:wrap;max-width:100%;gap:4px
}
.game-win .academy .meter{min-width:min(100%,132px)}
.game-win .academy .tier-tabs{flex:0 1 auto}
.game-win .academy .tier-tabs>*{box-sizing:border-box;max-width:100%;padding:4px 5px}
.game-win .academy .card-track{scroll-padding-inline:23px}
.game-win .academy .cmd-list{flex:1 0 max-content}
.game-win .academy .cmd-btn{flex:1 0 auto;min-width:max-content;min-height:28px;padding:3px 5px}
.game-win .academy .unit{min-width:130px}
.game-win .academy .unit .prices{max-width:100%;box-sizing:border-box;white-space:normal;flex-wrap:wrap;justify-content:center;row-gap:1px}
.game-win .academy .unit .name{max-width:100%;box-sizing:border-box}
.game-win .academy .unit .train{max-width:calc(100% - 8px);white-space:normal;overflow-wrap:anywhere}
.game-win .academy .unit .stats{max-width:100%;box-sizing:border-box}
.game-win .academy .unit .tier-chip{max-width:42%;overflow:hidden}
.game-win .academy .unit .cmd-tag{max-width:52%;overflow:hidden}
@container gamepanel (max-width:560px){
 .game-win .win-head{gap:4px}
 .game-win .win-head h3{font-size:13px}
 .game-win .win-head .win-tag{font-size:10px}
 .game-win .win-foot{gap:4px}
 .game-win .win-foot button{font-size:11px;padding:4px 6px}
 .game-win .academy .squad-note{display:none}
 .game-win .academy .top-strip{gap:3px}
 .game-win .academy .tier-tabs{gap:3px}
 .game-win .academy .tier-tabs>*{padding:4px;font-size:10px}
 .game-win .academy .unit{min-width:clamp(130px,30cqi,144px)}
 .game-viewport .hub-win .hub-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px}
 .game-viewport .hub-win .hub-tabs button{white-space:normal;justify-content:center;min-width:0;line-height:1.12;padding:4px 2px;font-size:11px}
 .game-viewport .hub-win .shop-top{gap:4px}
 .game-viewport .hub-win .shop-top span{font-size:11px}
 .game-viewport .hub-win .rank-row{grid-template-columns:32px minmax(0,1fr) auto auto auto;gap:4px;padding:6px}
 .game-win .treasury-ad-group{flex-wrap:wrap;gap:3px}
 .game-win .brief-grid,.game-win .ist-grid,.game-win .divan-grid,.game-win .build-split{grid-template-columns:minmax(0,1fr)}
}
@container gamepanel (max-width:380px){
 .game-win .settings-grid,.game-win .quiz-grid,.game-win .help-grid,.game-win .rank-list{grid-template-columns:minmax(0,1fr)}
 .game-viewport .hub-win .rank-row{grid-template-columns:30px minmax(0,1fr) auto}
 .game-viewport .hub-win .rank-row .r-name{grid-column:2/-1}
 .game-viewport .hub-win .hub-tabs button svg{display:none}
 .game-win .academy .tier-tabs{justify-content:center}
 .game-win .academy .tier-tabs>*{flex:1 1 auto;justify-content:center;text-align:center}
 .game-win .win-foot button{flex:1 1 100px}
 .game-win .win-head h3{max-width:calc(100% - 35px)}
}
</style>
