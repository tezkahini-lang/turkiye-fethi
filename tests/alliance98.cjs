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
 const state={world:{},owned:[1],levels:{keep:2},bag:[500,500,500,500],troops:Array(10).fill(1),chests:80}
 const key='b'.repeat(48)
 const leader=await api('register',{name:'Bey',state})
 const guest=await api('register',{key,name:'Ali',state})
 const create=await api('create',{name:'Test',version:1})
 assert(create.ok,JSON.stringify(create))
 const team=sql.prepare('select id from guilds22').get().id
 const join=await api('join',{key,team,version:1})
 assert(join.ok,JSON.stringify(join))
 const approve=await api('approve',{team,to:guest.uid,version:create.version})
 assert(approve.ok,JSON.stringify(approve))
 assert.equal((await api('load',{key})).team,team)
 console.log('PASS create, join, approve, reload')
}
test()
