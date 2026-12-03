const stopWords = new Set('a an and are can does for how i is of on or the to what when where which who with'.split(' '))

function terms(text) {
  return new Set((text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(word => !stopWords.has(word)))
}

export function importNotes(markdown) {
  const notes = [...markdown.matchAll(/^#### (AR-\d{2})\r?\n\r?\n([^\r\n]+)/gm)]
    .map(([, id, text]) => ({ id, chunkId: id + '-v1-01', text }))
  if (notes.length !== 5 || new Set(notes.map(note => note.id)).size !== notes.length) {
    throw new Error('Expected five unique source notes')
  }
  return notes
}

export function retrieve(question, notes) {
  const query = terms(question)
  return notes.map(note => {
    const passage = terms(note.text)
    return { ...note, score: [...query].filter(term => passage.has(term)).length }
  }).filter(note => note.score >= 2)
    .sort((a, b) => b.score - a.score || a.id.localeCompare(b.id))[0]
}

export function buildPrompt(question, passage) {
  return 'Answer the question using only the context. Give a short answer. If the context does not answer, say unknown.\n'
    + 'Context: ' + passage + '\nQuestion: ' + question + '\nAnswer:'
}
