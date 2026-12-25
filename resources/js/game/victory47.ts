import { L } from './i18n'

export function victoryGoals47(s:any){
 const c=s.victory47||{series:0,weekly:0,mission:0}
 const weekly=[5,10,15,25,40,60,80,100],step=c.weekly||0
 const cycle=Math.floor((c.mission||0)/6),kind=(c.mission||0)%6
 const side=[
  {name:L('Serhat seferi','Frontier Campaign'),score:Math.max(0,s.owned.length-1),max:Math.min(972,3+15*cycle),amount:1,hint:L('Fethedilmiş ilçelerini artır.','Expand your conquered districts.')},
  {name:L('Sancak sahibi','Banner Lord'),score:s.crowned.length,max:Math.min(81,1+3*cycle),amount:2,hint:L('Bir ilin bütün ilçelerini tamamla.','Conquer every district in a province.')},
  {name:L('Kale nöbeti','Castle Watch'),score:s.record44.defended,max:2+3*cycle,amount:2,hint:L('Kalene yönelen saldırıları kazan.','Repel raids targeting your castle.')},
  {name:L('İzci ağı','Scout Network'),score:s.scoutedIds.length,max:Math.min(972,5+5*cycle),amount:1,hint:L('Yeni ilçeleri izcilerle keşfet.','Scout new neighboring districts.')},
  {name:L('Menzil ustası','Campaign Master'),score:Math.max(0,s.owned.length-1),max:Math.min(972,15+15*cycle),amount:3,hint:L('Topraklarını genişlet.','Expand your realm.')},
  {name:L('İmparatorluk yolu','Imperial Road'),score:s.crowned.length,max:Math.min(81,3+3*cycle),amount:3,hint:L('İl fetihlerini tamamla.','Complete full province conquests.')}
 ][kind]
 return [
  {name:c.bank>0?L('Serhat serisi · '+c.bank+' ödül','Win Streak · '+c.bank+' reward(s)'):L('Serhat serisi','Win Streak'),score:c.bank>0?Math.max(s.wins,(c.series+1)*3):s.wins,max:(c.series+1)*3,amount:2,hint:c.bank>0?L('Hak edilmiş '+c.bank+' seri ödülü bekliyor.',c.bank+' earned streak reward(s) waiting.'):L('Art arda üç yeni zafer kazan. Yenilgi sayacı sıfırlar, kazanılmış ödül korunur.','Win three sieges in a row. Defeat resets the streak, while earned rewards are kept.')},
  {name:L('Haftalık fetih','Weekly Conquest'),score:s.weekly,max:weekly[step]||100+(step-7)*25,amount:step===0?5:Math.min(8,3+Math.floor(step/2)),hint:L('Pazartesi yenilenir. Her ödülden sonra yeni hedef açılır.','Resets every Monday. A new target unlocks after each reward.')},
  side
 ]
}
