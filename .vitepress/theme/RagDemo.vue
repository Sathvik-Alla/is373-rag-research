<script setup>
import { ref } from 'vue'
import { withBase } from 'vitepress'
import { buildPrompt, findAnswerExcerpt, retrieve } from './retrieval.mjs'

const question = ref('What HTTP status code does a signed-in member receive when requesting GET /api/admin?')
const status = ref('')
const hit = ref(null)
const answer = ref('')
const busy = ref(false)
let generate

async function ask() {
  const query = question.value.trim()
  if (!query || busy.value) return
  busy.value = true
  answer.value = ''
  hit.value = null
  status.value = 'Searching the imported notes…'
  try {
    const response = await fetch(withBase('/rag-index.json'))
    if (!response.ok) throw new Error('The stored index could not be loaded.')
    const index = await response.json()
    const match = retrieve(query, index.notes)
    if (!match) {
      status.value = 'I couldn’t find an answer in the imported notes. No passage matched enough question terms.'
      return
    }
    hit.value = match
    status.value = generate ? 'Generating an answer…' : 'Loading FLAN-T5 in your browser. The first run downloads the model.'
    if (!generate) {
      const { pipeline, env } = await import(/* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2')
      env.allowLocalModels = false
      generate = await pipeline('text2text-generation', 'Xenova/flan-t5-small', { dtype: 'q8', device: 'wasm' })
    }
    const result = await generate(buildPrompt(query, match.text), { max_new_tokens: 48, do_sample: false })
    answer.value = findAnswerExcerpt(result[0]?.generated_text ?? '', match.text)
    status.value = answer.value ? '' : 'No verified answer excerpt. In the source passage below, look for the account role or action in your question.'
  } catch (error) {
    status.value = 'The demo could not finish. ' + error.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form class="rag-form" @submit.prevent="ask">
    <label for="rag-question">Question</label>
    <input id="rag-question" v-model="question" :disabled="busy" maxlength="300" required>
    <button type="submit" :disabled="busy">Ask the guide</button>
  </form>
  <p class="rag-status" role="status">{{ status }}</p>
  <section v-if="hit" class="rag-result">
    <h2>Source passage</h2>
    <p><a :href="withBase('/sources.html#' + hit.id.toLowerCase())">{{ hit.id }}</a> · Stored chunk <code>{{ hit.chunkId }}</code> · {{ hit.score }} matching terms</p>
    <blockquote>{{ hit.text }}</blockquote>
  </section>
  <section v-if="answer" class="rag-result rag-answer">
    <h2>Answer excerpt</h2>
    <p>{{ answer }}</p>
    <p>FLAN-T5 Small selected this excerpt. Check whether it answers your question.</p>
  </section>
</template>

<style scoped>
.rag-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: .75rem;
  margin-block: 1.75rem 1rem;
  padding: clamp(1rem, 4vw, 1.75rem);
  background: #151f38;
  color: #f1edff;
  border-radius: 1.25rem;
}

.rag-form label { grid-column: 1 / -1; font-weight: 600; }
.rag-form input { min-width: 0; border: 1px solid #9b8db8; border-radius: .5rem; padding: .65rem; background: #222d49; color: inherit; }
.rag-form button { justify-self: start; border-radius: 999px; background: #dfccff; color: #20143c; padding: .5rem 1rem; font-weight: 700; }
.rag-form :is(input, button):focus-visible { outline: 2px solid #f1edff; outline-offset: 3px; }
.rag-form button:disabled { opacity: .65; }
.rag-status:empty { margin: 0; }
.rag-result {
  margin-block: 1rem;
  padding: 1rem 1.25rem;
  background: #eae4f8;
  border-inline-start: 3px solid #7860a9;
  border-radius: .25rem .75rem .75rem .25rem;
}
.dark .rag-result { background: #2c2344; border-inline-start-color: #b79bea; }
.rag-result h2 { margin: 0; padding: 0; border: 0; font-size: 1.25rem; }
.rag-answer > p:first-of-type { font-size: 1.2rem; font-weight: 700; }

@media (max-width: 600px) {
  .rag-form { grid-template-columns: minmax(0, 1fr); }
}
</style>
