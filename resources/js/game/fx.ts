import { reactive, ref } from 'vue'
// Approved Kale / Castle / Period Music
import feFullEnsemble from '../../assets/audio/fe_full_ensemble.mp3'
import feDeepDrums from '../../assets/audio/fe_deep_drums.mp3'
import kmOldRoad from '../../assets/audio/km_old_road.mp3'
import kmIbnAlNoor from '../../assets/audio/km_ibn_al_noor.mp3'
import kmExoticBattle from '../../assets/audio/km_exotic_battle.mp3'
import kmReturnMummy from '../../assets/audio/km_return_mummy.mp3'
import portOriginal from '../../assets/audio/port_original.mp3'
import siegeOriginal from '../../assets/audio/siege_original.mp3'
import castleMusic from '../../assets/audio/castle.mp3'
import dlBattleEnding from '../../assets/audio/dl_battle_ending.mp3'
import r2EasternThought from '../../assets/audio/r2_eastern_thought.mp3'
import r2LutePalace from '../../assets/audio/r2_lute_palace.mp3'
import r2LordLand from '../../assets/audio/r2_lord_land.mp3'
import r2TellerTales from '../../assets/audio/r2_teller_tales.mp3'
import r2Angevin from '../../assets/audio/r2_angevin.mp3'
import dlMehterMars15 from '../../assets/audio/dl_mehter_mars15.mp3'

// Approved Sefer / March Music
import marchMusic from '../../assets/audio/march.mp3'
import dlMehterOsmanPasa from '../../assets/audio/dl_mehter_osman_pasa.mp3'
import dlMehterGencOsman from '../../assets/audio/dl_mehter_genc_osman.mp3'
import r2Crusade from '../../assets/audio/r2_crusade.mp3'
import r2Intrepid from '../../assets/audio/r2_intrepid.mp3'
import r2Scarab from '../../assets/audio/r2_scarab.mp3'

// Approved Savaş / Siege & Mehter Music
import mehterCeddin from '../../assets/audio/mehter_ceddin.mp3'
import dlWarriorDrums from '../../assets/audio/dl_warrior_drums.mp3'
import mehter46 from '../../assets/audio/mehter46.mp3'
import r2ClashDefiant from '../../assets/audio/r2_clash_defiant.mp3'
import r2Titans from '../../assets/audio/r2_titans.mp3'
import battleMusic from '../../assets/audio/battle.mp3'

// Approved Savunma / Castle Defense Music
import mSavasFirtinasi from '../../assets/audio/m_savas_firtinasi.mp3'
import r2ImpendingBoom from '../../assets/audio/r2_impending_boom.mp3'
import r2Volatile from '../../assets/audio/r2_volatile.mp3'
import r2Chasm from '../../assets/audio/r2_chasm.mp3'
import r2HeroDown from '../../assets/audio/r2_hero_down.mp3'
import raidMusic from '../../assets/audio/raid.mp3'

// Weather Ambience
import sunAmbience from '../../assets/audio/sun.mp3'
import rainAmbience from '../../assets/audio/rain.mp3'
import snowAmbience from '../../assets/audio/snow.mp3'
import mistAmbience from '../../assets/audio/mist.mp3'
import stormAmbience from '../../assets/audio/storm.mp3'

// Custom Studio-Mastered Real Human Turkish Ottoman War Cries (100% Original & Royalty-Free)
import vAllah from '../../assets/audio/v_allah.mp3'
import vHucum from '../../assets/audio/v_hucum.mp3'
import vSaldirin from '../../assets/audio/v_saldirin.mp3'
import vVurun from '../../assets/audio/v_vurun.mp3'
import vAtes from '../../assets/audio/v_ates.mp3'
import vSahi from '../../assets/audio/v_sahi.mp3'
import vKalkan from '../../assets/audio/v_kalkan.mp3'
import vKoruyun from '../../assets/audio/v_koruyun.mp3'
import vGecmesin from '../../assets/audio/v_gecmesin.mp3'

