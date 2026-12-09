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
    status.value = answer.value ? '' : 'No answer excerpt was verified. You can review the retrieved passage below.'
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
  <p role="status">{{ status }}</p>
  <section v-if="hit">
    <h2>Retrieved passage</h2>
    <p><a :href="withBase('/sources.html#' + hit.id.toLowerCase())">{{ hit.id }}</a> · Stored chunk {{ hit.chunkId }} · {{ hit.score }} matching terms</p>
    <blockquote>{{ hit.text }}</blockquote>
  </section>
  <section v-if="answer">
    <h2>Answer excerpt</h2>
    <p>{{ answer }}</p>
    <p>FLAN-T5 Small selected this excerpt. Check whether it answers your question.</p>
  </section>
</template>

<style scoped>
.rag-form { display: grid; gap: .75rem; margin: 1rem 0; }
.rag-form label { font-weight: 600; }
.rag-form input { border: 1px solid var(--vp-c-divider); border-radius: 6px; padding: .65rem; background: var(--vp-c-bg-soft); }
.rag-form button { justify-self: start; border-radius: 6px; background: var(--vp-c-brand-1); color: var(--vp-c-bg); padding: .5rem 1rem; font-weight: 600; }
.rag-form button:disabled { opacity: .65; }
</style>
