const ts=require('typescript'),fs=require('fs'),assert=require('node:assert/strict'),vm=require('vm')
const read=file=>fs.readFileSync('resources/js/'+file,'utf8')
const extract=(src,start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)))
const code=extract(read('game/realm20.ts'),'function routeCrossesEnemy','function botConquestScore')+extract(read('Offline.vue'),'function checkMarchAmbush','function confirmAttack')
const env={position:x=>({x,y:0}),now:{value:45},s:{world:{lands:[[100]]}},Math:Object.assign(Object.create(Math),{random:()=>0}),total:t=>t[0],l:{keep:1},headcountOf:x=>x,factions:[],document:{hidden:false},startScreen:{},intro:{},ambushModal:{},logWar(){},playSfx(){},district:()=>({name:'Test'}),province:()=>'',L:x=>x,formatMen:String}
vm.runInNewContext(ts.transpile(code,{target:ts.ScriptTarget.ES2022}),env)
const march=()=>({id:100,from:0,sent:0,end:100,troops:[12]})
const m=march()
env.checkMarchAmbush(m);assert.equal(m.ambushChecked,undefined)
env.now.value=84;env.checkMarchAmbush(m);assert.equal(m.troops[0],9)
assert.equal(env.ambushModal.value.lostUnits,3)
env.checkMarchAmbush(m);assert.equal(m.troops[0],9)
for(const source of ['march','current','sea']){
 const n=march();env.s.boost=source==='current';n.boost=source==='march';n.seaRoute45=source==='sea'
 env.checkMarchAmbush(n);env.checkMarchAmbush(n,false);assert.equal(n.troops[0],12)
}
console.log('PASS territory entry, single ambush, march and current bonuses, naval immunity')
