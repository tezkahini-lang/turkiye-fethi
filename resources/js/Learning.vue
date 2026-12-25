<script setup lang="ts">
import {computed,ref,onMounted,onBeforeUnmount,watch} from 'vue'
import {BookOpen,ChevronRight,X,Settings2,Check,GraduationCap} from 'lucide-vue-next'
import { celebrate, playSfx, pushToast } from './game/fx'

const emit=defineEmits<{passed:[bonus:number]}>()
const props=defineProps<{id:number,name:string,admin:boolean,signed:boolean,request:(path:string,body?:object)=>Promise<any>}>()
type Question={kind:string,prompt:string,choices:string[],correct:number,reason:string,enabled:boolean}
type Exam={id:number,questions:Question[],answers:number[]|null,score:number|null,bonus:number}
type Lesson={content:string,revision:number,read:boolean,source:string|null,restriction:string|null,last:Exam|null,length:number,bonuses:Record<string,number>}
type Editor={content:string,source:string|null,revision:number,pool:Question[]}
const lesson=ref<Lesson>(),editor=ref<Editor>(),box=ref<HTMLDialogElement>()
const busy=ref(false),error=ref(''),notice=ref(''),page=ref<'lesson'|'exam'|'report'|'edit'>('lesson')
const idx=ref(0),picks=ref<number[]>([]),editIndex=ref(0)
const test=computed(()=>lesson.value?.last)
const q=computed(()=>test.value?.questions[idx.value])
const item=computed(()=>editor.value?.pool[editIndex.value])
const draftKey=()=> 'tf-exam-'+test.value?.id
const pending=computed(()=>test.value?.score===null)
const letters=['A','B','C','D']
const title=computed(()=>({lesson:'İlçe ansiklopedisi',exam:'Bilgi sınavı',report:'Sınav sonucu',edit:'İçerik yönetimi'})[page.value])
function top(){box.value?.scrollTo(0,0)}
function change(view:typeof page.value){page.value=view;error.value='';notice.value='';top()}
async function run(action:()=>Promise<void>){
  if(busy.value)return
  busy.value=true;error.value=''
  try{await action()}catch(e){error.value=e instanceof Error?e.message:'Bağlantı kurulamadı.'}
  finally{busy.value=false}
}
async function load(){lesson.value=await props.request('lessons/'+props.id)}
function open(){
  change(test.value?.score!=null?'report':'lesson')
  box.value?.showModal()
  if(!lesson.value)run(load)
}
function close(){box.value?.close()}
function mark(){
  run(async()=>{
    await props.request('lessons/'+props.id+'/read',{revision:lesson.value!.revision})
    lesson.value!.read=true
    playSfx('select')
    pushToast('Ders tamamlandı',props.name+' sınavına artık girebilirsin.','emerald')
  })
}
function begin(){
  run(async()=>{
    const attempt:Exam=await props.request('lessons/'+props.id+'/exam',{})
    lesson.value!.last=attempt
    const cached=JSON.parse(sessionStorage.getItem(draftKey())||'null')
    picks.value=cached?.length===attempt.questions.length?cached:attempt.questions.map(()=>-1)
    idx.value=Math.max(0,picks.value.indexOf(-1))
    change('exam')
  })
}
function pick(i:number){
  picks.value[idx.value]=i
  playSfx('click')
  sessionStorage.setItem(draftKey(),JSON.stringify(picks.value))
}
function submit(){
  run(async()=>{
    const result=await props.request('exams/'+test.value!.id+'/submit',{answers:picks.value})
    sessionStorage.removeItem(draftKey())
    lesson.value!.last=result
    if(result.bonus){
      emit('passed',result.bonus)
      celebrate('Bilgi bonusu kazanıldı!',props.name+' için +%'+result.bonus+' ordu gücü!',{sfx:'pass',burst:'gold',tone:'emerald'})
    }else{
      playSfx('click')
    }
    change('report')
  })
}
function manage(){
  run(async()=>{
    editor.value=await props.request('admin/lessons/'+props.id)
    editIndex.value=0
    change('edit')
  })
}
function add(){
  editor.value!.pool.push({kind:'Yerel yaşam',prompt:'',choices:['','','',''],correct:0,reason:'',enabled:true})
  editIndex.value=editor.value!.pool.length-1
}
function save(){
  run(async()=>{
    const data=editor.value!
    const invalid=data.pool.findIndex(q=>!q.kind.trim()||!q.prompt.trim()||!q.reason.trim()||q.choices.some(c=>!c.trim())||new Set(q.choices.map(x=>x.trim())).size<4)
    if(invalid>=0){editIndex.value=invalid;throw Error('Soru, açıklama ve dört farklı seçenek gerekli.')}
    await props.request('admin/lessons/'+props.id,data)
    await load()
    change('lesson');notice.value='Ders ve soru havuzu kaydedildi.'
  })
}
onMounted(()=>run(load))
onBeforeUnmount(close)
watch(()=>props.signed,()=>run(load))
</script>
<template>
<div class="learning">
  <button class="entry" @click="open"><BookOpen :size="21"/>
    <span><b>{{name}} · Öğren</b><small>{{test?.bonus?'Başarılı · %'+test.bonus+' bilgi bonusu':pending?'Sınava devam et':test?'Sonuçları gör ve tekrar dene':lesson?.restriction||'Dersi oku ve sınava gir'}}</small></span>
    <ChevronRight :size="20"/>
  </button>
  <dialog ref="box" aria-labelledby="lesson-title" @cancel="close">
    <div class="bar"><span>{{title}}</span><button aria-label="Kapat" @click="close"><X :size="21"/></button></div>
    <div class="sheet">
      <h2 id="lesson-title">{{name}}</h2>
      <p role="status" v-if="notice">{{notice}}</p>
      <template v-if="page==='lesson'&&lesson">
        <div class="reading" v-for="(line,i) in lesson.content.split('\n\n')" :key="i">{{line}}</div>
        <div class="sources">
          <a href="/atlas/veri.html" target="_blank" rel="noopener">Harita kaynağı</a>
          <a v-if="lesson.source" :href="lesson.source" target="_blank" rel="noopener">Yerel bilgi kaynağı ↗</a>
        </div>
        <div class="rules"><b>{{lesson.length}} soru · En az 8 doğru</b>
          <div class="rewards"><span v-for="(bonus,score) in lesson.bonuses" :key="score">{{score}} doğru <b>+%{{bonus}}</b></span></div>
          <p>Bonus yalnızca bu ilçe için geçerlidir. Sınavı geçmek sahipliği değiştirmez.</p>
        </div>
        <p v-if="lesson.restriction" class="restriction">{{lesson.restriction}}</p>
        <button class="go" v-else-if="pending" :disabled="busy" @click="begin">Sınava devam et</button>
        <button class="go" v-else-if="test?.bonus" @click="change('report')">Sonucu gör</button>
        <button class="go" v-else-if="!lesson.read" :disabled="busy" @click="mark"><Check :size="18"/> Dersi tamamladım</button>
        <button class="go" v-else :disabled="busy" @click="begin"><GraduationCap :size="19"/> {{test?'Yeni sorularla tekrar dene':'Sınava başla'}}</button>
        <button class="sub" v-if="admin" :disabled="busy" @click="manage"><Settings2 :size="16"/> Dersi ve soru havuzunu düzenle</button>
      </template>
      <template v-if="page==='exam'&&test&&q">
        <div class="track"><b>{{idx+1}} / {{test.questions.length}}</b> {{q.kind}}</div>
        <progress :max="test.questions.length" :value="picks.filter(x=>x!==-1).length"></progress>
        <h3>{{q.prompt}}</h3>
        <button class="choice" v-for="(c,i) in q.choices" :key="i" :aria-pressed="picks[idx]===i" @click="pick(i)" :disabled="busy"><b>{{letters[i]}}</b>{{c}}</button>
        <div class="nav">
          <button class="sub" :disabled="busy||idx===0" @click="idx--;top()">Önceki</button>
          <button class="go" v-if="idx<test.questions.length-1" :disabled="picks[idx]<0" @click="idx++;top()">Sonraki <ChevronRight :size="17"/></button>
          <button class="go" v-else :disabled="busy||picks.includes(-1)" @click="submit">Sınavı bitir</button>
        </div>
      </template>
      <template v-if="page==='report'&&test?.answers">
        <div class="rules"><h3>{{test.score}} / {{test.questions.length}} doğru</h3>
          <b v-if="test.bonus">Başardın! {{name}} için %{{test.bonus}} bilgi bonusu kazandın.</b>
          <p v-else>En az 8 doğru gerekiyor. Kaynak kaybetmedin. Yanıtlarını inceleyip tekrar deneyebilirsin.</p>
        </div>
        <button class="sub" @click="change('lesson')">Derse dön</button>
        <button class="go" v-if="!test.bonus&&lesson?.read&&!lesson?.restriction" :disabled="busy" @click="begin">Yeni sorularla tekrar dene</button>
        <div class="review" v-for="(question,i) in test.questions" :key="i">
          <b :class="{wrong:question.correct!==test.answers[i]}">{{question.correct===test.answers[i]?'✓ Doğru':'✗ Yanlış'}} · {{i+1}}. {{question.prompt}}</b>
          <p v-if="question.correct!==test.answers[i]">Yanıtın — {{question.choices[test.answers[i]]}}</p>
          <p>Doğru yanıt — <strong>{{question.choices[question.correct]}}</strong></p>
          <p>{{question.reason}}</p>
        </div>
      </template>
      <form v-if="page==='edit'&&editor&&item" @submit.prevent="save">
        <label>Ders metni<textarea rows="7" v-model="editor.content" required></textarea></label>
        <label>Yerel kaynak (HTTPS)<input type="url" v-model="editor.source"></label>
        <label>Soru havuzu · {{editor.pool.filter(x=>x.enabled).length}} etkin
          <select v-model="editIndex"><option v-for="(question,i) in editor.pool" :value="i" :key="i">{{i+1}}. {{question.enabled?'':'[Kapalı] '}}{{question.prompt}}</option></select>
        </label>
        <button type="button" class="sub" @click="add">+ Soru ekle</button>
        <label>Konu<input v-model="item.kind" required></label>
        <label>Soru<textarea v-model="item.prompt" required></textarea></label>
        <label v-for="(_,i) in item.choices" :key="i">{{letters[i]}} seçeneği<input v-model="item.choices[i]" required></label>
        <label>Doğru seçenek<select v-model="item.correct"><option v-for="(letter,i) in letters" :key="i" :value="i">{{letter}}</option></select></label>
        <label>Açıklama<textarea v-model="item.reason" required></textarea></label>
        <label><input type="checkbox" v-model="item.enabled"> Soruyu sınavlarda kullan</label>
        <button class="go" :disabled="busy">Tüm değişiklikleri kaydet</button>
      </form>
      <p role="alert" v-if="error">{{error}}</p>
      <p v-else-if="busy">Yükleniyor…</p>
    </div>
  </dialog>
