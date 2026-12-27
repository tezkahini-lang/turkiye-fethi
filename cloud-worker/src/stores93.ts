type Stores93 = { PLAY_SERVICE_ACCOUNT?:string, APPLE_STORE_CREDENTIALS?:string }
const app93='tr.fetih.akin'
const products93=['tf_no_ads','tf_instant_train','tf_instant_attack','tf_second_army']
const encode93=(s:string)=>btoa(s).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_')
async function signed93(apple:boolean,c:any){
 const now=Math.floor(Date.now()/1000)
 const header=apple?{alg:'ES256',kid:c.keyId,typ:'JWT'}:{alg:'RS256',typ:'JWT'}
 const payload=apple?{iss:c.issuerId,bid:app93,aud:'appstoreconnect-v1',iat:now,exp:now+300}:
 {iss:c.client_email,aud:'https://oauth2.googleapis.com/token',scope:'https://www.googleapis.com/auth/androidpublisher',iat:now,exp:now+300}
 const data=encode93(JSON.stringify(header))+'.'+encode93(JSON.stringify(payload))
 const pem=String(c.private_key).replace(/-----[^-]+-----|\s/g,'')
 const raw=Uint8Array.from(atob(pem),x=>x.charCodeAt(0))
 const key=await crypto.subtle.importKey('pkcs8',raw,apple?{name:'ECDSA',namedCurve:'P-256'}:{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign'])
 const sig=await crypto.subtle.sign(apple?{name:'ECDSA',hash:'SHA-256'}:'RSASSA-PKCS1-v1_5',key,new TextEncoder().encode(data))
 return data+'.'+encode93(String.fromCharCode(...new Uint8Array(sig)))
}
export async function verify93(env:Stores93,platform:string,items:any[]){
 const apple=platform==='ios'
 const secret=apple?env.APPLE_STORE_CREDENTIALS:env.PLAY_SERVICE_ACCOUNT
 if(!secret||!['ios','android'].includes(platform)||!Array.isArray(items)||!items.length||items.length>4)return {available:false}
 try{
  let token=await signed93(apple,JSON.parse(secret))
  if(!apple){
   const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:token})})
   if(!r.ok)return {available:false}
   token=(await r.json<any>()).access_token
   if(!token)return {available:false}
  }
  const verified:string[]=[],revoked:string[]=[]
  for(const {sku,proof} of items){
   if(!products93.includes(sku)||typeof proof!=='string'||!proof||proof.length>4096)continue
   if(apple&&!/^\d{1,32}$/.test(proof))continue
   const endpoint=apple?'https://api.storekit.apple.com/inApps/v1/transactions/'+proof:
    'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/'+app93+'/purchases/products/'+sku+'/tokens/'+encodeURIComponent(proof)
   const r=await fetch(endpoint,{headers:{Authorization:'Bearer '+token},redirect:'error'})
   if(!r.ok)continue // A missing or sandbox transaction must not remove an existing entitlement.
   const info=await r.json<any>()
   if(apple){
    // Only decode the response received directly from the authenticated Apple API.
    const base64=info.signedTransactionInfo.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')
    const t=JSON.parse(atob(base64))
    if(t.bundleId!==app93||t.productId!==sku||t.transactionId!==proof||t.environment!=='Production')continue
    if(t.revocationDate)revoked.push(sku);else verified.push(sku)
   }else if(info.purchaseState===0)verified.push(sku)
   else if(info.purchaseState===1)revoked.push(sku)
  }
  return {available:true,verified,revoked}
 }catch{return {available:false}}
}
