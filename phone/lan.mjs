import {spawn} from 'node:child_process'
import {readFileSync} from 'node:fs'
import https from 'node:https'
import http from 'node:http'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const host='192.168.1.103', port=8443, origin='https://'+host+':'+port
const server=https.createServer({
 key:readFileSync('.local/lan/key.pem'),cert:readFileSync('.local/lan/res/raw/akinlan.pem')
},(req,res)=>{
 const addr=req.socket.remoteAddress
 if(!addr.startsWith('192.168.1.')||req.headers.host!==host+':'+port||
   !['GET','POST','HEAD'].includes(req.method)||!/^\/(?:$|api\/|atlas\/|build\/|[\w.-]+(?:\?|$))/.test(req.url)||
   (req.method==='POST'&&req.headers.origin!==origin)){
   res.writeHead(403);res.end();return
 }
 const headers={'x-akin-addr':addr,host:host+':'+port,connection:'close'}
 for(const key of ['cookie','user-agent','accept','content-type','content-length','x-csrf-token','x-requested-with','origin','referer','if-none-match'])
   if(req.headers[key])headers[key]=req.headers[key]
 const call=http.request({host:'127.0.0.1',port:8021,path:req.url,method:req.method,headers},r=>{
   res.writeHead(r.statusCode,r.headers);r.pipe(res)
 })
 call.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end()})
 req.pipe(call)
})
const php=spawn('php',['-S','127.0.0.1:8021','../phone/lan-router.php'],{
 cwd:'public',env:{...process.env,APP_URL:origin,APP_DEBUG:'false',SESSION_SECURE_COOKIE:'true'},stdio:['ignore','ignore','inherit']
})
php.on('exit',()=>server.close())
process.on('exit',()=>php.kill())
process.on('SIGINT',()=>process.exit())
server.listen(port,host,()=>console.log('Akın · '+origin+' · Durdurmak için Ctrl+C'))

