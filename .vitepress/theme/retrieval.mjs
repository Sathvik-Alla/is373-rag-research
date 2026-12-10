const stopWords = new Set('a an and are can does for how i is of on or the to what when where which who with'.split(' '))

function terms(text) {
  return new Set((text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(word => !stopWords.has(word)))
}

export function importNotes(markdown) {
  const notes = [...markdown.matchAll(/^#### (AR-\d{2})\r?\n\r?\n([^\r\n]+)/gm)]
     .map(([, id, text]) => {
      const row = markdown.split(/\r?\n/).find(line => line.startsWith('| ' + id + ' |'))
      const fields = row?.split('|').map(part => part.trim())
      const origin = fields?.[2]?.match(/\]\((https:\/\/[^)]+)\)/)?.[1]
      const version = Number(fields?.[3])
      if (!origin || !Number.isInteger(version) || version < 1 || fields?.[4] !== 'Original demo text for class prototype') throw new Error('Missing approved metadata for ' + id)
      return { id, chunkId: `${id}-v${version}-01`, text, origin, version, permission: fields[4], location: 'sources.html#' + id.toLowerCase(), prepared: '2026-11-16' }
    })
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
  return 'Copy the shortest phrase from the context that answers the question. If the context does not answer, say unknown.\n'
    + 'Context: ' + passage + '\nQuestion: ' + question + '\nAnswer:'
}

export function findAnswerExcerpt(output, passage) {
  const normalize = value => value.toLowerCase().match(/[a-z0-9]+/g)?.join(' ') ?? ''
  const excerpt = output.trim()
  const words = normalize(excerpt)
  if (!words || words === 'unknown' || terms(excerpt).size === 0) return ''
  return ` ${normalize(passage)} `.includes(` ${words} `) ? excerpt : ''
}
