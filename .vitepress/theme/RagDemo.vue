<script setup>
import { ref } from 'vue'
import { withBase } from 'vitepress'
import { buildPrompt } from './retrieval.mjs'
import { queryGraph, checkGraphAnswer } from './graph.mjs'
import { loadGraphStore } from './graph-store.mjs'
const question = ref('What HTTP status code does a signed-in member receive when requesting GET /api/admin?')
const rawOutput = ref('')
const status = ref(''), storage = ref(''), trace = ref(null), answer = ref(''), busy = ref(false)
const examples = [
  ['Member access', question.value],
  ['Role downgrade', 'After an administrator becomes a member, what status should the existing session see on the next GET /api/admin request?'],
  ['Signed out', 'I ended my session. Where does the private area send me if I reopen it?'],
  ['Password', 'What minimum password length does signup require?'],
  ['Billing', 'How much does the annual billing plan cost?']
]
function clearResults() {
  trace.value = null
  answer.value = rawOutput.value = status.value = ''
}
let generate
async function ask() {
  const query = question.value.trim()
  if (!query || busy.value) return
  busy.value = true; answer.value = ''; rawOutput.value = ''; trace.value = null
  status.value = 'Loading the source-backed graph.'
  try {
    const response = await fetch(withBase('/rag-index.json'))
    if (!response.ok) throw new Error('The published graph could not be loaded.')
    const stored = await loadGraphStore(await response.json())
    storage.value = `Release ${stored.version}; IndexedDB ${stored.reused ? 'reused unchanged records' : 'imported atomically'}; ${stored.notes.length} notes, ${stored.graph.nodes.length} nodes, ${stored.graph.edges.length} relationships.`
    const result = queryGraph(query, stored)
    trace.value = result
    if (!result.complete) { status.value = result.reason; return }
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
    status.value = answer.value ? 'Model excerpt agrees with the traversed value and appears in the cited text. Verify the context below.' : 'The model did not produce a verified answer excerpt. Read the graph path and cited passages; no model answer is displayed.'
  } catch (error) { status.value = 'The demo could not finish. ' + error.message }
  finally { busy.value = false }
}
</script>
<template>
  <form class="rag-form" @submit.prevent="ask">
    <label for="rag-question">Question</label>
    <textarea rows="3" @input="clearResults" id="rag-question" v-model="question" :disabled="busy" maxlength="300" required></textarea>
    <button type="submit" :disabled="busy">Ask the guide</button>
    <div class="examples"><button type="button" v-for="[label,text] in examples" :key="label" :disabled="busy" @click="question=text;ask()">{{label}}</button></div>
  </form>
  <p role="status">{{ status }}</p>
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
    <blockquote>{{ note.text }}</blockquote>
  </section>
  <details v-if="rawOutput && !answer"><summary>Why was the model answer withheld?</summary><p>Rejected model output (not a verified answer): {{ rawOutput }}</p></details>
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
</style>
