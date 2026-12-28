const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('node:assert/strict')
function load(name,env){
 const src=fs.readFileSync('resources/js/game/'+name+'.ts','utf8'),exports={}
 const code=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
 vm.runInNewContext(code,{exports,require:()=>({reactive:x=>x,L:x=>x}),URLSearchParams,console,setTimeout,clearTimeout,...env})
 return exports
}
function storage(){
 const m=new Map()
 return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}
}
const remote={uid:'abc',name:'Test',version:5,state:{keep:3,chests:80},updated:1000}
function setup(auth=true){
 const localStorage=storage(),calls=[],timers=new Map()
 let i=0
 if(auth){
  localStorage.setItem('tf22-key','a'.repeat(48))
  localStorage.setItem('tf22-me',JSON.stringify(remote))
  localStorage.setItem('tf22-abc',JSON.stringify(remote.state))
  localStorage.setItem('tf22-abc-version',5)
 }
 const env={localStorage,sessionStorage:storage(),location:{search:'',reload(){}},navigator:{onLine:true},document:{addEventListener(){}},window:{addEventListener(){},setTimeout(fn,ms){timers.set(++i,{fn,ms});return i}},reply:()=>remote}
 env.window.Akin={gameRequest(id,b){calls.push(JSON.parse(b));env.window.akinAnswer(id,JSON.stringify(env.reply()))}}
 return {env,localStorage,calls,timers,c:load('cloud22',env)}
}
async function main(){
 let x=setup()
 x.env.reply=()=>({_status:401,code:'COMMANDER_MISSING',error:'missing'})
 await x.c.initCloud()
 assert(x.c.cloud.missing)
 x.env.reply=()=>({...remote,uid:'new',version:1,state:{keep:3,chests:80}})
 await x.c.enter('Test','',remote.state,true)
 assert.equal(x.calls[1].op,'register')
 assert.equal(x.calls[1].key,'a'.repeat(48))
 assert.equal(x.calls[1].state.chests,80)
 assert.equal(x.localStorage.getItem('tf22-abc-before-recovery'),JSON.stringify(remote.state))
 x=setup()
 x.env.reply=()=>({_status:401,error:'Bu anahtara ait bir komutan bulunamadı.'})
 await x.c.initCloud()
 assert(x.c.cloud.invalid)
 await assert.rejects(x.c.action('view'))
 x.c.remember('{"keep":4}')
 assert.equal(x.calls.length,1)
 assert.equal(x.localStorage.getItem('tf22-abc'),'{"keep":4}')
 assert(x.localStorage.getItem('tf22-key'))
 x.env.reply=()=>remote
 await x.c.enter('','b'.repeat(48),{})
 assert.equal(x.localStorage.getItem('tf22-abc-before-recovery'),'{"keep":4}')
 assert.equal(x.localStorage.getItem('tf22-abc'),'{"keep":4}')
 x=setup();await x.c.initCloud();await x.c.sync();assert.equal(x.calls.length,1)
 for(let i=0;i<30;i++)x.c.remember(JSON.stringify({i}))
 assert.equal(x.timers.size,1);assert.equal(x.timers.get(1).ms,30000)
 x.env.reply=()=>({version:6,updated:5000})
 await Promise.all([x.c.sync(),x.c.sync()])
 assert.equal(x.calls.length,2);assert.equal(x.calls[1].state.i,29)
 assert.equal(x.c.cloud.pending,false)
 x.c.remember('{"keep":5}');x.env.reply=()=>({_status:409,error:'Conflict'})
 await assert.rejects(x.c.sync());assert(x.c.cloud.conflict&&x.c.cloud.pending)
 x=setup();await x.c.initCloud();x.env.reply=()=>({_status:503,error:'offline'})
 assert.equal((await x.c.deleteCloudAccount('b'.repeat(48))).ok,false);assert.equal(x.calls.length,1)
 assert.equal((await x.c.deleteCloudAccount()).ok,false);assert(x.localStorage.getItem('tf22-key'))
 x.env.reply=()=>({ok:true,deleted:true});assert((await x.c.deleteCloudAccount()).ok)
 assert.equal(x.localStorage.getItem('akin19'),JSON.stringify(remote.state))
 x=setup(false);x.localStorage.setItem('akin19','{"keep":1}')
 assert((await x.c.linkAppleCloudAccount('Test','b'.repeat(48),{owned:[1]})).ok)
 x.c.remember('{"keep":1}')
 assert.equal(x.calls.length,1);assert.equal(x.localStorage.getItem('tf22-abc'),JSON.stringify(remote.state))
 const r=load('rewards91',{localStorage:storage()}),at=Date.parse('2026-12-26T20:59:59Z'),state={}
 for(let i=0;i<10;i++)assert(r.consumeReward91(state,['gold','food','wood','stone'][i%4],false,at))
 for(const kind of ['gold','food','wood','stone'])assert(!r.consumeReward91({},kind,true,at))
 for(let i=0;i<3;i++)assert(r.consumeReward91(state,'chest',i%2===0,at))
 assert(!r.consumeReward91(state,'chest',false,at))
 r.scopeRewards93('other')
 assert(r.consumeReward91({},'gold',false,at))
 assert(r.consumeReward91(state,'gold',false,at+1000))
 assert.equal(r.RESOURCE_REWARD91,500)
 console.log('PASS recovery, backup scheduling, duplicate sync, conflict, deletion, Apple restore, resource limits and TR midnight')
}
main().catch(e=>{console.error(e);process.exitCode=1})
