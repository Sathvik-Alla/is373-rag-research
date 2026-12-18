import { defineConfig } from 'vitepress'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { buildGraph } from './theme/graph.mjs'
import { importNotes } from './theme/retrieval.mjs'

const repository = 'https://github.com/Sathvik-Alla/is373-rag-research'
const groups = [
  [
    "research",
    "Technical research",
    [
      "Primary technical sources"
    ]
  ],
  [
    "comparison",
    "Retrieval comparison",
    [
      "Retrieval comparison",
      "Bounded design choices"
    ]
  ],
  [
    "architecture",
    "Architecture",
    [
      "Stack decision",
      "Planned source walkthrough"
    ]
  ],
  [
    "sources",
    "Permitted sources",
    [
      "Source manifest"
    ]
  ],
  [
    "evaluation",
    "Evaluation and checks",
    [
      "Planned evaluation",
      "Review 4 diagnostic evaluation",
      "RAG actual checks",
      "Plan rubric review"
    ]
  ]
]
const folder = new URL('../.site-content/', import.meta.url)
const source = readFileSync(new URL('../research.md', import.meta.url), 'utf8')
const sections = new Map()
for (const match of source.matchAll(/^### (.+)\r?\n([\s\S]*?)(?=^### |$(?![\s\S]))/gm)) {
  sections.set(match[1], match[2].trim())
}

const slug = heading => heading.toLowerCase().replace(/[^a-z0-9 ]/g, '').replaceAll(' ', '-')
const destinations = new Map()
for (const [page, , headings] of groups) {
  for (const heading of headings) destinations.set(slug(heading), page)
}
for (const id of ['ar-01', 'ar-02', 'ar-03', 'ar-04', 'ar-05']) destinations.set(id, 'sources')

function renderLinks(markdown, page) {
  return markdown
    .replace(/\]\(#([\w-]+)\)/g, (_, anchor) => {
      const target = destinations.get(anchor)
      if (!target) throw new Error(`Unknown research heading: ${anchor}`)
      return `](${target === page ? '' : target + '.md'}#${anchor})`
    })
    .replaceAll('](check_baseline.py)', `](${repository}/blob/main/check_baseline.py)`)
}

mkdirSync(folder, { recursive: true })
const write = (name, content) => writeFileSync(new URL(`${name}.md`, folder), content)
write('index', readFileSync(new URL('../site-home.md', import.meta.url), 'utf8'))
write('release', readFileSync(new URL('../release-page.md', import.meta.url), 'utf8'))
write('app', readFileSync(new URL('../app-page.md', import.meta.url), 'utf8'))
mkdirSync(new URL('public/', folder), { recursive: true })
writeFileSync(new URL('public/live-checks.json', folder), readFileSync(new URL('../live-checks.json', import.meta.url)))
writeFileSync(new URL('public/rag-index.json', folder), JSON.stringify({
  source: 'research.md#source-manifest',
  version: 2,
  notes: importNotes(source),
  graph: buildGraph(importNotes(source)),
}, null, 2) + '\n')
const overview = source.split(/\r?\n### /, 1)[0].replace(/^# .+/, '# Overview')
write('overview', '> Archived Plan overview. See the [current graph release](release.md).\n\n' + renderLinks(overview, 'overview') + '\n\n[Combined Individual Plan](https://github.com/Sathvik-Alla/is373-career-research/blob/main/PROJECT_RECORD.md)\n')
for (const [page, title, headings] of groups) {
  const body = headings.map(heading => {
    if (!sections.has(heading)) throw new Error(`Missing research section: ${heading}`)
    return `## ${heading}\n\n${sections.get(heading).replace(/^#### /gm, '### ')}`
  }).join('\n\n')
  write(page, `# ${title}\n\n> Historical research and checkpoint evidence. Planned/unrun wording below belongs to its original stage. See the [current graph release](release.md) for implemented behavior and current checks.\n\n${renderLinks(body, page)}\n`)
}

const pages = [{ text: 'Current release', link: '/release' }, { text: 'Ask the guide', link: '/app' }, { text: 'Overview', link: '/overview' },
  ...groups.map(([page, title]) => ({ text: title, link: '/' + page }))]

export default defineConfig({
  appearance: false,
  head: [['link', { rel: 'icon', href: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"%3E%3Ccircle cx="20" cy="20" r="20" fill="%23153d32"/%3E%3Ctext x="6" y="27" font-size="20" fill="white"%3ESA%3C/text%3E%3C/svg%3E' }]],
  title: 'RAG Research',
  description: "Sathvik Alla · The Animated Realms Access Guide uses source-backed graph retrieval and browser inference for five versioned account notes.",
  base: '/is373-rag-research/',
  srcDir: fileURLToPath(folder),
  outDir: '.vitepress/dist',
  themeConfig: {
    nav: pages,
    sidebar: [{ text: 'RAG Research', items: pages }],
    outline: [2, 3],
    search: { provider: 'local' },
    socialLinks: [{ icon: 'github', link: repository }],
    footer: { copyright: 'Sathvik Alla · NJIT IS373 · Fall 2026' },
  },
})
