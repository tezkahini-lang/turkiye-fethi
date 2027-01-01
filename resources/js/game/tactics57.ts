import { L } from './i18n'

export interface TacticalPosture {
  id: number
  name: string
  hint: string
  bestOrders: number[]
  badOrders: number[]
}

export interface AttackTacticOutcome {
  verdict: 'counter' | 'neutral' | 'blunder'
  label: string
  dmgMult: number
  takenMult: number
  castleRepair: number
}

export interface DefenseTacticOutcome {
  verdict: 'counter' | 'neutral' | 'blunder'
  label: string
  fireMult: number
  wallTakenMult: number
  oilMult: number
  repairMult: number
}

export const ENEMY_CASTLE_POSTURES: TacticalPosture[] = [
  {
    id: 0,
    name: 'Kule & Ok Yağmuru',
    hint: 'Surlardan yoğun ateş geliyor · Kalkan veya Kuleleri Sustur seç!',
    bestOrders: [1, 2],
    badOrders: [0],
  },
  {
    id: 1,
    name: 'Sur Tahkimatı',
    hint: 'Düşman surları takviye ediyor · Hücum veya Baraj/Mehter ile yar!',
    bestOrders: [0, 3],
    badOrders: [2],
  },
  {
    id: 2,
    name: 'Hurûç Baskını',
    hint: 'Garnizon karşı çıkış yapıyor · Hilal Baskını veya Kalkan ile kır!',
    bestOrders: [4, 2],
    badOrders: [1],
  },
]

export const ENEMY_RAID_INTENTS: TacticalPosture[] = [
  {
    id: 0,
    name: 'Yakın Hücum',
    hint: 'Düşman kapıya yığılıyor · Kızgın Yağ, Hurûç veya Tahkimat seç!',
    bestOrders: [0, 3, 5],
    badOrders: [1, 4],
  },
  {
    id: 1,
    name: 'Menzilli Ateş',
    hint: 'Düşman geriden ateş açıyor · Karşı Topçu, Top/Ok Ateşi veya Tahkimat seç!',
    bestOrders: [4, 1, 5],
    badOrders: [0, 3],
  },
  {
    id: 2,
    name: 'Koçbaşı & Sur Kırma',
    hint: 'Koçbaşı surları dövüyor · Sur Onar veya Hurûç ile gedikleri koru!',
    bestOrders: [2, 3],
    badOrders: [0],
  },
]

export function nextEnemyCastlePosture(
  round: number,
  seed: number,
  hasStructures: boolean
): TacticalPosture {
  const pool = hasStructures ? [0, 1, 2] : [1, 2]
  const idx = pool[Math.abs(seed + round * 7) % pool.length]
  return ENEMY_CASTLE_POSTURES[idx]
}

export function nextEnemyRaidIntent(round: number, seed: number): TacticalPosture {
  const idx = Math.abs(seed + round * 5) % ENEMY_RAID_INTENTS.length
  return ENEMY_RAID_INTENTS[idx]
}

export function evaluateAttackTactic(
  postureId: number,
  order: number,
  playerPresent: boolean
): AttackTacticOutcome {
  let verdict: AttackTacticOutcome['verdict'] = 'neutral'
  let label = ''
  let dmgMult = 1
  let takenMult = 1
  let castleRepair = 0

  if (postureId === 0) {
    // Kule & Ok Yağmuru
    if (order === 1) {
      verdict = 'counter'
      label = L('⚡ KARŞI HAMLE! Kule ateşi bastırıldı (+%40 hasar)', '⚡ COUNTER! Tower fire suppressed (+40% dmg)')
      dmgMult = 1.4
      takenMult = 0.76
    } else if (order === 2) {
      verdict = 'counter'
      label = L('⚡ KALKAN DUVARI! Ok yağmuru kırıldı (−%55 zayiat)', '⚡ SHIELD WALL! Arrow hail blocked (−55% casualties)')
      dmgMult = 1.15
      takenMult = 0.45
    } else if (order === 0) {
      verdict = 'blunder'
      label = L('⚠ KULE ATEŞİ! Açık hücum yoğun kule ateşine yakalandı', '⚠ TOWER FIRE! Open charge caught under heavy tower fire')
      dmgMult = 0.76
      takenMult = 1.56
    }
  } else if (postureId === 1) {
    // Sur Tahkimatı
    if (order === 0 || order === 3) {
      verdict = 'counter'
      label = L('⚡ SUR YARILDI! Tahkimat darmadağın (+%45 hasar)', '⚡ WALLS BREACHED! Fortifications shattered (+45% dmg)')
      dmgMult = 1.45
      takenMult = 0.84
    } else if (order === 2) {
      verdict = 'blunder'
      label = L('⚠ YANLIŞ HAMLE! Pasif bekleyişte kale suru onardı', '⚠ BLUNDER! Enemy repaired the walls while we held back')
      dmgMult = 0.58
      takenMult = 1.15
      castleRepair = 0.1
    }
  } else if (postureId === 2) {
    // Hurûç Baskını
    if (order === 4) {
      verdict = 'counter'
      label = L('⚡ HİLAL KISKACI! Karşı çıkış bozguna uğradı (+%48 hasar)', '⚡ CRESCENT PINCER! Enemy sortie routed (+48% dmg)')
      dmgMult = 1.48
      takenMult = 0.66
    } else if (order === 2) {
      verdict = 'counter'
      label = L('⚡ SAFLAR DAYANDI! Hurûç püskürtüldü (−%48 zayiat)', '⚡ LINES HELD! Enemy sortie repelled (−48% casualties)')
      dmgMult = 1.2
      takenMult = 0.52
    } else if (order === 1) {
      verdict = 'blunder'
      label = L('⚠ YAN HATTAN BASKIN! Garnizon birliklerimizi sarstı', '⚠ FLANKED! Garrison sortie rattled our ranks')
      dmgMult = 0.74
      takenMult = 1.5
    }
  }

  // Commander active presence bonus: +15% attack damage & -12% casualties when actively commanding
  if (playerPresent) {
    dmgMult *= 1.15
    takenMult *= 0.88
  }

  return { verdict, label, dmgMult, takenMult, castleRepair }
}

