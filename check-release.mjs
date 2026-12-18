import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { findAnswerExcerpt, importNotes, retrieve } from './.vitepress/theme/retrieval.mjs'

const source = readFileSync(new URL('./research.md', import.meta.url), 'utf8')
const dist = new URL('./.vitepress/dist/', import.meta.url)
const index = JSON.parse(readFileSync(new URL('rag-index.json', dist), 'utf8'))
const citations = readFileSync(new URL('sources.html', dist), 'utf8')
const initial = importNotes(source)
const repeated = importNotes(source)
assert.equal(index.graph.nodes.length, 18)
assert.equal(index.graph.edges.length, 12)

assert.equal(index.version, 3)
assert.equal(index.notes.length, 5)
assert.equal(new Set(index.notes.map(note => note.chunkId)).size, 5)
assert.deepEqual(index.notes, initial)
assert.deepEqual(repeated, initial)

for (const note of index.notes) {
  assert.match(source, new RegExp(`\\| ${note.id} \\| .* \\| 1 \\| Original demo text for class prototype \\|`))
  assert.ok(citations.includes(`id="${note.id.toLowerCase()}"`), `Missing citation anchor for ${note.id}`)
}

const supported = retrieve('What HTTP status code does a signed-in member receive when requesting GET /api/admin?', index.notes)
assert.equal(supported?.chunkId, 'AR-01-v1-01')
assert.match(supported.text, /signed-in member.*HTTP 403/)
const earlierWording = retrieve('What does GET /api/admin return for a signed-in member?', index.notes)
assert.equal(earlierWording?.chunkId, supported.chunkId)
assert.equal(findAnswerExcerpt('a syncing tool', earlierWording.text), '')
assert.equal(findAnswerExcerpt('a).', earlierWording.text), '')
assert.equal(findAnswerExcerpt('HTTP 403', supported.text), 'HTTP 403')
assert.equal(findAnswerExcerpt('HTTP 40', supported.text), '')
assert.equal(findAnswerExcerpt('Unknown.', supported.text), '')
assert.equal(retrieve('How much does the annual billing plan cost?', index.notes), undefined)

console.log('Passed: five unique chunks, repeat import, permission rows, citation anchors, supported retrieval, no-match retrieval, and answer excerpt validation.')