// Approved Round 1-4 Real Recorded Combat, Horn, Charge & Crowd SFX
import r3HornWarfare from '../../assets/audio/r3_horn_warfare.mp3'
import r3HornFx from '../../assets/audio/r3_horn_fx.mp3'
import r3HornThreat from '../../assets/audio/r3_horn_threat.mp3'
import r3HornVictory from '../../assets/audio/r3_horn_victory.mp3'
import r3ChargeDrums from '../../assets/audio/r3_charge_drums.mp3'
import r3ChargeArmy from '../../assets/audio/r3_charge_army.mp3'
import r3ChargeScream from '../../assets/audio/r3_charge_scream.mp3'
import r3ChargeVoice from '../../assets/audio/r3_charge_voice.mp3'
import r3ChargeCrowd from '../../assets/audio/r3_charge_crowd.mp3'
import r3VictoryCheer from '../../assets/audio/r3_victory_cheer.mp3'
import r3HeroicCharge from '../../assets/audio/r3_heroic_charge.mp3'
import r3SfxSwordsClash from '../../assets/audio/r3_sfx_swords_clash.mp3'
import r3SfxBoilingOil from '../../assets/audio/r3_sfx_boiling_oil.mp3'
import r3SfxSahiBoom from '../../assets/audio/r3_sfx_sahi_boom.mp3'
import r4FsWarcryYargh from '../../assets/audio/r4_fs_warcry_yargh.mp3'

import dlHorseNeigh from '../../assets/audio/dl_horse_neigh.mp3'
import dlHorseGallop from '../../assets/audio/dl_horse_gallop.mp3'
import dlHorseWalk from '../../assets/audio/dl_horse_walk.mp3'
import dlMusketCinematic from '../../assets/audio/dl_musket_cinematic.mp3'
import dlMusketSingle from '../../assets/audio/dl_musket_single.mp3'
import dlBombExp from '../../assets/audio/dl_bomb_exp.mp3'
import dlMedExp from '../../assets/audio/dl_med_exp.mp3'
import dlDistExp from '../../assets/audio/dl_dist_exp.mp3'
import dlSwordUnsheath from '../../assets/audio/dl_sword_unsheath.mp3'
import dlMetalHit from '../../assets/audio/dl_metal_hit.mp3'
import dlMeleePunch from '../../assets/audio/dl_melee_punch.mp3'
import dlCrowdScream from '../../assets/audio/dl_crowd_scream.mp3'
import dlHeartbeat from '../../assets/audio/dl_heartbeat.mp3'

import realBowSfx from '../../assets/audio/sfx_real_bow.mp3'
import realCannonSfx from '../../assets/audio/sfx_real_cannon.mp3'
import realCannonHitSfx from '../../assets/audio/sfx_real_cannon_hit.mp3'
import realCavalrySfx from '../../assets/audio/sfx_real_cavalry.mp3'
import realArmorHitSfx from '../../assets/audio/r2_sfx_armor_hit.mp3'

export type SfxKind =
  | 'click'
  | 'select'
  | 'error'
  | 'coin'
  | 'build'
  | 'horn'
  | 'march'
  | 'scout'
  | 'salvo'
  | 'ship_depart'
  | 'ship_broadside'
  | 'ship_shield'
  | 'ship_maneuver'
  | 'ship_sink'
  | 'alarm'
  | 'heartbeat'
  | 'cannon'
  | 'sahi'
  | 'musket'
  | 'sapper'
  | 'sword'
  | 'shield'
  | 'cavalry'
  | 'oil'
  | 'combo'
  | 'arrow'
  | 'hit'
  | 'tower'
  | 'victory'
  | 'defeat'
  | 'chest'
  | 'pass'

export type VoiceKind =
  | 'allah'
  | 'hucum'
  | 'saldirin'
  | 'vurun'
  | 'ates'
  | 'sahi'
  | 'kalkan'
  | 'kule'
  | 'koruyun'
  | 'yardim'
  | 'gecmesin'
  | 'yag'
  | 'zafer'

export type MusicMode = 'none' | 'castle' | 'march' | 'battle' | 'raid'

export type ToastTone = 'gold' | 'emerald' | 'crimson' | 'sky'
export type BurstKind = 'victory' | 'gold' | 'chest' | 'spark'

export interface ToastItem {
  id: number
  title: string
  detail?: string
  tone: ToastTone
}

export interface FloaterItem {
  id: number
  text: string
  tone: ToastTone
}

export interface AudioPrefs {
  voices: boolean
  combatSfx: boolean
  weather: boolean
  uiSfx: boolean
}

function loadAudioPrefs(): AudioPrefs {
  const def: AudioPrefs = { voices: true, combatSfx: true, weather: true, uiSfx: true }
  if (typeof localStorage === 'undefined') return def
  try {
    const raw = localStorage.getItem('tf-audio-prefs')
    if (!raw) return def
    const p = JSON.parse(raw)
    return {
      voices: p.voices !== false,
      combatSfx: p.combatSfx !== false,
      weather: p.weather !== false,
      uiSfx: p.uiSfx !== false,
    }
  } catch {
    return def
  }
}

export const soundEnabled = ref(typeof localStorage !== 'undefined' ? localStorage.getItem('tf-sound') !== 'off' : true)
export const musicEnabled = ref(typeof localStorage !== 'undefined' ? localStorage.getItem('tf-music') !== 'off' : true)
export const audioPrefs = reactive<AudioPrefs>(loadAudioPrefs())
export const motionPaused = ref(typeof localStorage !== 'undefined' ? localStorage.getItem('tf-motion') === 'paused' : false)

