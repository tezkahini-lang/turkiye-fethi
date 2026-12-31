// Periodic 5-Second On-Screen Atmospheric & Tactical Hints — Bilingual TR / EN
// (NO hidden percentages or internal rulebook spoilers!)
import { lang } from './i18n'

export interface TipContext {
  ownedCount: number
  hasBoost: boolean
  keepLevel: number
  hasCoast: boolean
  hasPort: boolean
  completedRegionsCount: number
  hasRaid: boolean
}

const GENERAL_TIPS_TR: string[] = [
  'Uyarı: Sen dursan da rakip beylikler İstanbul için çarpışıyor; müjdeyi tamamlamak için ordunu hazır tut!',
  'İpucu: Haritada içi boş üçgenler elçi bekleyen kaleleri, içi dolu üçgenler kuşatmaya hazır kaleleri gösterir.',
  'İpucu: Bir sınır kalesine yürümeden önce haritadan seçip elçi göndererek durumu yokla.',
  'İpucu: Tarih Meydanı’nda bilgini sınayarak sıradaki seferde orduna güç ve istihbarat kazandır.',
  'İpucu: Kuleler ve dış surlar yıkılmadan iç kale düşmez; kuşatma emirlerini cepheye göre seç.',
  'İpucu: Bir coğrafi bölgedeki tüm illeri sancağın altında toplayarak Bölge Fatihi unvanı kazan.',
  'İpucu: Hanlık rütben yükseldikçe devletin büyür ve yeni inşaat imkanları açılır.',
  'İpucu: Ambar, Darphane ve ocaklarını düzenli yükselterek hazinenin kesintisiz dolmasını sağla.',
  'İpucu: Savaş ve savunma sırasında meydanda bizzat emir vererek orduna üstünlük kazandır.',
  'İpucu: Deniz kıyısındaki illerde liman kurup donanmanı güçlendirerek adalara ve kıyılara çıkarma yap.',
  'İpucu: Hasar alan savaş gemilerini Tersane ekranından tamir ederek donanmanı her an hazır tut.',
  'İpucu: Kostantiniyye fethi için sol üstteki İstanbul hedefinden büyük kuşatma aşamalarını takip et.',
  'İpucu: Sınırındaki rakip devletlerin hareketlerini gözle; kalelerin saldırı altındayken savunmayı ihmal etme.',
  'İpucu: Sağdaki Meydan bölümünden çevrimiçi komutan sıralamalarını ve savaş tarihçeni inceleyebilirsin.',
  'İpucu: Merkez kalene tıklayarak içerideki nüfus, garnizon ve savunma durumunu anında gör.',
  'İpucu: Haritada yakınlaştırarak ilçe kalelerini inceleyebilir, tıklayarak doğrudan sefer başlatabilirsin.',
  'İpucu: Ordu çeşitliliği gücü belirler! 5+ çeşit birlik +%30, 4 çeşit +%20, 3 çeşit +%10 bonus verir; 2 çeşit etkisiz, tek çeşit −%10 zayıflatır.',
  'İpucu: Altın, Buğday, Odun veya Taş’a tıklayıp reklam izleyerek günde 10 kez +500 ek kaynak kazanabilirsin.',
]

const GENERAL_TIPS_EN: string[] = [
  'Alert: Even when you pause, rival beyliks march for İstanbul — keep your army ready to fulfill the prophecy!',
  'Tip: Hollow triangles (△) on the map mark castles awaiting an envoy; filled triangles (▲) are ready to besiege.',
  'Tip: Send an envoy to frontier castles before marching to test their garrison and open diplomatic options.',
  'Tip: Answer a History Arena question to grant your next campaign battle strength and safe scouting.',
  'Tip: Towers and outer walls must fall before the inner keep — choose siege orders to fit the battlefield.',
  'Tip: Unite every province in a geographical region to claim its Regional Conqueror title and lasting defense.',
  'Tip: Advancing your Khanate rank expands your realm and unlocks new workshops and troop orders.',
  'Tip: Upgrade your Granary, Royal Mint, and workshops steadily so your treasury never runs dry.',
  'Tip: Lead your troops personally during sieges and defenses to give your garrison a decisive edge.',
  'Tip: Build harbors in coastal provinces to command galleys and launch naval landings on shores and islands.',
  'Tip: Repair damaged warships at the Shipyard so your fleet is always seaworthy.',
  'Tip: Track the 8-stage Conquest of İstanbul from the golden İstanbul goal in the top-left corner.',
  'Tip: Watch rival beyliks along your borders and answer raid alerts promptly to hold your strongholds.',
  'Tip: Open the Arena on the right to check online commander rankings, rival titles, and your war chronicle.',
  'Tip: Tap your central castle to inspect population, active garrison, and defensive strength.',
  'Tip: Zoom in on the map to inspect individual districts, rivers, and lakes, and launch campaigns directly.',
  'Tip: Combined arms win sieges! 5+ unit types grant +30%, 4 give +20%, 3 give +10%, 2 are neutral, and a single unit type suffers −10% power.',
  'Tip: Tap Gold, Wheat, Timber, or Stone to watch a rewarded ad for +500 extra resources up to 10 times daily.',
]

let cursor = 0

export function pickNextTip(ctx: TipContext): string {
  const en = lang.value === 'en'
  if (ctx.hasRaid) {
    return en
      ? 'Alert: Your frontier castle is under raid! Tap the red alert banner above to take command of the walls.'
      : 'Uyarı: Sınır kalen baskın altında! Üstteki acil uyarıya tıklayıp savunmanın başına geç Hünkârım.'
  }
  if (ctx.ownedCount <= 3 && !ctx.hasBoost) {
    return en
      ? 'Tip: Visit the History Arena on the right and answer correctly to empower your next siege.'
      : 'İpucu: Sağdaki “Tarih” bölümünden soruyu bilerek sıradaki kuşatmada orduna ek güç kazandır.'
  }
  if (ctx.hasCoast && !ctx.hasPort && cursor % 4 === 0) {
    cursor++
    return en
      ? 'Tip: You reached the coast! Open Harbor & Shipyard to build a provincial harbor and launch your fleet.'
      : 'İpucu: Kıyı iline ulaştın! Liman & Tersane bölümünden liman kurup donanmanı kurabilirsin.'
  }
  const pool = en ? GENERAL_TIPS_EN : GENERAL_TIPS_TR
  const msg = pool[cursor % pool.length]
  cursor++
  return msg
}
