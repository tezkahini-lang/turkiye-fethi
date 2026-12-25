import { completedRegions, computeRegionProgress } from './regions7'
import { headcountOf } from './armyScale70'

export interface MedalDef {
  id: number
  name: string
  desc: string
  icon: 'castle' | 'medal' | 'shield' | 'swords' | 'flame' | 'crown' | 'book' | 'ship' | 'trophy' | 'hammer'
  need: number
  chests: number
  gold: number
  progress: (s: any, fatihDone: number) => number
}

const regionDone = (s: any, rid: string) =>
  computeRegionProgress(s.crowned || []).find((x) => x.region.id === rid)?.crowned || 0
const regionNeed = (rid: string) =>
  computeRegionProgress([]).find((x) => x.region.id === rid)?.total || 10

export const MEDALS_44: MedalDef[] = [
  { id: 0, name: 'İlk Gedik', desc: 'İlk düşman kaleni fethet', icon: 'castle', need: 1, chests: 1, gold: 40, progress: (s) => Math.max(0, (s.owned?.length || 1) - 1) },
  { id: 1, name: 'İl Hâkimi', desc: 'Bir ilin tüm ilçelerini fethedip ili tamamla', icon: 'medal', need: 1, chests: 1, gold: 60, progress: (s) => s.crowned?.length || 0 },
  { id: 2, name: 'Sur Muhafızı', desc: 'Kaleni baskınlara karşı 3 kez koru', icon: 'shield', need: 3, chests: 1, gold: 80, progress: (s) => s.record44?.defended || 0 },
  { id: 3, name: 'Meydan Ustası', desc: 'En az 3 farklı taktik emirle 5 zafer kazan', icon: 'swords', need: 5, chests: 1, gold: 90, progress: (s) => s.record44?.tactics || 0 },
  { id: 4, name: 'Sefer Divanı', desc: '10 ili eksiksiz tamamla', icon: 'castle', need: 10, chests: 2, gold: 150, progress: (s) => s.crowned?.length || 0 },
  { id: 5, name: 'Nöbet Serisi', desc: '7 günlük kesintisiz giriş serisi yap', icon: 'flame', need: 7, chests: 2, gold: 100, progress: (s) => s.chain || 0 },
  { id: 6, name: 'Anadolu Akıncısı', desc: '25 düşman ilçesini topraklarına kat', icon: 'swords', need: 25, chests: 2, gold: 160, progress: (s) => Math.max(0, (s.owned?.length || 1) - 1) },
  { id: 7, name: 'Rumeli Serdarı', desc: '50 düşman ilçesini fethet', icon: 'trophy', need: 50, chests: 2, gold: 220, progress: (s) => Math.max(0, (s.owned?.length || 1) - 1) },
  { id: 8, name: 'Beylerbeyi', desc: '25 ili hanedanına bağla', icon: 'crown', need: 25, chests: 3, gold: 300, progress: (s) => s.crowned?.length || 0 },
  { id: 9, name: 'İç Kale Mimarı', desc: 'Ana kaleni İç Kale Sv. 10 seviyesine yükselt', icon: 'hammer', need: 10, chests: 1, gold: 120, progress: (s) => s.levels?.keep || 1 },
  { id: 10, name: 'Tarih Âlimi', desc: 'Tarih Meydanı’nda 15 soruyu doğru bil', icon: 'book', need: 15, chests: 2, gold: 140, progress: (s) => s.record44?.quizRight || 0 },
  { id: 11, name: 'Kaptan-ı Derya', desc: '3 deniz muharebesi veya kıyı kuşatması kazan', icon: 'ship', need: 3, chests: 2, gold: 160, progress: (s) => s.record44?.navalWins || 0 },
  { id: 12, name: 'Yenilmez Ordu', desc: 'Üst üste 5 kuşatma zaferi serisi yakala', icon: 'flame', need: 5, chests: 1, gold: 120, progress: (s) => Math.max(s.wins || 0, s.record44?.bestStreak || 0) },
  { id: 13, name: 'İstanbul Yolcusu', desc: 'İstanbul’un 7 fetih görevinden 4’ünü tamamla', icon: 'crown', need: 4, chests: 3, gold: 350, progress: (_s, fatihDone) => fatihDone },

  // NEW 14 MEDALS (14..27) — 7 Regions, Istanbul 7-Stage, Fleet, Islands, Ambush, Massive Army!
  { id: 14, name: 'Karadeniz Fatihi', desc: 'Karadeniz Bölgesi’ndeki tüm 18 ili fethet (+%8 Savunma)', icon: 'crown', need: regionNeed('karadeniz'), chests: 4, gold: 420, progress: (s) => regionDone(s, 'karadeniz') },
  { id: 15, name: 'İç Anadolu Fatihi', desc: 'İç Anadolu Bölgesi’ndeki tüm 13 ili fethet (+%8 Savunma)', icon: 'crown', need: regionNeed('ic_anadolu'), chests: 3, gold: 380, progress: (s) => regionDone(s, 'ic_anadolu') },
  { id: 16, name: 'Ege Fatihi', desc: 'Ege Bölgesi’ndeki tüm 8 ili fethet (+%8 Savunma)', icon: 'crown', need: regionNeed('ege'), chests: 3, gold: 320, progress: (s) => regionDone(s, 'ege') },
  { id: 17, name: 'Akdeniz Fatihi', desc: 'Akdeniz Bölgesi’ndeki tüm 8 ili fethet (+%8 Savunma)', icon: 'crown', need: regionNeed('akdeniz'), chests: 3, gold: 320, progress: (s) => regionDone(s, 'akdeniz') },
  { id: 18, name: 'Doğu Anadolu Fatihi', desc: 'Doğu Anadolu Bölgesi’ndeki tüm 14 ili fethet (+%8 Savunma)', icon: 'crown', need: regionNeed('dogu_anadolu'), chests: 4, gold: 400, progress: (s) => regionDone(s, 'dogu_anadolu') },
  { id: 19, name: 'Güneydoğu Fatihi', desc: 'Güneydoğu Anadolu’daki tüm 9 ili fethet (+%8 Savunma)', icon: 'crown', need: regionNeed('guneydogu'), chests: 3, gold: 340, progress: (s) => regionDone(s, 'guneydogu') },
  { id: 20, name: 'Marmara Fatihi', desc: 'Marmara Bölgesi’ndeki tüm 11 ili fethet (+%8 Savunma)', icon: 'crown', need: regionNeed('marmara'), chests: 4, gold: 450, progress: (s) => regionDone(s, 'marmara') },
  { id: 21, name: 'Yedi İklim Hükümdarı', desc: 'Türkiye’nin 7 coğrafi bölgesinin tamamını fethet', icon: 'trophy', need: 7, chests: 6, gold: 800, progress: (s) => completedRegions(s.crowned || []).length },
  { id: 22, name: 'Ada Fatihi', desc: 'Denizden 2 ada ilçesi fethet (Adalar, Bozcaada, Gökçeada, Marmara)', icon: 'ship', need: 2, chests: 2, gold: 200, progress: (s) => s.record44?.islandsWon || 0 },
  { id: 23, name: 'Tersane Ustası', desc: 'Bir kıyı limanını Sv. 3’e çıkar ve Bombardıman Gemisi aç', icon: 'hammer', need: 1, chests: 2, gold: 240, progress: (s) => ((s.designs46 || []).includes(2) ? 1 : 0) },
  { id: 24, name: 'Sınır Bekçisi', desc: 'Sınır baskınlarında 10 kez düşmanı püskürt', icon: 'shield', need: 10, chests: 2, gold: 220, progress: (s) => s.record44?.defended || 0 },
  { id: 25, name: 'Pusu Atlatan', desc: 'Düşman pususuna rağmen seferi zaferle tamamla', icon: 'swords', need: 1, chests: 2, gold: 150, progress: (s) => s.record44?.ambushSurvived || 0 },
  { id: 26, name: 'Büyük Ordu Serdarı', desc: 'Aynı anda 100.000+ nefer gücünde ordu kur', icon: 'swords', need: 100000, chests: 3, gold: 400, progress: (s) => Math.max(s.record44?.maxMen || 0, headcountOf((s.troops || []).reduce((a: number, b: number) => a + b, 0), s.levels?.keep || 1)) },
  { id: 27, name: 'Kostantiniyye Fatihi', desc: 'İstanbul’un 7 aşamalı büyük fethini tamamla (300.000+ Ordu)', icon: 'crown', need: 7, chests: 8, gold: 1000, progress: (_s, fatihDone) => fatihDone },
]
