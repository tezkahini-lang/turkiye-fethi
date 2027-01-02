import { all, district } from './realm20'

// Strict true-seafront coastal districts ONLY (within 0–3 km of the shoreline; inland towns excluded!)
const names: Record<number, string[]> = {
  1: ['Karataş', 'Yumurtalık'],
  7: ['Muratpaşa', 'Konyaaltı', 'Alanya', 'Kemer', 'Kaş', 'Finike', 'Gazipaşa'],
  8: ['Hopa', 'Arhavi', 'Kemalpaşa'],
  9: ['Kuşadası', 'Didim'],
  10: ['Marmara', 'Erdek', 'Bandırma', 'Ayvalık', 'Burhaniye', 'Gömeç'],
  16: ['Gemlik', 'Mudanya'],
  17: ['Çanakkale Merkez', 'Bozcaada', 'Gökçeada', 'Eceabat', 'Gelibolu', 'Lapseki'],
  22: ['Enez'],
  28: ['Giresun Merkez', 'Bulancak', 'Tirebolu', 'Görele', 'Espiye', 'Eynesil', 'Keşap', 'Piraziz'],
  31: ['İskenderun', 'Arsuz', 'Payas', 'Dörtyol', 'Samandağ'],
  33: ['Akdeniz', 'Yenişehir', 'Mezitli', 'Erdemli', 'Silifke', 'Anamur', 'Bozyazı', 'Aydıncık'],
  34: ['Adalar', 'Fatih', 'Beyoğlu', 'Beşiktaş', 'Sarıyer', 'Üsküdar', 'Kadıköy', 'Maltepe', 'Kartal', 'Pendik', 'Tuzla', 'Bakırköy', 'Zeytinburnu', 'Avcılar', 'Beylikdüzü', 'Büyükçekmece', 'Silivri', 'Şile', 'Beykoz'],
  35: ['Konak', 'Karşıyaka', 'Bayraklı', 'Balçova', 'Narlıdere', 'Güzelbahçe', 'Çeşme', 'Foça', 'Urla', 'Aliağa', 'Dikili'],
  37: ['İnebolu', 'Cide', 'Abana', 'Bozkurt', 'Çatalzeytin', 'Doğanyurt'],
  41: ['İzmit', 'Gölcük', 'Karamürsel', 'Körfez', 'Darıca', 'Derince', 'Başiskele', 'Dilovası'],
  48: ['Bodrum', 'Marmaris', 'Datça', 'Fethiye'],
  52: ['Altınordu', 'Ünye', 'Fatsa', 'Perşembe', 'Gülyalı'],
  53: ['Rize Merkez', 'Ardeşen', 'Pazar', 'Çayeli', 'Fındıklı', 'Derepazarı', 'İyidere'],
  54: ['Karasu', 'Kocaali'],
  55: ['İlkadım', 'Atakum', 'Canik', 'Tekkeköy', '19 Mayıs', 'Yakakent'],
  57: ['Sinop Merkez', 'Gerze', 'Ayancık', 'Türkeli'],
  59: ['Süleymanpaşa', 'Şarköy', 'Marmaraereğlisi'],
  61: ['Ortahisar', 'Akçaabat', 'Arsin', 'Yomra', 'Araklı', 'Sürmene', 'Of', 'Vakfıkebir', 'Beşikdüzü', 'Çarşıbaşı'],
  67: ['Zonguldak Merkez', 'Ereğli', 'Kozlu', 'Kilimli', 'Alaplı'],
  74: ['Amasra', 'Kurucaşile'],
  77: ['Yalova Merkez', 'Çınarcık', 'Armutlu', 'Altınova', 'Çiftlikköy'],
  81: ['Akçakoca'],
}

export const PORT_PROVINCES = new Set(Object.keys(names).map(Number))
// Coastal provinces outside İstanbul (26 total) required at Harbor Lv. 3 for the İstanbul naval stage
export const NON_IST_PORT_PROVINCES = [...PORT_PROVINCES].filter((id) => id !== 34)
export const REQUIRED_IST_PORTS = NON_IST_PORT_PROVINCES.length
export const HALIC_OVERLAND_SHIPS = 41
// Starting provinces containing island districts that require Harbor Lv. 1 at Keep Lv. 0 to prevent softlock!
export const ISLAND_LOCKED_START_PROVINCES = new Set([10, 17])
export const isPortProvince = (provinceId: number) => PORT_PROVINCES.has(provinceId)
export const coast46 = new Set(all.filter((d) => names[d.province_id]?.includes(d.name)).map((d) => d.id))

// Strictly 1 Port per Coastal Province: returns the districtId in `provinceId` that already has a built/building port (or 0)
export function provincePortDistrict(
  ports46: Record<number, { level: number; end: number }> | undefined,
  provinceId: number
): number {
  if (!ports46) return 0
  for (const [k, v] of Object.entries(ports46)) {
    const id = Number(k)
    if (!id || (!v?.level && !v?.end)) continue
    if (district(id)?.province_id === provinceId) return id
  }
  return 0
}

export const ships46 = [
  { name: 'Kadırga', role: 'Hızlı kürekli savaş gemisi', note: 'Borda hasarı yüksek · En hızlı kıyı gemisi', hp: 1, speed: 0.72, damage: [1, 1, 1.22], port: 1, cost: [0, 0, 0, 0], seconds: 0 },
  { name: 'Kalyon', role: 'Ağır yelkenli savaş gemisi', note: 'Yüksek dayanım · Güçlü salvo ateşi', hp: 1.35, speed: 0.90, damage: [1.18, 1, 1], port: 2, cost: [160, 100, 220, 100], seconds: 180 },
  { name: 'Bombardıman gemisi', role: 'Kıyı kuşatması için ağır havan', note: 'Sur yıkan dev salvo · Kale desteği güçlü', hp: 0.88, speed: 0.98, damage: [1.35, 0.9, 0.82], port: 3, cost: [220, 150, 260, 160], seconds: 360 },
]
export const portCost46 = (level: number) => [60, 30, 90, 55].map((v) => v * level)
export const portKeep46 = (level: number, allowStarterLevel0 = false) =>
  level === 1 && allowStarterLevel0 ? 0 : ([0, 1, 10, 25][level] || 25)
export const portTime46 = (level: number) => 120000 * level * level
// Ships bound to each coastal harbor based on its level (at least 2 at Lv.1!).
export const harborShipsForLevel = (level: number): number => {
  const lv = Math.max(0, Math.min(3, Math.floor(Number(level) || 0)))
  return lv <= 0 ? 0 : lv === 1 ? 2 : lv === 2 ? 3 : 4
}