export function evaluateDefenseTactic(
  intentId: number,
  order: number,
  ownerPresent: boolean
): DefenseTacticOutcome {
  let verdict: DefenseTacticOutcome['verdict'] = 'neutral'
  let label = ''
  let fireMult = 1
  let wallTakenMult = 1
  let oilMult = 1
  let repairMult = 1

  if (intentId === 0) {
    // Yakın Hücum
    if (order === 0) {
      verdict = 'counter'
      label = L('⚡ KIZGIN YAĞ İSABETİ! Öncü düşman eridi', '⚡ DIRECT HIT! Boiling oil melted the vanguard')
      fireMult = 1.58
      wallTakenMult = 0.6
      oilMult = 1.85
    } else if (order === 3) {
      verdict = 'counter'
      label = L('⚡ HURÛÇ BASKINI! Ön saflar geri püskürtüldü', '⚡ SORTIE! Enemy vanguard pushed back')
      fireMult = 1.48
      wallTakenMult = 0.72
    } else if (order === 5) {
      verdict = 'counter'
      label = L('⚡ NÖBET & TAHKİMAT! Kalkan hattı hücumu kırdı', '⚡ BRACED! Shield line broke the charge')
      fireMult = 1.24
      wallTakenMult = 0.56
    } else if (order === 1 || order === 4) {
      verdict = 'blunder'
      label = L('⚠ YANLIŞ SAVUNMA! Düşman dibe girdi, uzun menzil aştı', '⚠ WRONG ORDER! Enemy closed in beneath ranged fire')
      fireMult = 0.72
      wallTakenMult = 1.42
    }
  } else if (intentId === 1) {
    // Menzilli Ateş
    if (order === 4) {
      verdict = 'counter'
      label = L('⚡ KARŞI TOPÇU! Arka bataryalar susturuldu', '⚡ COUNTER-BATTERY! Enemy artillery silenced')
      fireMult = 1.72
      wallTakenMult = 0.58
    } else if (order === 1) {
      verdict = 'counter'
      label = L('⚡ KARŞI ATEŞ! Düşman nişancıları susturuldu', '⚡ COUNTER-FIRE! Enemy marksmen silenced')
      fireMult = 1.62
      wallTakenMult = 0.64
    } else if (order === 5) {
      verdict = 'counter'
      label = L('⚡ SİPER DÜZENİ! Yaylım ateşi kırıldı', '⚡ BRACED! Volley fire absorbed')
      fireMult = 1.18
      wallTakenMult = 0.54
    } else if (order === 0 || order === 3) {
      verdict = 'blunder'
      label = L('⚠ YANLIŞ SAVUNMA! Uzaktaki nişancılar hattımızı dövdü', '⚠ WRONG ORDER! Ranged enemy punished close defense')
      fireMult = 0.7
      wallTakenMult = 1.44
      oilMult = 0.42
    }
  } else if (intentId === 2) {
    // Koçbaşı & Sur Kırma
    if (order === 2) {
      verdict = 'counter'
      label = L('⚡ SURLAR SAĞLAM! Koçbaşı darbesi kırıldı', '⚡ WALLS REINFORCED! Battering ram blow absorbed')
      fireMult = 1.32
      wallTakenMult = 0.5
      repairMult = 1.45
    } else if (order === 3) {
      verdict = 'counter'
      label = L('⚡ HURÛÇ! Lağımcı ve koçbaşı ekibi dağıtıldı', '⚡ SORTIE! Sappers & ram crew routed')
      fireMult = 1.54
      wallTakenMult = 0.64
    } else if (order === 5) {
      verdict = 'neutral'
      label = L('🛡 KULELER TAHKİM EDİLDİ! Hasar azaltıldı', '🛡 TOWERS BRACED! Wall damage reduced')
      fireMult = 1.15
      wallTakenMult = 0.62
    } else if (order === 0) {
      verdict = 'blunder'
      label = L('⚠ GEDİK AÇILDI! Koçbaşı çatısı yağı savuşturdu', '⚠ BREACHED! The ram canopy deflected the oil')
      fireMult = 0.78
      wallTakenMult = 1.48
      oilMult = 0.65
    }
  }

  // Castle Owner personal defense presence bonus: +22% defense firepower & -18% wall damage!
  if (ownerPresent) {
    fireMult *= 1.22
    wallTakenMult *= 0.82
  }

  return { verdict, label, fireMult, wallTakenMult, oilMult, repairMult }
}
