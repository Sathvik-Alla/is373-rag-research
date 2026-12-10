# IS373 RAG Research

> Current final status: [graph release](https://sathvik-alla.github.io/is373-rag-research/release.html), [final articles](https://sathvik-alla.github.io/is373-career-research/final-products.html), [portfolio peer issue #6](https://github.com/Sathvik-Alla/is373-career-research/issues/6), [RAG peer issue #5](https://github.com/Sathvik-Alla/is373-rag-research/issues/5). Earlier checkpoint descriptions below are historical. The latest graph-version human retest is pending.

Plan for a small access guide with traceable answers. Run the isolated keyword check with `python check_baseline.py` from this directory.

The VitePress site organizes the plan into technical research, retrieval comparison, architecture, sources, and evaluation. Its pages are generated from `research.md`, which also supplies the baseline fixtures.

Run `npm ci` and `npm run dev` to preview locally. Run `npm run build` to check the production build. The included workflow publishes from `main` after GitHub Pages is configured to use GitHub Actions.

- [Combined Individual Plan record](https://github.com/Sathvik-Alla/is373-career-research/blob/main/PROJECT_RECORD.md)
- [Technical sources and retrieval comparison](research.md#primary-technical-sources)
- [Architecture and limits](research.md#stack-decision)
- [Permitted source manifest](research.md#source-manifest)
- [Planned evaluation](research.md#planned-evaluation) · [Actual results](research.md#rag-actual-checks)

Design direction is inspired by [Keith Williams’s AI Career Atlas](https://keithwilliams.org/ai-career-research/) and its [repository](https://github.com/kaw393939/ai-career-research). The custom homepage and theme implement the design for this project’s own sources and evidence.

[Open the website](https://sathvik-alla.github.io/is373-rag-research/). Select a topic on the homepage to inspect its decision and open the detailed research.

## Review 2 Build

[Open the question-answering app](https://sathvik-alla.github.io/is373-rag-research/app.html) and its [import record](https://sathvik-alla.github.io/is373-rag-research/app.html#import-record). The VitePress build converts five notes into one static JSON index. The app ranks chunks by shared terms, then runs FLAN-T5 Small locally in the browser using the top passage. This avoids a server and API credential for the first hosted version. The limits are a first-run model download and single-passage keyword retrieval.

### Build check

On December 3, 2026, Codex ran `npm run build` and `python check_baseline.py`. Both passed. A Node check compared the built JSON with the manifest importer, verified five unique stored chunks, and retrieved AR-01-v1-01 for “What does GET /api/admin return for a signed-in member?” The stored passage contains HTTP 403 and was included in the model prompt. The billing question returned no match. In the local production preview, the first, more general wording produced the unsupported answer “a syncing tool.” The more specific question “What HTTP status code does a signed-in member receive when requesting GET /api/admin?” retrieved the same chunk and FLAN-T5 Small generated “HTTP 403,” which matches the passage. The billing question displayed that no passage matched and skipped generation. The more specific question is the demo default. Verify generated answers against the passage because wording can affect output even when retrieval finds the right note.

Sathvik supplied the project context and existing Studio 2 observations. Codex implemented the import, retrieval, and model integration and ran the build and retrieval checks.

## Review 3 Checked Release

Checked December 5, 2026. The hosted Build uses index version 1 and FLAN-T5 Small. The [Review 3 branch](https://github.com/Sathvik-Alla/is373-rag-research/tree/codex/review-3-checked-release) adds repeatable release checks. [App](https://sathvik-alla.github.io/is373-rag-research/app.html) · [Source manifest](research.md#source-manifest) · [Issues](https://github.com/Sathvik-Alla/is373-rag-research/issues).

### Release decision

The Plan evaluated FastAPI and PostgreSQL with pgvector alongside keyword and graph retrieval. The release uses five short, public notes, so a versioned JSON index built from the manifest fits on GitHub Pages and can be reproduced on every build. Browser inference runs FLAN-T5 Small without an application server or model API key. This makes it possible to open the guide and check the source in one browser session. Corpus updates require a rebuild, the first answer needs a model download, and keyword retrieval can miss paraphrases or questions that need multiple passages.

### Setup

Use Node.js 22 and Python 3. Run `npm ci`, `npm run build`, `node check-release.mjs`, and `python check_baseline.py`. Run `npm run preview` and open the app from the local URL. The supported question requires network access to download model files on first use.

### Hosted app

The [Review 3 merge deployed successfully](https://github.com/Sathvik-Alla/is373-rag-research/actions/runs/47575521705). Sathvik’s portrait phone screenshot shows the research homepage and its guide and source-trace links. The answer checks below were run in a desktop browser.

- “What HTTP status code does a signed-in member receive when requesting GET /api/admin?” generated **HTTP 403** using **AR-01-v1-01**. The [citation target](https://sathvik-alla.github.io/is373-rag-research/sources.html#ar-01) contains the same claim and distinguishes signed-out visitors (401) from administrators (200).
- “How much does the annual billing plan cost?” matched no passage and generation was skipped.
- After a fresh page load and a second submission, the supported question again returned HTTP 403 with AR-01-v1-01. GitHub Pages serves a published JSON file, so the app can load the corpus after browser state resets. The hosting provider controls server restarts.

### Local checks

- Two independent production builds emitted identical version 1 indexes with five unique chunks. Both passed the release assertions. The baseline also held five rows after two loads.
- Fetched the built index from a local static HTTP server, stopped that process, started a new process, and fetched it again. The two HTTP responses contained identical version 1 indexes with five chunks.
- The release script checked that all five indexed IDs have citation anchors and a version 1 permission entry for original demo text. The manifest credits the Studio 2 origins. The guide and its notes are public. The 401/403/200 distinctions describe the Studio 2 app in the cited evidence.

### Automated checks (CI)

The [Review checks workflow](.github/workflows/checks.yml) builds the site and runs both checks on the Review 3 branch. The [GitHub Actions run](https://github.com/Sathvik-Alla/is373-rag-research/actions/runs/47573310138) passed on commit `18a3ebd`. Browser model generation was checked separately on the hosted app.

The app uses keyword overlap and supplies one passage to the model. A paraphrase or multi-source question can fail, and a generated answer can misread its passage. Sathvik supplied the project context and prior Studio 2 observations. Codex implemented the release checks and ran the observed checks.

## Review 4 Improve

[Review 4 audit issue, fix, and technical retry](https://sathvik-alla.github.io/is373-rag-research/evaluation.html#review-4-diagnostic-evaluation)

[Hosted app](https://sathvik-alla.github.io/is373-rag-research/app.html) · [Repository](https://github.com/Sathvik-Alla/is373-rag-research) · [Source manifest](research.md#source-manifest) · [Evaluation](research.md#rag-actual-checks) · [Release check](check-release.mjs) · [Issues](https://github.com/Sathvik-Alla/is373-rag-research/issues)

The Build check above recorded that “What does GET /api/admin return for a signed-in member?” retrieved AR-01-v1-01 and generated “a syncing tool.” Review 4 asks the model for a short excerpt and shows its output only if its words appear together in the retrieved passage, ignoring capitalization and punctuation. A rejected answer leaves the passage visible. Rewording the demo question helped the original example but did not protect other readers' questions. The excerpt check can still accept a phrase that answers a different part of the question, such as another status code in the same passage.

**Local check, December 8, 2026.** The production build, release check, and Python baseline passed. With the original question wording, the release check retrieved AR-01-v1-01 and rejected the previously recorded model output. It accepted “HTTP 403,” rejected “HTTP 40” and “Unknown.,” and verified that the billing question retrieves no passage. This check supplied the recorded model text as an input. Sathvik supplied prior Studio 2 project context and Codex implemented and checked the change.

**Classmate review.** Jakai Fenner reported the status codes in AR-01 and the billing no-match message on his first pass. On the retry he identified AR-01-v1-01 and six matching terms for the signed-in member question and confirmed no match for the billing question. The [evaluation](https://sathvik-alla.github.io/is373-rag-research/evaluation.html#rag-classmate-review) records both results and links the follow-up change. The two test questions are:

1. “What does GET /api/admin return for a signed-in member?”
2. “How much does the annual billing plan cost?”

For each run, record the version, retrieved chunk ID or absence, displayed answer/status, and what the classmate understood from it. Add the peer issue, fix link, and repeated result here.


## Final Products

[Final submission page](https://sathvik-alla.github.io/is373-career-research/final-products.html) · [Portfolio article](https://sathvik-alla.github.io/is373-career-research/portfolio-article.html) · [RAG article](https://sathvik-alla.github.io/is373-career-research/rag-article.html). These new pages become public after the final-products changes merge and deploy. Peer-feedback issues are linked above; they preserve earlier reported retries. The current release implements graph retrieval over IndexedDB. Latest-version peer confirmation is pending.
