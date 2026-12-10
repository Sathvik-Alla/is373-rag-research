// Persist the property graph in browser IndexedDB, not a Neo4j service.
export async function loadGraphStore(index) {
  if (!globalThis.indexedDB) throw new Error('IndexedDB is unavailable; enable browser storage to use the graph.')
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('animated-realms-graph', 1)
    request.onupgradeneeded = () => {
      for (const name of ['notes', 'nodes', 'edges', 'meta']) request.result.createObjectStore(name, { keyPath: 'id' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('Close older Access Guide tabs and retry the database upgrade.'))
  })
  try {
    const signature = JSON.stringify(index)
    const prior = await new Promise((resolve, reject) => {
      const request = db.transaction('meta').objectStore('meta').get('release')
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    const reused = prior?.signature === signature
    if (!reused) await new Promise((resolve, reject) => {
      // Replace a changed release atomically: no stale edges or duplicated notes.
      const tx = db.transaction(['notes', 'nodes', 'edges', 'meta'], 'readwrite')
      for (const name of ['notes', 'nodes', 'edges', 'meta']) tx.objectStore(name).clear()
      for (const note of index.notes) tx.objectStore('notes').put(note)
      for (const node of index.graph.nodes) tx.objectStore('nodes').put(node)
      for (const edge of index.graph.edges) tx.objectStore('edges').put(edge)
      tx.objectStore('meta').put({ id: 'release', signature, version: index.version })
      tx.oncomplete = resolve
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error ?? new Error('Graph import aborted'))
    })
    const stored = await new Promise((resolve, reject) => {
      const tx = db.transaction(['notes', 'nodes', 'edges'], 'readonly')
      const requests = ['notes', 'nodes', 'edges'].map(name => tx.objectStore(name).getAll())
      tx.oncomplete = () => resolve(requests.map(r => r.result))
      tx.onerror = () => reject(tx.error)
    })
    return { version: index.version, notes: stored[0], graph: { nodes: stored[1], edges: stored[2] }, reused }
  } finally { db.close() }
}
