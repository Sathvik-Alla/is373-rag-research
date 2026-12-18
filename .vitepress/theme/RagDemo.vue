<script setup>
import { ref } from 'vue'
import { withBase } from 'vitepress'
import { buildPrompt } from './retrieval.mjs'
import { queryGraph, checkGraphAnswer } from './graph.mjs'
import { loadGraphStore } from './graph-store.mjs'
const question = ref('What HTTP status code does a signed-in member receive when requesting GET /api/admin?')
const rawOutput = ref('')
const status = ref(''), storage = ref(''), trace = ref(null), answer = ref(''), busy = ref(false)
import {examples,topics,suggest,unsupported} from './questions.mjs'
const libraryPanel=ref(null), suggestions=ref([]), history=ref([]), ai=ref(true)
function choose(text){question.value=text;ask()}
function clearResults() {
  suggestions.value=[]; storage.value=""
  trace.value = null
  answer.value = rawOutput.value = status.value = ''
}
let generate
async function ask() {
  const query = question.value.trim()
  if (!query || busy.value) return
  libraryPanel.value.open=false; clearResults()
  busy.value = true
  history.value=[query,...history.value.filter(q=>q!==query)].slice(0,5)
  status.value = 'Loading the source-backed graph.'
  try {
    const response = await fetch(withBase('/rag-index.json'))
    if (!response.ok) throw new Error('The published graph could not be loaded.')
    const stored = await loadGraphStore(await response.json())
    storage.value = `Release ${stored.version}; IndexedDB ${stored.reused ? 'reused unchanged records' : 'imported atomically'}; ${stored.notes.length} notes, ${stored.graph.nodes.length} nodes, ${stored.graph.edges.length} relationships.`
    const result = queryGraph(query, stored)
    trace.value = result
    if (!result.complete) {
      status.value=result.reason
      if(ai.value && !unsupported.test(query.toLowerCase()) && !result.paths.length && !result.reason.startsWith('Missing')){
        status.value='MiniLM is looking for similar questions. First use downloads a model.'
        try{
          suggestions.value=await suggest(query)
          status.value=suggestions.value.length?'Choose the closest question below to confirm what you mean.':result.reason
        }catch{status.value='AI suggestions unavailable. Choose a question from the library.'}
      }
      return
    }
    status.value = generate ? 'Generating from the retrieved source passages.' : 'Loading FLAN-T5 Small. First use downloads model files.'
    if (!generate) {
      const { pipeline, env } = await import(/* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2')
      env.allowLocalModels = false
      generate = await pipeline('text2text-generation', 'Xenova/flan-t5-small', { dtype: 'q8', device: 'wasm' })
    }
    const context = result.notes.map(n => n.text).join('\n')
    const output = await generate(buildPrompt(result.modelQuestion, context), { max_new_tokens: 48, do_sample: false })
    rawOutput.value = output[0]?.generated_text ?? ''
    answer.value = checkGraphAnswer(rawOutput.value, result)
    status.value = answer.value ? 'The model excerpt matches the graph value and cited text. Check the context below.' : 'The model did not produce a verified answer excerpt. Read the graph path and cited passages; no model answer is displayed.'
  } catch (error) { status.value = trace.value?.complete ? 'Generation unavailable. The graph evidence is still available below.' : 'Could not load the graph. Check your connection and allow browser storage.' }
  finally { busy.value = false }
}
</script>
<template>
  <form class="rag-form" @submit.prevent="ask">
    <label for="rag-question">Question</label>
    <textarea rows="3" @keydown.enter.exact.prevent="ask" @input="clearResults" id="rag-question" v-model="question" :disabled="busy" maxlength="300" required></textarea>
    <button type="submit" :disabled="busy">Ask the guide</button>
    <div class="examples"><button type="button" v-for="[label,text] in [...examples.slice(0,4),examples[13]]" :key="label" :disabled="busy" @click="question=text;ask()">{{label}}</button></div>
    <label class="toggle"><input type="checkbox" v-model="ai" :disabled="busy"> Suggest related questions with MiniLM</label>
  </form>
  <details ref="libraryPanel" class="library">
    <summary>Browse all 28 questions</summary>
    <div v-for="[label,id,...prompts] in [...topics,['Outside the notes','unknown',examples[13][1],examples[14][1]]]" :key="id">
      <strong>{{label}}</strong>
      <button type="button" v-for="text in prompts" :key="text" :disabled="busy" @click="choose(text)">{{text}} →</button>
    </div>
  </details>
  <p role="status">{{ status }}</p>
  <div class="library" v-if="suggestions.length"><strong>AI suggestions · select to ask</strong>
    <button v-for="item in suggestions" :key="item.text" @click="choose(item.text)">{{item.text}} →</button>
  </div>
  <section v-if="trace?.complete" class="rag-result">
    <small>FROM THE GRAPH · {{ trace.paths.length }} {{trace.paths.length===1?'STEP':'STEPS'}}</small>
    <h2>{{trace.paths.at(-1).type==='ADMIN_STATUS'?'HTTP ':''}}{{trace.expected}}</h2>
    <p v-for="note in trace.notes" :key="note.id"><a :href="withBase('/'+note.location)">{{note.id}}</a> · {{note.text}}</p>
  </section>
  <section v-if="answer" class="rag-result rag-answer"><h2>Model-generated answer excerpt</h2><p>{{ answer }}</p><p>FLAN-T5 Small output, checked against the graph value and cited text.</p></section>
  <small v-if="storage">{{ storage }}</small>
  <section v-if="trace && trace.paths.length" class="rag-result">
    <h2>Retrieved graph path</h2>
    <ul><li v-for="edge in trace.paths" :key="edge.id"><code>{{ edge.from }}</code> → {{ edge.type }} → <code>{{ edge.to }}</code> · {{ edge.chunkId }}<span v-if="edge.route"> · {{ edge.route }}</span><span v-if="edge.effective"> · {{ edge.effective }}</span></li></ul>
    <p v-if="trace.complete">Question sent to model after graph resolution: {{ trace.modelQuestion }}</p>
    <p v-if="trace.complete">Source-supported path value: <strong>{{ trace.expected }}</strong>. This is retrieved data, separate from the model answer.</p>
  </section>
  <section v-for="note in trace?.notes ?? []" :key="note.id" class="rag-result">
    <h2>Source passage: {{ note.id }}</h2>
    <p><a :href="withBase('/' + note.location)">{{ note.chunkId }} — open citation</a> · <a :href="note.origin">Original evidence</a></p>

  </section>
  <details v-if="rawOutput && !answer"><summary>Why was the model answer withheld?</summary><p>Rejected model output (not a verified answer): {{ rawOutput }}</p></details>
  <details v-if="history.length" class="library"><summary>Recent questions · this page only</summary>
    <button v-for="text in history" :key="text" :disabled="busy" @click="choose(text)">{{ text }} ↻</button>
    <button :disabled="busy" @click="history=[];question='';clearResults()">Clear history</button>
  </details>
</template>
<style scoped>
.rag-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: .75rem;
  margin-block: 1.75rem 1rem;
  padding: clamp(1rem, 4vw, 1.75rem);
  background: #153d32;
  color: #f1edff;
  border-radius: 1.25rem;
}

.rag-form label { grid-column: 1 / -1; font-weight: 600; }
.rag-form textarea { min-width: 0; border: 1px solid #9b8db8; border-radius: .5rem; padding: .65rem; background: #fff; color:#202924;resize:vertical;font:inherit;line-height:1.5; }
.rag-form button { justify-self: start; border-radius: 999px; background: #f2d7ad; color: #153d32; padding: .5rem 1rem; font-weight: 700; }
.rag-form :is(textarea, button):focus-visible { outline: 2px solid #f1edff; outline-offset: 3px; }
.rag-form button:disabled { opacity: .65; }
.rag-status:empty { margin: 0; }
.rag-result {
  margin-block: 1rem;
  padding: 1rem 1.25rem;
  background: #fff;
  border-inline-start: 3px solid #b98248;
  border-radius: .25rem .75rem .75rem .25rem;
}
.dark .rag-result { background: #2c2344; border-inline-start-color: #b79bea; }
.rag-result h2 { margin: 0; padding: 0; border: 0; font-size: 1.25rem; }
.rag-answer > p:first-of-type { font-size: 1.2rem; font-weight: 700; }

@media (max-width: 600px) {
  .rag-form { grid-template-columns: minmax(0, 1fr); }
}

.examples{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:8px}
.rag-form .examples button{background:transparent;border:1px solid #96b6a9;color:white;font-size:13px;font-weight:500}
.rag-form button{align-self:center}
.rag-form button:hover{background:#fff;color:#153d32}
.rag-result.rag-answer{background:#e1eee5;border-color:#216349}
.rag-answer p{margin:.45em 0}
.rag-result h2{font-size:24px}
.rag-result li{font-size:15px}
small{color:#53665d}
.library{margin:14px 0;border-radius:14px;border:1px solid #b9ccc0;padding:14px 18px;background:white}
.library summary{font-weight:650;cursor:pointer;color:#153d32}
.library div{padding:12px 0;border-top:1px solid #d7e2dc}
.library button{display:block;text-align:left;padding:9px 0;color:#205a47;font-size:15px}
.library button:hover{text-decoration:underline}
.toggle{font-size:14px}
.toggle input{accent-color:#d5ad76}
.rag-form textarea{width:100%}
.rag-result small{letter-spacing:.08em;font-weight:650}
</style>
