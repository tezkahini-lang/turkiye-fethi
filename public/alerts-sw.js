self.addEventListener('push',event=>{
 const m=event.data?.json()||{}
 const labels={defend:'Kalen saldırı altında',realm:'Beylik kuşatması',attack:'Sefer başladı',support:'Takviye yolda',victory:'Zafer',defeat:'Savaş sona erdi',cancelled:'Sefer iptal edildi'}
 const url=m.campaign?'/?sav='+Number(m.campaign)+'&ilce='+Number(m.district)+'#sefer':'/?nobet=1#kale'
 event.waitUntil(self.registration.showNotification(labels[m.kind]||'Türkiye Fethi',{
  body:m.body,icon:'/sancak-192.png',tag:'fetih-'+(m.campaign||'realm'),data:{url},lang:'tr'
 }))
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 const target=new URL(event.notification.data?.url||'/',self.location.origin)
 if(target.origin!==self.location.origin)return
 event.waitUntil((async()=>{
  const windows=await clients.matchAll({type:'window',includeUncontrolled:true})
  const tab=windows.find(w=>new URL(w.url).origin===target.origin && new URL(w.url).pathname==='/')
  if(tab){await tab.focus();tab.postMessage({kind:'battle-open',url:target.href});return}
  await clients.openWindow(target.href)
 })())
})