export function toggleAudioPref(key: keyof AudioPrefs) {
  audioPrefs[key] = !audioPrefs[key]
  try { localStorage.setItem('tf-audio-prefs', JSON.stringify(audioPrefs)) } catch {}
  if (key === 'weather') syncWeatherPlayback()
  if (key === 'voices' && !audioPrefs.voices && activeVoiceEl) stopMedia(activeVoiceEl)
}
export const watchedWarId = ref<number | null>(null)

export const toasts = reactive<ToastItem[]>([])
export const floaters = reactive<FloaterItem[]>([])

type BurstListener = (kind: BurstKind) => void
const burstListeners = new Set<BurstListener>()

let nextId = 1
let audioCtx: AudioContext | null = null
let masterBus: AudioNode | null = null
let noise: AudioBuffer | undefined
const playing = new Set<AudioScheduledSourceNode>()

type PlayingMode = Exclude<MusicMode,'none'>
const MUSIC_LISTS: Record<PlayingMode, string[]> = {
  castle: [feFullEnsemble, castleMusic, portOriginal, r2LutePalace, kmIbnAlNoor,
    r2EasternThought, r2LordLand, r2TellerTales, dlBattleEnding, r2Angevin],
  march: [kmOldRoad, portOriginal, r2Crusade, kmIbnAlNoor, feDeepDrums,
    marchMusic, r2Intrepid, r2Scarab],
  battle: [kmExoticBattle, siegeOriginal, feDeepDrums, dlWarriorDrums,
    r2ClashDefiant, r2Titans, battleMusic],
  raid: [kmReturnMummy, feDeepDrums, mSavasFirtinasi, siegeOriginal,
    dlWarriorDrums, r2ImpendingBoom, r2Volatile, r2Chasm, r2HeroDown, raidMusic],
}
const marches = [dlMehterMars15, dlMehterOsmanPasa, dlMehterGencOsman, mehter46, mehterCeddin]
const position:Partial<Record<PlayingMode,number>> = {}
const recentMusic:string[]=[]
let marchIndex=Math.floor(Math.random()*marches.length)
let regularCount=0

// Separate cursors survive short battles and map changes. Pausing never advances a list.
function nextMusic(mode:PlayingMode):string {
  if(regularCount>=4 && mode!=='raid'){
    regularCount=0
    return marches[marchIndex++ % marches.length]
  }
  const list=MUSIC_LISTS[mode]
  let i=position[mode]??Math.floor(Math.random()*list.length)
  for(let n=0;n<list.length && recentMusic.includes(list[i]);n++)i=(i+1)%list.length
  position[mode]=(i+1)%list.length
  const song=list[i]
  recentMusic.push(song)
  if(recentMusic.length>4)recentMusic.shift()
  regularCount++
  return song
}

const MUSIC_VOL: Record<Exclude<MusicMode, 'none'>, number> = {
  castle: 0.46,
  march: 0.48,
  battle: 0.52,
  raid: 0.54,
}

const WEATHER_URLS: Record<number, string> = {
  0: sunAmbience,
  1: rainAmbience,
  2: snowAmbience,
  3: mistAmbience,
  4: stormAmbience,
}
const WEATHER_VOL: Record<number, number> = {
  0: 0.22,
  1: 0.32,
  2: 0.30,
  3: 0.26,
  4: 0.38,
}

// Multi-sample variation pools so battles feel organic and never repetitive
const SAMPLE_POOLS: Partial<Record<SfxKind, { urls: string[]; vol: number }>> = {
  horn: { urls: [r3HornWarfare, r3HornFx], vol: 0.86 },
  march: { urls: [r3ChargeArmy, r3ChargeDrums], vol: 0.80 },
  scout: { urls: [dlHorseWalk], vol: 0.72 },
  alarm: { urls: [r3HornThreat], vol: 0.90 },
  heartbeat: { urls: [dlHeartbeat], vol: 0.72 },
  sword: { urls: [r3SfxSwordsClash, dlMetalHit, dlSwordUnsheath], vol: 0.74 },
  shield: { urls: [realArmorHitSfx], vol: 0.80 },
  hit: { urls: [realArmorHitSfx, dlMeleePunch, dlMetalHit], vol: 0.72 },
  arrow: { urls: [realBowSfx], vol: 0.74 },
  cavalry: { urls: [dlHorseNeigh, dlHorseGallop, realCavalrySfx], vol: 0.76 },
  musket: { urls: [dlMusketCinematic, dlMusketSingle], vol: 0.80 },
  cannon: { urls: [realCannonSfx, dlDistExp], vol: 0.88 },
  sapper: { urls: [dlBombExp], vol: 0.90 },
  tower: { urls: [realCannonHitSfx, dlMedExp], vol: 0.92 },
  sahi: { urls: [r3SfxSahiBoom], vol: 0.95 },
  oil: { urls: [r3SfxBoilingOil], vol: 0.86 },
  combo: { urls: [r3HeroicCharge, r3ChargeCrowd, r3ChargeDrums], vol: 0.84 },
}

