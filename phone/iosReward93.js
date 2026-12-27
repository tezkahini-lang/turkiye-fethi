// Optional iOS bridge, included only when both AdMob identifiers are set.
import { AdMob, RewardAdPluginEvents as Events } from '@capacitor-community/admob'
let running=false
const report=detail=>window.dispatchEvent(new CustomEvent('akin-reward',{detail}))
window.iosRewards93={
 privacy:()=>AdMob.showPrivacyOptionsForm().catch(()=>{}),
 async reward(kind){
  if(running)return report('unavailable')
  running=true
  const listeners=[]
  let earned=false,closed=false,finished=false
  const finish=result=>{
   if(finished)return
   finished=true
   clearTimeout(timeout)
   for(const h of listeners)void h.remove()
   running=false
   report(result)
  }
  const timeout=setTimeout(()=>finish('unavailable'),175000)
  try{
   let consent=await AdMob.requestConsentInfo()
   if(consent.status==='REQUIRED'&&consent.isConsentFormAvailable)consent=await AdMob.showConsentForm()
   if(!consent.canRequestAds||finished)return finish('unavailable')
   await AdMob.initialize({requestTrackingAuthorization:false,maxAdContentRating:'G'})
   listeners.push(await AdMob.addListener(Events.Rewarded,item=>{
    if(Number(item.amount)>0){earned=true;if(closed)finish(kind)}
   }))
   listeners.push(await AdMob.addListener(Events.Dismissed,()=>{
    closed=true
    if(earned)finish(kind)
    else setTimeout(()=>finish(earned?kind:'closed'),1200)
   }))
   listeners.push(await AdMob.addListener(Events.Showed,()=>window.dispatchEvent(new Event('akin-video-shown'))))
   listeners.push(await AdMob.addListener(Events.FailedToShow,()=>finish('unavailable')))
   await AdMob.prepareRewardVideoAd({adId:import.meta.env.VITE_IOS_REWARD})
   if(!finished)await AdMob.showRewardVideoAd()
  }catch{finish('unavailable')}
 }
}
