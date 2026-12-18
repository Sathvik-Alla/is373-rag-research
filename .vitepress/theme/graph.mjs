import { topics, normalize, unsupported } from './questions.mjs'
// Curated property graph. Each edge is backed by an exact source passage.
export function buildGraph(notes) {
  const specs = [
    ['home-public','home','VISIBLE_TO','everyone','AR-02','The home page is open to everyone'],
    ['dashboard-private','dashboard','VISIBILITY','private','AR-02','The dashboard is private'],
    ['promotion','member','PROMOTION_TOOL','trusted local CLI','AR-03','The trusted local CLI can promote a member to administrator'],
    ['role-check','protected request','READS','current database role','AR-04','Protected requests read the current database role'],
    ['member-admin', 'member', 'ADMIN_STATUS', '403', 'AR-01', 'signed-in member who requests GET /api/admin receives HTTP 403'],
    ['visitor-admin', 'visitor', 'ADMIN_STATUS', '401', 'AR-01', 'signed-out visitor receives HTTP 401'],
    ['administrator-admin', 'administrator', 'ADMIN_STATUS', '200', 'AR-01', 'administrator receives HTTP 200'],
    ['dashboard-logout', 'dashboard', 'AFTER_LOGOUT_REDIRECT', 'sign-in', 'AR-02', 'After sign-out, visiting the dashboard redirects to sign-in'],
    ['signup-role', 'signup', 'CREATES_ROLE', 'member', 'AR-03', 'New signups create member accounts'],
    ['role-downgrade', 'administrator', 'DOWNGRADED_TO', 'member', 'AR-04', 'same session loses administrator access on the next protected request'],
    ['password-length', 'signup', 'MIN_PASSWORD_LENGTH', '15 characters', 'AR-05', 'Signup requires at least 15 characters'],
    ['logout-session', 'logout', 'REVOKES', 'session', 'AR-05', 'Logout revokes the session on the server'],
  ]
  const edges = specs.map(([id, from, type, to, sourceId, evidence]) => {
    const note = notes.find(n => n.id === sourceId)
    if (!note?.text.toLowerCase().includes(evidence.toLowerCase())) throw new Error(`Review graph fact ${id}: source changed or missing`)
    return { id, from, type, to, sourceId, chunkId: note.chunkId, evidence,
      ...(type === 'ADMIN_STATUS' ? { route: 'GET /api/admin' } : {}),
      ...(type === 'DOWNGRADED_TO' ? { effective: 'next protected request', sameSession: true } : {}) }
  })
  const ids = [...new Set(edges.flatMap(e => [e.from, e.to]))].sort()
  return { nodes: ids.map(id => ({ id, label: id })), edges }
}

// Bounded natural-language intent parser, then actual directed-edge traversal.
// Unsupported topics never fall back silently to lexical retrieval.
export function queryGraph(question, index) {
  const q = question.toLowerCase()
  let steps
  const intent=topics.find(t=>t.slice(2).some(x=>normalize(x)===normalize(q)))?.[1]
  if (unsupported.test(q)) steps = null
  else if(intent==='signup-admin'||/newly registered|just signed up|new signup/.test(q)&&/admin/.test(q))
    steps=[['signup','CREATES_ROLE'],[null,'ADMIN_STATUS']]
  else if(intent==='role-downgrade') steps=[['administrator','DOWNGRADED_TO'],[null,'ADMIN_STATUS']]
  else if(intent){
    const spec=index.graph.edges.find(e=>e.id===intent)
    if(spec) steps=[[spec.from,spec.type]]
  }
  else if (/(downgrad|becomes a member|demot)/.test(q) && /admin|administrator/.test(q))
    steps = [['administrator', 'DOWNGRADED_TO'], [null, 'ADMIN_STATUS']]
  else if (/admin/.test(q) && /return|status|receive|response|access/.test(q)) {
    const role = /signed.out|visitor|anonymous/.test(q) ? 'visitor' : /\bmember\b/.test(q) ? 'member' : /administrator/.test(q) ? 'administrator' : null
    if (role) steps = [[role, 'ADMIN_STATUS']]
  } else if (/dashboard|private area/.test(q) && /logout|sign.out|ended my session/.test(q))
    steps = [['dashboard', 'AFTER_LOGOUT_REDIRECT']]
  else if (/password/.test(q) && /minimum|length|characters|at least/.test(q))
    steps = [['signup', 'MIN_PASSWORD_LENGTH']]
  else if (/signup|sign.up|new account/.test(q) && /role|member/.test(q))
    steps = [['signup', 'CREATES_ROLE']]
  else if (/logout|sign.out/.test(q) && /session|revoke/.test(q))
    steps = [['logout', 'REVOKES']]
  if (!steps) return { complete: false, paths: [], notes: [], reason: /billing|cost|price|payment|credit card/.test(q) ? 'The approved notes contain no billing policy or prices. No answer generated.' : /reset|recover/.test(q) ? 'The notes describe password length but contain no reset instructions. No answer generated.' : 'No supported path for this question. Try one account rule at a time.' }
  const paths = []
  let current
  for (const [start, type] of steps) {
    const edge = index.graph.edges.find(e => e.from === (start ?? current) && e.type === type)
    if (!edge || !index.notes.some(n => n.id === edge.sourceId && n.chunkId === edge.chunkId && n.text.includes(edge.evidence)))
      return { complete: false, paths, notes: [], reason: `Missing source-supported relationship: ${start ?? current} / ${type}. No answer generated.` }
    paths.push(edge)
    current = edge.to
  }
  const last = paths.at(-1)
  const modelQuestion = last.type === 'ADMIN_STATUS'
    ? `What HTTP status code does a ${last.from === 'visitor' ? 'signed-out visitor' : 'signed-in ' + last.from} receive when requesting GET /api/admin?`
    : last.type === 'AFTER_LOGOUT_REDIRECT' ? 'Where does visiting the dashboard redirect after sign-out?'
    : last.type === 'MIN_PASSWORD_LENGTH' ? 'How many characters does signup require in the password?'
    : last.type === 'CREATES_ROLE' ? 'What role do new signups create?'
    : last.type === 'REVOKES' ? 'What does logout revoke on the server?'
    : topics.find(t=>t[1]===last.id)[2]
  const sourceIds = [...new Set(paths.map(e => e.sourceId))]
  return { complete: true, paths, expected: current, modelQuestion, notes: sourceIds.map(id => index.notes.find(n => n.id === id)) }
}

export function checkGraphAnswer(output, result) {
  const norm = s => s.toLowerCase().match(/[a-z0-9]+/g)?.join(' ') ?? ''
  const value = norm(output), expected = norm(result.expected ?? '')
  const text = norm(result.notes.map(n => n.text).join(' '))
  // Accept only a short source excerpt containing the value reached by traversal.
  if (!value || !expected || value.split(' ').length > 12) return ''
  const expectedPresent = ` ${value} `.includes(` ${expected} `) || (expected === '15 characters' && value === '15')
  if (!expectedPresent || !(` ${text} `.includes(` ${value} `))) return ''
  // An answer mentioning a conflicting HTTP status is not valid for this path.
  if (/^\d{3}$/.test(expected) && (value.match(/\b\d{3}\b/g) ?? []).some(n => n !== expected)) return ''
  return output.trim()
}