const BATTLE_CRIES_BG: string[] = [r3ChargeScream, r3ChargeVoice, r4FsWarcryYargh]

// Authentic Studio-Mastered Turkish Ottoman War Cries & Battle Commands
const VOICE_URLS: Record<VoiceKind, { url: string; vol: number }> = {
  allah: { url: vAllah, vol: 0.96 },
  hucum: { url: vHucum, vol: 0.96 },
  saldirin: { url: vSaldirin, vol: 0.96 },
  vurun: { url: vVurun, vol: 0.95 },
  ates: { url: vAtes, vol: 0.96 },
  sahi: { url: vSahi, vol: 0.96 },
  kule: { url: vSahi, vol: 0.94 },
  kalkan: { url: vKalkan, vol: 0.94 },
  koruyun: { url: vKoruyun, vol: 0.96 },
  yardim: { url: vKoruyun, vol: 0.94 },
  gecmesin: { url: vGecmesin, vol: 0.95 },
  yag: { url: vGecmesin, vol: 0.92 },
  zafer: { url: r3VictoryCheer, vol: 0.92 },
}

let musicEl: HTMLAudioElement | null = null
let weatherEl: HTMLAudioElement | null = null
let activeVoiceEl: HTMLAudioElement | null = null
let currentTrack = ''
let currentMusic: MusicMode = 'none'
let currentWeather: number | null = null
let unlocked = false
let restoreMusicTimer = 0
let fadeMusicTimer = 0
let lastVoiceAt = 0
let lastBgCryAt = 0
const sampleCache = new Map<string, HTMLAudioElement>()
const poolIndex = new Map<string, number>()

function fadeElVolume(el: HTMLAudioElement, targetVol: number, durationMs = 650) {
  clearInterval(fadeMusicTimer)
  const startVol = el.volume
  const steps = Math.max(4, Math.round(durationMs / 45))
  let step = 0
  fadeMusicTimer = window.setInterval(() => {
    step++
    if (!el || el.paused || step >= steps) {
      if (el) el.volume = Math.max(0, Math.min(1, targetVol))
      clearInterval(fadeMusicTimer)
      return
    }
    el.volume = Math.max(0, Math.min(1, startVol + ((targetVol - startVol) * step) / steps))
  }, 45)
}

export function syncMotionAttribute() {
  if (typeof document === 'undefined') return
  if (motionPaused.value) document.documentElement.setAttribute('data-motion', 'paused')
  else document.documentElement.removeAttribute('data-motion')
}

function stopMedia(el: HTMLAudioElement | null) {
  if (!el) return
  try {
    el.pause()
    el.currentTime = 0
  } catch {}
}

function duckMusic(factor: number, holdMs: number) {
  if (currentMusic === 'none' || !musicEl || musicEl.paused) return
  musicEl.volume = MUSIC_VOL[currentMusic] * 0.84 * factor
  clearTimeout(restoreMusicTimer)
  restoreMusicTimer = window.setTimeout(() => {
    if (musicEl && currentMusic !== 'none') {
      musicEl.volume = MUSIC_VOL[currentMusic] * 0.84
    }
  }, holdMs)
}

function syncMusicPlayback() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  if (!soundEnabled.value || !musicEnabled.value || document.hidden || currentMusic === 'none') {
    if (musicEl) {
      try { musicEl.pause() } catch {}
    }
    return
  }
  if (!currentTrack) currentTrack = nextMusic(currentMusic)
  const vol = MUSIC_VOL[currentMusic]
  if (!musicEl) {
    musicEl = new Audio()
    musicEl.loop = false
    musicEl.onended = () => {
      currentTrack = ''
      syncMusicPlayback()
    }
    // Smooth 3-second fade-out near end of track so clipped tracks transition cleanly!
    musicEl.ontimeupdate = () => {
      if (!musicEl || currentMusic === 'none' || !Number.isFinite(musicEl.duration) || musicEl.duration < 8) return
      const left = musicEl.duration - musicEl.currentTime
      if (left <= 3 && left >= 0) {
        const base = MUSIC_VOL[currentMusic] * 0.88
        musicEl.volume = Math.max(0.02, base * (left / 3))
      }
    }
    musicEl.preload = 'auto'
  }
  const tag = currentMusic + ':' + currentTrack
  const targetVol = vol * 0.88
  const changed = musicEl.dataset.mode !== tag
  if (changed) {
    musicEl.dataset.mode = tag
    musicEl.src = currentTrack
    musicEl.currentTime = 0
    musicEl.volume = 0.04
  }
  musicEl.play().then(() => {
    if (musicEl) fadeElVolume(musicEl, targetVol, changed ? 900 : 400)
  }).catch(() => {})
}

