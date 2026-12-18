import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildGraph, queryGraph, checkGraphAnswer } from './.vitepress/theme/graph.mjs'
import { importNotes, retrieve } from './.vitepress/theme/retrieval.mjs'
const source = readFileSync('research.md', 'utf8')
const notes = importNotes(source)
const graph = buildGraph(notes)
const index = { version: 3, notes, graph }
assert.deepEqual(buildGraph(importNotes(source)), graph)
assert.equal(new Set(graph.edges.map(e => e.id)).size, graph.edges.length)
assert.equal(new Set(graph.nodes.map(n => n.id)).size, graph.nodes.length)
const cases = [
  ['exact', 'What does GET /api/admin return for a signed-in member?', ['AR-01']],
  ['paraphrase', 'I ended my session. Where does the private area send me if I reopen it?', ['AR-02']],
  ['relationship', 'After an administrator becomes a member, what status should the existing session see on the next GET /api/admin request?', ['AR-04', 'AR-01']],
  ['account', 'What minimum password length does signup require?', ['AR-05']],
  ['unsupported', 'Which credit cards does Animated Realms accept for billing?', []],
]
let lexical = 0, traversed = 0
for (const [name, question, expected] of cases) {
  const baseline = retrieve(question, notes)
  const baselineIds = baseline ? [baseline.id] : []
  const result = queryGraph(question, index)
  const actual = result.notes.map(n => n.id)
  const sameSet = (a, b) => a.length === b.length && a.every(v => b.includes(v))
  if (sameSet(baselineIds, expected)) lexical++
  if (sameSet(actual, expected)) traversed++
  assert.ok(sameSet(actual, expected), name)
  assert.equal(result.complete, expected.length > 0)
  console.log(JSON.stringify({ name, question, expected, keyword: baselineIds, graph: actual, paths: result.paths.map(e => e.id) }))
}
const multi = cases[2][1]
for (const missing of ['AR-01', 'AR-04']) {
  const result = queryGraph(multi, { ...index, notes: notes.filter(n => n.id !== missing) })
  assert.equal(result.complete, false)
  assert.deepEqual(result.notes, [])
}
assert.match(queryGraph(multi, index).modelQuestion, /signed-in member/)
assert.doesNotMatch(queryGraph(multi, index).modelQuestion, /403/)
const member = queryGraph(cases[0][1], index)
assert.equal(checkGraphAnswer('HTTP 403.', member), 'HTTP 403.')
assert.equal(checkGraphAnswer('HTTP 200', member), '')
assert.equal(checkGraphAnswer('a syncing tool', member), '')
assert.equal(checkGraphAnswer('HTTP 403 HTTP 200', member), '')
assert.equal(queryGraph('What HTTP status does a member receive when their password expires?', index).complete, false)
assert.throws(() => buildGraph(notes.map(n => n.id === 'AR-01' ? { ...n, text: n.text.replace('403', '402') } : n)), /source changed/)
const changed = importNotes(source.replace('| 1 | Original demo text for class prototype |', '| 2 | Original demo text for class prototype |'))
assert.equal(changed[0].chunkId, 'AR-01-v2-01')
assert.equal(buildGraph(changed).edges.find(e=>e.id==='member-admin').chunkId, 'AR-01-v2-01')
console.log(`Expected evidence coverage: keyword ${lexical}/5; graph ${traversed}/5. Development cases, not general accuracy.`)
console.log('Passed: deterministic reimport, unique nodes/edges, metadata version change, source-change rejection, missing-source abstention, and conflicting-answer rejection.')

import {topics} from './.vitepress/theme/questions.mjs'
for(const [,id,...questions] of topics)for(const q of questions){
 const r=queryGraph(q,index)
 assert.ok(r.complete,q)
 assert.deepEqual(r.paths.map(e=>e.id),id==='signup-admin'?['signup-role','member-admin']:id==='role-downgrade'?[id,'member-admin']:[id],q)
}
for(const q of ['Can I reset my password?', 'Can I delete a member account?', 'How much does the annual billing plan cost?'])assert.equal(queryGraph(q,index).complete,false)
console.log('26 example phrasings passed.',graph.nodes.length,'nodes',graph.edges.length,'edges')
