export const GOLD_REWARD91=500
export const RESOURCE_REWARD91=500
export const GOLD_DAILY_LIMIT91=10
export const RESOURCE_DAILY_LIMIT91=10
export const FREE_CHEST_DAILY_LIMIT91=3
export function resourceRewardForKeep96(keepLevel:number):number{
 const k=Math.max(0,Math.trunc(Number(keepLevel)||0))
 if(k<=2)return 150
 if(k<=5)return 250
 if(k<=10)return 350
 if(k<=20)return 500
 if(k<=40)return 750
 if(k<=60)return 1000
 return 1500
}
export type ResourceAdKind='gold'|'food'|'wood'|'stone'
export const rewardDay91=(at=Date.now())=>Math.floor((at+3*3600000)/86400000)
export type RewardLimits91={day:number,gold:number,food?:number,wood?:number,stone?:number,freeChest:number}
let key='akin-reward-limits91'
export function scopeRewards93(uid:string){key=uid?'akin-reward-limits93-'+uid:'akin-reward-limits91'}
export const spent93=(v:RewardLimits91)=>v.gold+(v.food||0)+(v.wood||0)+(v.stone||0)
export function normalizeRewards91(raw:any,at=Date.now()):Required<RewardLimits91>{
 const day=rewardDay91(at)
 if(raw?.day!==day)return {day,gold:0,food:0,wood:0,stone:0,freeChest:0}
 const count=(v:any,max:number)=>Math.max(0,Math.min(max,Math.trunc(Number(v)||0)))
 return {
  day,
  gold:count(raw.gold,GOLD_DAILY_LIMIT91),
  food:count(raw.food,RESOURCE_DAILY_LIMIT91),
  wood:count(raw.wood,RESOURCE_DAILY_LIMIT91),
  stone:count(raw.stone,RESOURCE_DAILY_LIMIT91),
  freeChest:count(raw.freeChest,FREE_CHEST_DAILY_LIMIT91),
 }
}
export function rewardLimits91(state:{rewardLimits91?:RewardLimits91},at=Date.now()):Required<RewardLimits91>{
 const saved=normalizeRewards91(state.rewardLimits91,at)
 try{
  const local=normalizeRewards91(JSON.parse(localStorage.getItem(key)||'null'),at)
  // Resource claims share a single daily counter across devices.
  if(spent93(local)>spent93(saved))Object.assign(saved,{gold:local.gold,food:local.food,wood:local.wood,stone:local.stone})
  saved.freeChest=Math.max(saved.freeChest,local.freeChest)
 }catch{}
 return saved
}
export function consumeReward91(state:{rewardLimits91?:RewardLimits91},kind:string,_adFree:boolean,at=Date.now()):boolean{
 const value=rewardLimits91(state,at)
 if(kind==='gold'||kind==='food'||kind==='wood'||kind==='stone'){
  const lim=kind==='gold'?GOLD_DAILY_LIMIT91:RESOURCE_DAILY_LIMIT91
  if(spent93(value)>=lim)return false
  value[kind]++
 }else if(kind==='chest'){
  if(value.freeChest>=FREE_CHEST_DAILY_LIMIT91)return false
  value.freeChest++
 }
 state.rewardLimits91=value
 // Separate guest and commander ledgers survive campaign resets.
 try{localStorage.setItem(key,JSON.stringify(value))}catch{}
 return true
}