function syncWeatherPlayback() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  if (!soundEnabled.value || !audioPrefs.weather || document.hidden || currentWeather === null) {
    if (weatherEl) {
      try { weatherEl.pause() } catch {}
    }
    return
  }
  const key = currentWeather in WEATHER_URLS ? currentWeather : 0
  const url = WEATHER_URLS[key]
  const vol = WEATHER_VOL[key] ?? 0.28
  if (!weatherEl) {
    weatherEl = new Audio()
    weatherEl.loop = true
    weatherEl.preload = 'auto'
  }
  if (weatherEl.dataset.sky !== String(key)) {
    weatherEl.dataset.sky = String(key)
    weatherEl.src = url
    weatherEl.currentTime = 0
  }
  weatherEl.volume = vol * 0.68
  weatherEl.play().catch(() => {})
}

export function setMusicMode(mode: MusicMode) {
  if (currentMusic === mode && musicEl && !musicEl.paused) return
  if (currentMusic !== mode) {
    currentTrack = ''
  }
  currentMusic = mode
  syncMusicPlayback()
}

export function setWeatherAudio(sky: number | null) {
  if (currentWeather === sky && weatherEl && !weatherEl.paused) return
  currentWeather = sky
  syncWeatherPlayback()
}

export function toggleSound() {
  soundEnabled.value = !soundEnabled.value
  try { localStorage.setItem('tf-sound', soundEnabled.value ? 'on' : 'off') } catch {}
  if (soundEnabled.value) {
    unlockAudio()
    playSfx('select')
    syncMusicPlayback()
    syncWeatherPlayback()
  } else {
    silence()
  }
}

export function toggleMusic() {
  musicEnabled.value = !musicEnabled.value
  try { localStorage.setItem('tf-music', musicEnabled.value ? 'on' : 'off') } catch {}
  if (musicEnabled.value && soundEnabled.value) {
    unlockAudio()
    syncMusicPlayback()
  } else if (musicEl) {
    try { musicEl.pause() } catch {}
  }
}

export function toggleMotion() {
  motionPaused.value = !motionPaused.value
  try { localStorage.setItem('tf-motion', motionPaused.value ? 'paused' : 'live') } catch {}
  syncMotionAttribute()
}

export function canAnimate(): boolean {
  if (motionPaused.value) return false
  if (typeof window === 'undefined') return false
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function silence() {
  if (musicEl) try { musicEl.pause() } catch {}
  if (weatherEl) try { weatherEl.pause() } catch {}
  if (activeVoiceEl) stopMedia(activeVoiceEl)
  playing.forEach((src) => {
    try { src.stop() } catch {}
  })
  playing.clear()
  if (audioCtx && audioCtx.state === 'running') audioCtx.suspend().catch(() => {})
}

function ensureContext(): AudioContext | null {
  if (!soundEnabled.value || typeof window === 'undefined' || document.hidden) return null
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!audioCtx || audioCtx.state === 'closed') {
    try {
      audioCtx = new Ctor()
      const comp = audioCtx.createDynamicsCompressor()
      comp.threshold.value = -14
      comp.knee.value = 18
      comp.ratio.value = 4
      comp.attack.value = 0.003
      comp.release.value = 0.15
      const gain = audioCtx.createGain()
      gain.gain.value = 0.95
      gain.connect(comp).connect(audioCtx.destination)
      masterBus = gain
      noise = undefined
    } catch {
      return null
    }
  }
  return audioCtx
}

function outNode(ctx: AudioContext): AudioNode {
  return masterBus || ctx.destination
}

function preloadUrl(url: string) {
  if (!sampleCache.has(url)) {
    const a = new Audio(url)
    a.preload = 'auto'
    sampleCache.set(url, a)
  }
}

