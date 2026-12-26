export const GOLD_REWARD91=500
export const GOLD_DAILY_LIMIT91=10
export const FREE_CHEST_DAILY_LIMIT91=3
export const rewardDay91=(at=Date.now())=>Math.floor((at+3*3600000)/86400000)
export type RewardLimits91={day:number,gold:number,freeChest:number}
const key='akin-reward-limits91'
export function normalizeRewards91(raw:any,at=Date.now()):RewardLimits91{
 const day=rewardDay91(at)
 if(raw?.day!==day)return {day,gold:0,freeChest:0}
 const count=(v:any,max:number)=>Math.max(0,Math.min(max,Math.trunc(Number(v)||0)))
 return {day,gold:count(raw.gold,GOLD_DAILY_LIMIT91),freeChest:count(raw.freeChest,FREE_CHEST_DAILY_LIMIT91)}
}
export function rewardLimits91(state:{rewardLimits91?:RewardLimits91},at=Date.now()):RewardLimits91{
 const saved=normalizeRewards91(state.rewardLimits91,at)
 try{
  const local=normalizeRewards91(JSON.parse(localStorage.getItem(key)||'null'),at)
  saved.gold=Math.max(saved.gold,local.gold);saved.freeChest=Math.max(saved.freeChest,local.freeChest)
 }catch{}
 return saved
}
export function consumeReward91(state:{rewardLimits91?:RewardLimits91},kind:string,adFree:boolean,at=Date.now()):boolean{
 const value=rewardLimits91(state,at)
 if(kind==='gold'){
  if(value.gold>=GOLD_DAILY_LIMIT91)return false
  value.gold++
 }else if(kind==='chest'&&adFree){
  if(value.freeChest>=FREE_CHEST_DAILY_LIMIT91)return false
  value.freeChest++
 }
 state.rewardLimits91=value
 // Device-wide ledger also survives a new campaign or switching commander accounts.
 try{localStorage.setItem(key,JSON.stringify(value))}catch{}
 return true
}
