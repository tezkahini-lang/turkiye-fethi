// Plate order. These names are in-game heraldry.
const titles=[
 'Çukurova Güneşi','Nemrut Şafağı','Karahisar Kayası','Zirve Kartalı','Yeşilırmak Feneri','Bozkır Hisarı','Akdeniz Yelkeni','Çoruh Şahini','Menderes Zeytini',
 'Kazdağı Rüzgârı','Söğüt Tuğu','Yedi Göl','Ahlat Taşı','Yedigöller Çamı','Salda Beyazı','İpek Sancağı','Boğaz Nöbeti','Tuz Mağarası',
 'Alaca Geyiği','Pamukkale Mermeri','Kara Surlar','Selimiye Hilali','Harput Kulesi','Bakır Kalkan','Çifte Minare','Porsuk Yıldızı','Antep Zırhı',
 'Ada Feneri','Gümüş Madeni','Cilo Zirvesi','Asi Vadisi','Gül Bahçesi','Toros Limanı','Haliç Hükümdarı','Ege İmbatı','Ani Kapısı',
 'Ilgaz Kurdu','Erciyes Miğferi','Istranca Ormanı','Ahi Mührü','Körfez Tersanesi','Selçuklu Kartalı','Çini Kubbe','Fırat Bahçesi','Spil Lalesi',
 'Ahır Dağı','Mezopotamya Güneşi','Karya Koyu','Lale Ovası','Peri Bacaları','Aladağ Pençesi','Boztepe Kanadı','Kaçkar Bulutu','Sakarya Köprüsü',
 'Sahil Muhafızı','Botan Geçidi','Kuzey Limanı','Demir Sancak','Marmara Yeli','Ballıca Kemeri','Karadeniz Kalyonu','Munzur Suyu','Harran Ayı',
 'Dokuma Ustası','Van Gölü','Çamlık Gözcüsü','Kara Elmas','Ihlara Geçidi','Çoruh Kalesi','Dil Mührü','Çelik Ocak','Hasankeyf Köprüsü',
 'Cudi Nöbeti','Amasra Kadırgası','Çıldır Buzu','Aras Ovası','Termal Pınar','Safran Çiçeği','Zeytin Dalı','Amanos Kapısı','Şelale Yayı'
]
export const emblems=['Ordu gücü','İç kale canı','Hızlı eğitim','Sur hasarı','Savunma ateşi','Hızlı yürüyüş','Hızlı inşaat','Üretim','Sefer zırhı']
export const traits=['altın','erzak','odun','taş','Piyade','Süvari','Tüfekçi','Topçu','Lağımcı']
export const classes=['infantry','cavalry','musket','cannon','sapper']
export const colors=['#af3049','#167468','#63509d','#b34f25','#255c9a','#426d36','#943862','#286779','#633d35']
// Conquered province immediately earns 1 filled Conquest Star; 3 & 6 mastery wins fill stars 2 and 3!
export const star=(wins=0,owned=false)=>owned?Math.min(3,1+Math.floor(wins/3)):Math.min(3,Math.floor(wins/3))
export function banner(id:number,wins=0,owned=false){
 const n=(id-1)*37%81
 const art=n%9,side=Math.floor(n/9)
 const strength=10+star(wins,owned)*2
 return {id,title:titles[id-1],art,side,color:colors[side],strength,
  gold:40+((id*41)%83),chests:id===34?8:2+(n%3),
  effect:[`Ordu gücü +${strength} puan`,`İç kale canı +%${strength}`,`Eğitim süresi −%${strength}`,`Çit ve kule hasarı +%${strength}`,`Savunma ateşi +%${strength}`,`Yürüyüş süresi −%${strength}`,`İnşaat süresi −%${strength}`,`Üretim +%${strength}`,`Seferde alınan hasar −%${strength}`][art],
  extra:side<4?'Fetih başına +8 '+traits[side]:traits[side]+' hasarı +%12'}
}
export const list43=titles.map((_,i)=>banner(i+1))
export function grant43(s:{crowned:number[],awarded43:number[],flag43:number,bag:number[],chests:number,chestsEarned:number},id:number,cap:number){
 if(!Number.isInteger(id)||id<1||id>81||!s.crowned.includes(id)||s.awarded43.includes(id))return false
 const b=banner(id)
 s.awarded43.push(id)
 if(!s.flag43)s.flag43=id
 s.bag[0]+=Math.min(b.gold,Math.max(0,cap-s.bag[0]))
 // Exact -20% chest drop reduction across gameplay events
 let drop=0
 for(let i=0;i<b.chests;i++)if(Math.random()<0.80)drop++
 s.chests+=drop
 s.chestsEarned+=drop
 return true
}