export function unlockAudio() {
  unlocked = true
  const ctx = ensureContext()
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    try {
      const buf = ctx.createBuffer(1, 1, ctx.sampleRate)
      const src = ctx.createBufferSource()
      src.buffer = buf
      src.connect(outNode(ctx))
      src.start(0)
    } catch {}
  }
  for (const s of Object.values(SAMPLE_POOLS)) {
    if (s) s.urls.forEach(preloadUrl)
  }
  for (const v of Object.values(VOICE_URLS)) {
    preloadUrl(v.url)
  }
  BATTLE_CRIES_BG.forEach(preloadUrl)
  preloadUrl(r3HornVictory)
  preloadUrl(r3VictoryCheer)
  preloadUrl(dlCrowdScream)
  syncMusicPlayback()
  syncWeatherPlayback()
}

if (typeof document !== 'undefined') {
  const gestureUnlock = () => {
    if (!unlocked || audioCtx?.state === 'suspended' || (soundEnabled.value && musicEnabled.value && currentMusic !== 'none' && musicEl?.paused)) {
      unlockAudio()
    }
  }
  document.addEventListener('pointerdown', gestureUnlock, { passive: true })
  document.addEventListener('touchstart', gestureUnlock, { passive: true })
  document.addEventListener('keydown', gestureUnlock, { passive: true })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) silence()
    else if (soundEnabled.value) {
      syncMusicPlayback()
      syncWeatherPlayback()
    }
  })
}

function withAudio(fn: (ctx: AudioContext) => void) {
  const ctx = ensureContext()
  if (!ctx) return
  if (ctx.state === 'suspended') {
    ctx.resume().then(() => {
      if (!document.hidden && soundEnabled.value) {
        try { fn(ctx) } catch {}
      }
    }).catch(() => {})
  } else {
    try { fn(ctx) } catch {}
  }
}

function start(src: AudioScheduledSourceNode, at: number, duration: number) {
  playing.add(src)
  src.onended = () => {
    playing.delete(src)
    src.disconnect()
  }
  src.start(at)
  src.stop(at + duration)
}

function getNoise(ctx: AudioContext): AudioBuffer {
  if (!noise || noise.sampleRate !== ctx.sampleRate) {
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  return noise
}

function tone(
  ctx: AudioContext,
  freq: number,
  offset: number,
  duration: number,
  type: OscillatorType = 'triangle',
  volume = 0.14,
  slideTo?: number
) {
  const at = ctx.currentTime + offset
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, at)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), at + duration)
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(volume, at + Math.min(0.012, duration * 0.2))
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
  osc.connect(gain).connect(outNode(ctx))
  start(osc, at, duration + 0.02)
}

function noiseBurst(ctx: AudioContext, offset: number, duration: number, filterFreq: number, volume = 0.2) {
  const at = ctx.currentTime + offset
  const src = ctx.createBufferSource()
  src.buffer = getNoise(ctx)
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(filterFreq, at)
  filter.frequency.exponentialRampToValueAtTime(Math.max(60, filterFreq * 0.2), at + duration)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(volume, at)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
  src.connect(filter).connect(gain).connect(outNode(ctx))
  start(src, at, duration + 0.01)
}

function drum(ctx: AudioContext, at: number, force = 1) {
  tone(ctx, 130, at, 0.34, 'sine', 0.26 * force, 46)
  noiseBurst(ctx, at, 0.08, 1200, 0.16 * force)
}

function pickFromPool(key: string, urls: string[]): string {
  if (urls.length === 1) return urls[0]
  const prev = poolIndex.get(key) ?? -1
  let next = Math.floor(Math.random() * urls.length)
  if (next === prev) next = (prev + 1) % urls.length
  poolIndex.set(key, next)
  return urls[next]
}

function playSample(url: string, volume = 0.8) {
  if (!soundEnabled.value || typeof window === 'undefined' || document.hidden) return
  try {
    const base = sampleCache.get(url)
    const el = base ? (base.cloneNode() as HTMLAudioElement) : new Audio(url)
    el.volume = Math.min(1, volume)
    el.play().catch(() => {})
  } catch {}
}

// Plays authentic studio-mastered Turkish Ottoman war cries cleanly on a dedicated single voice channel
export function playVoice(kind: VoiceKind, force = false) {
  if (!soundEnabled.value || !audioPrefs.voices || typeof window === 'undefined' || document.hidden) return
  const now = Date.now()
  const minGap = force ? 420 : 1700
  if (now - lastVoiceAt < minGap) return
  const spec = VOICE_URLS[kind]
  if (!spec) return
  lastVoiceAt = now
  if (activeVoiceEl) stopMedia(activeVoiceEl)
  try {
    const base = sampleCache.get(spec.url)
    const el = base ? (base.cloneNode() as HTMLAudioElement) : new Audio(spec.url)
    el.volume = Math.min(1, spec.vol)
    activeVoiceEl = el
    duckMusic(0.44, 2100)
    el.play().catch(() => {})
  } catch {}
}