</div>
</template>
<style scoped>
.learning{margin:20px 0 14px}
.entry,.bar,.nav,.track,.choice,.go,.sub,.rewards,.sources{display:flex;gap:10px;align-items:center}
.entry{width:100%;text-align:left;background:#f2e8cf;color:#143b3a;border-radius:12px;padding:15px 18px}
.entry:hover{background:#fff3d8}
.entry span{flex:1}
.entry small{float:none;display:block;margin-top:4px;font-size:13px}
dialog{padding:0;border:0;background:#fbf8ef;color:#153732;width:min(610px,96vw);max-height:92dvh;border-radius:16px;overscroll-behavior:contain;box-shadow:0 24px 90px #031c20aa}
dialog::backdrop{backdrop-filter:blur(4px)}
.bar,.nav,.track,.rewards{justify-content:space-between}
.bar{position:sticky;top:0;background:#103837;color:#f5d79d;padding:13px 20px;font-size:14px}
.bar button{display:flex;padding:5px}
.sheet{padding:clamp(15px,4vw,32px);overflow-wrap:anywhere}
.sheet h2{font-size:32px}
.sheet h3{font-size:19px;margin:18px 0;line-height:1.45}
.sheet p,.reading{display:block;font-size:15px;line-height:1.55;color:#314f4d;margin:9px 0}
.reading{white-space:pre-line;margin:17px 0}
.sources{flex-wrap:wrap;color:#116057}
.sources a{font-size:13px}
.rules{background:#e5eee3;padding:16px;border-radius:10px;margin:18px 0 6px}
.rewards{font-size:13px;flex-wrap:wrap;margin:12px 0}
.rewards b,.review b{color:#116556}
.sheet .restriction{padding:10px 0;font-weight:600}
.go,.sub{margin-top:14px;border-radius:9px;padding:13px;justify-content:center;width:100%}
.go{color:white;background:#105651}
.sub{border:1px solid #9bb7ac}
.track{margin:20px 0 4px;color:#37615b}
progress{width:100%;accent-color:#18766d;height:10px}
.choice{padding:14px 12px;border:1px solid #c7d2c8;background:#fffef9;width:100%;border-radius:10px;margin:9px 0;text-align:left}
.choice b{padding:5px 9px;background:#deeae2;color:#163d37;border-radius:5px}
.choice[aria-pressed=true]{background:#105651;color:white}
.choice:focus-visible,.choice:hover{outline:2px solid #548a80}
.review{padding:18px 0 8px;border-bottom:1px solid #cad5cd}
.sheet .wrong,.sheet [role=alert]{color:#9d3325}
.sheet textarea,.sheet select{display:block;width:100%;margin-top:6px;padding:10px;border-radius:8px;font:inherit;background:white;color:#17393a;border:1px solid #bdc9c1}
.sheet input[type=checkbox]{display:inline;width:auto;accent-color:#145b55}
.sheet button:disabled{opacity:.48}
</style>

