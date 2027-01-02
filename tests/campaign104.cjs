const fs=require('fs'),ts=require('typescript'),atlas=require('../public/atlas/index.json')
function mod(file,req=()=>({})){const out={};new Function('exports','require',ts.transpile(fs.readFileSync('resources/js/game/'+file+'.ts','utf8'),{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}))(out,req);return out}
const r=mod('realm20',()=>atlas),c=mod('campaign42',k=>k==='./realm20'?r:{metro44:[]}),lang={value:'tr'},q=mod('ottomanQuiz',k=>k==='./i18n'?{lang}:mod(k))
const assert=require('node:assert/strict')
for(const g of r.groups.filter(g=>g.id!==34)){
 const a=c.campaign(new Set([g.ids[0]]),g.id,[],false)
 assert.equal(a.front.length,g.ids.length-1)
 assert(a.front.every(d=>d.province_id===g.id))
 const b=c.campaign(new Set(g.ids),g.id,[g.id],false)
 assert(b.front.length>0)
 const edge=b.front.find(d=>b.hops.get(d.province_id)===2)
 if(edge&&r.groups.find(x=>x.id===edge.province_id).ids.length>1){
  const extra=c.campaign(new Set([...g.ids,edge.id]),g.id,[g.id],false)
  assert.deepEqual(extra.hops,b.hops)
 }
}
const ids=q.OTTOMAN_QUESTIONS_ALL.map(x=>x.id)
assert.equal(new Set(ids).size,200)
assert.deepEqual(new Set(q.OTTOMAN_QUESTIONS_EN.map(x=>x.id)),new Set(ids))
for(const language of ['tr','en']){
 lang.value=language
 const asked=[]
 for(let i=0;i<200;i++){
  const item=q.pickOttomanQuestion(58,i,asked)
  assert(item&&!asked.includes(item.question.id))
  asked.push(item.question.id)
 }
 assert.equal(q.pickOttomanQuestion(58,201,asked),null)
}
console.log('PASS 80 starting provinces, partial conquest, TR/EN quiz parity and unique cycles')