// Opening cinematic plays the clean Ottoman Mehter March (Ceddin Deden)!
export function playOpening(): () => void {
  if (!soundEnabled.value || !musicEnabled.value || typeof window === 'undefined') return () => {}
  const el = new Audio(mehterCeddin)
  el.loop = true
  el.volume = 0.54
  el.play().catch(() => {})
  return () => stopMedia(el)
}

const lastCue = new Map<SfxKind, number>()

const UI_SFX_SET = new Set<SfxKind>(['click', 'select', 'error', 'coin', 'build', 'chest', 'pass'])

export function playSfx(kind: SfxKind) {
  const now = Date.now()
  const minGap = kind === 'sword' || kind === 'hit' || kind === 'arrow' || kind === 'cavalry' ? 185 : 80
  if (now - (lastCue.get(kind) ?? 0) < minGap) return
  lastCue.set(kind, now)
  if (!soundEnabled.value || typeof document === 'undefined' || document.hidden) return
  if (UI_SFX_SET.has(kind)) {
    if (!audioPrefs.uiSfx) return
  } else {
    if (!audioPrefs.combatSfx) return
  }

  if (kind === 'victory') {
    duckMusic(0.38, 2800)
    playSample(r3HornVictory, 0.90)
    window.setTimeout(() => {
      if (soundEnabled.value && !document.hidden) playSample(r3VictoryCheer, 0.88)
    }, 520)
    return
  }

  if (kind === 'salvo') {
    duckMusic(0.42, 2400)
    playVoice('sahi', true)
    window.setTimeout(() => playSample(r3SfxSahiBoom, 0.96), 300)
    window.setTimeout(() => playSample(realCannonSfx, 0.88), 580)
    window.setTimeout(() => playSample(dlMedExp, 0.82), 820)
    withAudio((ctx) => {
      // Rolling sea spray & broadside water splash layer
      noiseBurst(ctx, 0.52, 0.75, 1650, 0.16)
      noiseBurst(ctx, 0.85, 0.9, 980, 0.14)
    })
    return
  }

  if (kind === 'ship_depart') {
    duckMusic(0.54, 1800)
    playSample(r3HornFx, 0.84)
    withAudio((ctx) => {
      // Swelling ocean wave + wooden galley hull creak + rhythmic oar dip
      noiseBurst(ctx, 0.05, 1.2, 680, 0.18)
      tone(ctx, 92, 0.12, 0.55, 'triangle', 0.11, 64)
      noiseBurst(ctx, 0.65, 0.85, 1150, 0.13)
      tone(ctx, 118, 0.8, 0.42, 'sine', 0.08, 86)
    })
    return
  }

  if (kind === 'ship_broadside') {
    duckMusic(0.46, 1700)
    playSample(realCannonSfx, 0.92)
    window.setTimeout(() => playSample(dlMedExp, 0.82), 210)
    window.setTimeout(() => playSample(dlDistExp, 0.74), 420)
    withAudio((ctx) => {
      // Heavy timber recoil + ocean cannonball splash plumes
      tone(ctx, 84, 0, 0.28, 'sine', 0.22, 36)
      noiseBurst(ctx, 0.34, 0.7, 1800, 0.18)
      noiseBurst(ctx, 0.58, 0.65, 1200, 0.14)
    })
    return
  }

  if (kind === 'ship_shield') {
    playSample(realArmorHitSfx, 0.80)
    withAudio((ctx) => {
      // Heavy oak hull brace + rolling wave wash
      tone(ctx, 130, 0, 0.26, 'triangle', 0.15, 76)
      noiseBurst(ctx, 0.08, 0.8, 720, 0.15)
    })
    return
  }

  if (kind === 'ship_maneuver') {
    playSample(r3ChargeDrums, 0.68)
    withAudio((ctx) => {
      // Billowing sail gust + fast bow-wave cut + oar stroke
      noiseBurst(ctx, 0, 0.65, 1450, 0.16)
      noiseBurst(ctx, 0.35, 0.75, 920, 0.14)
      tone(ctx, 165, 0.1, 0.35, 'sine', 0.09, 110)
    })
    return
  }

  if (kind === 'ship_sink') {
    duckMusic(0.48, 1600)
    playSample(realCannonHitSfx, 0.88)
    withAudio((ctx) => {
      // Hull splintering + deep water plunge
      tone(ctx, 110, 0.05, 0.48, 'sawtooth', 0.12, 38)
      noiseBurst(ctx, 0.18, 1.05, 860, 0.20)
    })
    return
  }

  const pool = SAMPLE_POOLS[kind]
  if (pool) {
    if (kind === 'cannon' || kind === 'sahi' || kind === 'tower' || kind === 'sapper' || kind === 'alarm') {
      duckMusic(0.50, 900)
    }
    const picked = pickFromPool(kind, pool.urls)
    playSample(picked, pool.vol * 0.92)

    // Extra dramatic layer when a tower/wall falls or intense melee clashes happen
    if (kind === 'tower') {
      window.setTimeout(() => {
        if (soundEnabled.value && !document.hidden) playSample(dlCrowdScream, 0.52)
      }, 240)
    } else if (kind === 'sword' && now - lastBgCryAt > 3600 && Math.random() < 0.28) {
      lastBgCryAt = now
      playSample(pickFromPool('bgcry', BATTLE_CRIES_BG), 0.44)
    }
    return
  }

  withAudio((ctx) => {
    switch (kind) {
      case 'click':
        noiseBurst(ctx, 0, 0.024, 1500, 0.09)
        tone(ctx, 350, 0, 0.03, 'sine', 0.06, 215)
        break
      case 'select':
        tone(ctx, 520, 0, 0.055, 'sine', 0.085)
        tone(ctx, 680, 0.04, 0.08, 'sine', 0.08)
        break
      case 'error':
        tone(ctx, 185, 0, 0.11, 'triangle', 0.14, 120)
        tone(ctx, 130, 0.08, 0.14, 'sine', 0.14, 88)
        break
      case 'coin':
        tone(ctx, 880, 0, 0.1, 'sine', 0.13)
        tone(ctx, 1175, 0.06, 0.13, 'sine', 0.13)
        tone(ctx, 1568, 0.12, 0.2, 'sine', 0.12)
        break
      case 'build':
        noiseBurst(ctx, 0, 0.09, 1050, 0.17)
        tone(ctx, 140, 0, 0.12, 'triangle', 0.15, 65)
        tone(ctx, 440, 0.09, 0.16, 'sine', 0.11)
        tone(ctx, 587, 0.16, 0.22, 'sine', 0.11)
        break
      case 'defeat':
        drum(ctx, 0, 0.82)
        tone(ctx, 311.13, 0.02, 0.3, 'triangle', 0.14)
        tone(ctx, 293.66, 0.3, 0.32, 'triangle', 0.14)
        tone(ctx, 220.0, 0.62, 0.65, 'triangle', 0.15, 174)
        break
      case 'chest':
        noiseBurst(ctx, 0, 0.06, 1500, 0.13)
        ;[523, 659, 784, 1046, 1318, 1568].forEach((f, idx) => {
          tone(ctx, f, idx * 0.055, 0.24, 'sine', 0.13)
        })
        break
      case 'pass':
        tone(ctx, 523.25, 0, 0.14, 'sine', 0.12)
        tone(ctx, 659.25, 0.09, 0.16, 'sine', 0.12)
        tone(ctx, 783.99, 0.18, 0.24, 'sine', 0.13)
        break
    }
  })
}

