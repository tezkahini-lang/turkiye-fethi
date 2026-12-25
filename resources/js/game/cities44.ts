import { L } from './i18n'

export const metro44=[1,6,7,9,10,16,20,21,25,26,27,31,33,34,35,38,41,42,44,45,46,47,48,52,54,55,59,61,63,65]
export const cities44=[...metro44.filter(id=>id!==34),22].sort((a,b)=>a-b)
export const islands44=new Set([1814783,1815262,1815263,963209])
const specialTr:Record<number,[string,string]>={
6:['Ankara menzil hattı','İç Anadolu ikmal yollarını ve kuşatma depolarını hazırla'],
35:['İzmir liman keşfi','Kıyı bataryalarını keşfet ve liman kuşatmasına mühimmat ayır'],
22:['Edirne tophane ikmali','Trakya menzillerini güvenceye al ve dökümhane erzağını hazırla'],
61:['Trabzon kıyı tahkimatı','Dağ geçitleri için erzak ve sahil kuşatması için kereste ayır'],
16:['Bursa sur keşfi','Geçitleri keşfet ve surlara yaklaşma yollarını hazırla'],
41:['Kocaeli tersane ikmali','Körfezdeki kıyı kalelerine saldırı için mühimmat depola']
}
const specialEn:Record<number,[string,string]>={
6:['Ankara Supply Line','Prepare Central Anatolian logistics routes and siege depots'],
35:['İzmir Harbor Recon','Scout coastal batteries and stockpile munitions for the harbor siege'],
22:['Edirne Foundry Logistics','Secure Thracian staging posts and supply the cannon foundry'],
61:['Trabzon Coastal Works','Stockpile mountain-pass rations and timber for coastal assault'],
16:['Bursa Wall Recon','Scout the mountain passes and prepare approaches to the walls'],
41:['Kocaeli Shipyard Logistics','Store munitions for assaulting the gulf coastal strongholds']
}
export function cityTask44(id:number):[string,string]{
 if(!id)return [L('Çıkarma tekneleri','Landing Craft'),L('Ada ilçelerine geçiş için asker ve malzeme taşıyan tekneler hazırla','Prepare landing vessels to ferry troops and supplies to island districts')]
 const spTr=specialTr[id],spEn=specialEn[id]
 if(spTr&&spEn)return [L(spTr[0],spEn[0]),L(spTr[1],spEn[1])]
 const trTitle=['Sur keşfi','İkmal menzilleri','Kuşatma rampaları','Mühimmat depoları','Geçit nöbeti'][id%5]
 const enTitle=['Wall Recon','Supply Depots','Siege Ramps','Munition Stores','Pass Watch'][id%5]
 return [L(trTitle,enTitle),L('Bu ilin merkez kalesine saldırmadan önce erzak ve kuşatma malzemesi hazırla','Prepare rations and siege materials before assaulting this province’s central fortress')]
}
export function projectCost44(id:number,level:number){
 return id?[28+level*3,18+level*2,32+level*3,24+level*3]:[30,25,45,15]
}
