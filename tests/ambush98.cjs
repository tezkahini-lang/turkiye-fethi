const ts=require('typescript'),fs=require('fs'),assert=require('node:assert/strict'),vm=require('vm')
const read=file=>fs.readFileSync('resources/js/'+file,'utf8')
const extract=(src,start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)))
const code=extract(read('game/realm20.ts'),'function routeCrossesEnemy','function botConquestScore')+extract(read('Offline.vue'),'function routeRisk','const siegeBrief')+extract(read('Offline.vue'),'function marchShips','function confirmAttack')
const env={plan:{value:{hops:new Map([[1,1]])}},position:x=>({x,y:0}),now:{value:45},s:{world:{lands:[[100]]}},Math:Object.assign(Object.create(Math),{random:()=>0}),total:t=>t[0],l:{keep:1},headcountOf:x=>x,factions:[],document:{hidden:false},startScreen:{},intro:{},ambushModal:{},logWar(){},tell(){},playSfx(){},district:()=>({name:'Test',province_id:1}),province:()=>'',L:x=>x,formatMen:String}
vm.runInNewContext(ts.transpile(code,{target:ts.ScriptTarget.ES2022}),env)
const march=()=>({id:100,from:0,sent:0,end:100,troops:[12]})
const m=march()
env.checkMarchAmbush(m);assert.equal(m.ambushChecked,undefined)
env.now.value=84;env.checkMarchAmbush(m);assert.equal(m.troops[0],6)
assert.equal(env.ambushModal.value.lostUnits,6)
env.checkMarchAmbush(m);assert.equal(m.troops[0],6)
for(const [hop,boost,roll,survivors] of [
 [1,true,0,12],[1,false,.25,12],[2,false,.499,6],[2,false,.5,12],
 [2,true,.249,6],[2,true,.25,12]
]){
 env.plan.value.hops.set(1,hop);env.Math.random=()=>roll
 for(const visible of [true,false]){
  const n={...march(),boost}
  env.checkMarchAmbush(n,visible)
  assert.equal(n.troops[0],survivors)
 }
}
assert.equal(env.minimumLoss(100),15)
assert.equal(env.minimumLoss(9),2)
assert.equal(env.minimumLoss(1),0)
env.Math.random=()=>0
Object.assign(env,{checkSeaCorridor:()=>({enemyMult:1}),computeSeaRoute:()=>[],seaRouteKm:()=>100,seaAmbushChance:()=>.14,ensureFleet:s=>s.fleet70,fleetStatus:()=>({hullPct:84}),maxPortLevel:{value:1},eventLog(){},inBattleScreen:{value:false},encounter:{value:null},dismissEncounter(){},window:{setTimeout:()=>1},encounterTimer:0})
env.s.fleet70=[{id:1,kind:0,hp:100,maxHp:100},{id:2,kind:0,hp:100,maxHp:100}]
const ship={...march(),seaRoute45:true,shipIds:[1]}
env.now.value=43
env.checkMarchAmbush(ship,true)
assert.equal(ship.ambushChecked,undefined)
env.now.value=45
env.checkMarchAmbush(ship,true)
assert.equal(env.encounter.value.hits[0].amount,16)
env.checkMarchAmbush(ship,false)
assert.equal(env.s.fleet70[0].hp,84)
assert.equal(ship.troops[0],12)
assert.equal(env.s.fleet70[1].hp,100,'Ship left in port must not be damaged')
env.Math.random=()=>.99
env.checkMarchAmbush({...march(),seaRoute45:true},false)
assert.equal(env.s.fleet70[0].hp,84)
console.log('PASS border/deep risk, bonus, single ambush, naval timing and damage, 15% floor')

const clock=extract(read('Offline.vue').replaceAll('\r',''),'const foreground=!document.hidden&&!startScreen.value&&!intro.value\n  // An open engagement','  if(s.march2){')
assert.ok(clock.includes('autoResolveExpiredMarch(m)'))
let braces=0,offline=0
Object.assign(env,{seaAction45:i=>{assert.equal(i,1);braces++},front:{value:[{id:100}]},autoResolveExpiredMarch:()=>offline++})
env.encounter.value=null
env.s.march={...ship,sea45:{status:'active',next:110}}
const tick=()=>vm.runInNewContext('(function(){const m=s.march;'+clock+'})()',env)
env.now.value=109
tick()
assert.equal(braces,0)
assert.ok(env.s.march.sea45)
env.now.value=110
tick()
assert.equal(braces,1)
env.s.march.sea45.status='won'
tick()
assert.equal(offline,0)
env.document.hidden=true
tick()
assert.equal(offline,1)
console.log('PASS foreground naval overtime, order timeout, result screen and hidden settlement')