export function pushToast(title: string, detail?: string, toneName: ToastTone = 'gold') {
  const id = nextId++
  toasts.push({ id, title, detail, tone: toneName })
  if (toasts.length > 4) toasts.shift()
  window.setTimeout(() => {
    const idx = toasts.findIndex((t) => t.id === id)
    if (idx >= 0) toasts.splice(idx, 1)
  }, 4200)
}

export function spawnFloater(text: string, toneName: ToastTone = 'gold') {
  if (!canAnimate()) return
  const id = nextId++
  floaters.push({ id, text, tone: toneName })
  window.setTimeout(() => {
    const idx = floaters.findIndex((f) => f.id === id)
    if (idx >= 0) floaters.splice(idx, 1)
  }, 1500)
}

export function onBurst(listener: BurstListener) {
  burstListeners.add(listener)
  return () => burstListeners.delete(listener)
}

export function triggerBurst(kind: BurstKind = 'gold') {
  if (!canAnimate()) return
  burstListeners.forEach((fn) => fn(kind))
}

export function celebrate(title: string, detail?: string, opts?: { sfx?: SfxKind; burst?: BurstKind; tone?: ToastTone }) {
  pushToast(title, detail, opts?.tone ?? 'gold')
  if (opts?.sfx) playSfx(opts.sfx)
  if (opts?.burst) triggerBurst(opts.burst)
}

const HERO_NAMES: Record<string, string> = {
  Defne: 'Malkoçoğlu',
  Bora: 'Akıncı Beyi',
  Ayça: 'Barbaros',
  Turgut: 'Turgut Reis',
  Umay: 'Evrenos Bey',
  Alaz: 'Ulubatlı Hasan',
}

export function heroTitle(key?: string | null): string {
  if (!key) return ''
  return HERO_NAMES[key] ?? key
}
