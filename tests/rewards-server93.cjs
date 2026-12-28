const {DatabaseSync}=require('node:sqlite'),fs=require('fs'),ts=require('typescript'),assert=require('node:assert/strict')
const sql=new DatabaseSync(':memory:')
sql.exec(fs.readFileSync('cloud-worker/schema.sql','utf8'))
sql.exec(fs.readFileSync('cloud-worker/reward-ledger.sql','utf8'))
const DB={prepare(q){return {bind(...args){const stmt=sql.prepare(q);return {first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)}),all:()=>({results:stmt.all(...args)})}}}},batch:async ops=>ops.map(o=>o.run())}
const js=ts.transpileModule(fs.readFileSync('cloud-worker/src/index.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText
const stores={};new Function('exports',ts.transpileModule(fs.readFileSync('cloud-worker/src/stores93.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText)(stores)
const worker={};new Function('exports','require',js)(worker,()=>stores)
async function api(op,data={}){
 const req=new Request('https://local.invalid/api/akin',{method:'POST',headers:{'Content-Type':'application/json','X-Akin':'22'},body:JSON.stringify({key:'a'.repeat(48),op,...data})})
 const r=await worker.default.fetch(req,{DB});return {...await r.json(),status:r.status}
}
async function test(){
 const state={world:{},owned:[1],levels:{keep:2},bag:[0,2,3,4],troops:Array(10).fill(1),chests:80}
 assert.equal((await api('load')).code,'COMMANDER_MISSING')
 assert.equal((await api('register',{name:'Test',state:{...state,levels:{keep:-1}}})).status,422)
 state.levels.keep=0
 const reg=await api('register',{name:'Test',state})
 assert.equal(reg.version,1,JSON.stringify(reg))
 assert.equal((await api('store93',{platform:'android',items:[]})).available,false)
 state.chests++
 assert.equal((await api('save',{state,version:1})).version,2)
 assert.equal((await api('save',{state,version:1})).version,2)
 assert.equal((await api('save',{state:{...state,chests:0},version:1})).status,409)
 state.levels.keep=2
 assert.equal((await api('save',{state,version:2})).version,3)
 const claim=(i,mode='hold',kind='gold',day)=>api('reward93',{mode,kind,used:Math.max(0,Math.min(i-1,kind==='chest'?3:9)),ticket:String(i).padStart(32,'0'),day})
 const {day}=await claim(0)
 assert((await claim(0,'cancel','gold',day)).ok)
 for(let i=1;i<=9;i++){
  assert((await claim(i)).ok)
  if(i===1)sql.exec('UPDATE reward93 SET expires=0')
  assert.equal((await claim(i,'finish','gold',day)).used,i)
  assert.equal((await claim(i,'finish','gold',day)).used,i)
 }
 const pair=await Promise.all([claim(10,'hold','stone'),claim(11,'hold','wood')])
 assert.equal(pair.filter(r=>r.ok).length,1)
 for(let i=1;i<=3;i++){assert((await claim(i,'hold','chest')).ok);assert((await claim(i,'finish','chest',day)).ok)}
 assert.equal((await claim(4,'hold','chest')).ok,false)
 assert.deepEqual((await api('load')).state,state)
 assert((await api('deleteAccount')).ok)
 assert.equal(sql.prepare('SELECT count(*) n FROM reward93').get().n,0)
 console.log('PASS SQLite / old saves, retry, conflict, parallel resource claims, chest cap, deletion')
}
test().catch(e=>{console.error(e);process.exitCode=1})
