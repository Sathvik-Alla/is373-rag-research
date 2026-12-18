---
title: Current Graph RAG Release
---

# Current Graph RAG Release

[Ask the guide](app.md) · [Graph and source data](rag-index.json) · [Code](https://github.com/Sathvik-Alla/is373-rag-research) · [Peer-feedback issue #5](https://github.com/Sathvik-Alla/is373-rag-research/issues/5)

## Release 3 · AI question matching

MiniLM ranks known question phrasings by cosine similarity in the browser. If direct matching fails, up to two suggestions scoring at least 0.46 appear for confirmation. This threshold is a starting point. Similarity does not prove a rule applies. The graph and FLAN-T5 still handle answers separately.

The graph adds homepage visibility, dashboard privacy, promotion tooling and current-role lookup. A new two-step path joins signup and member access. The library contains 26 supported phrasings and two unsupported examples. These tests check paths, not model accuracy. Earlier measurements below describe their original test runs.

This final release replaces the earlier single-passage keyword path with a small source-backed property graph. The research pages preserve dated Plan/Build/Review evidence; their “planned” and “pending” statements are historical. This page describes current behavior. Jakai's earlier feedback and retry are recorded; his new graph-version retest is pending.

## Why graph search

The important question is relational: after an administrator becomes a member, which rule applies to the next protected request? AR-04 supplies the role transition and AR-01 supplies the member's status. Keyword retrieval previously returned only AR-01. A directed traversal obtains both sources before generation. Vectors could broaden paraphrase recall, but similarity alone would not require both relationships. No embeddings are implemented.

The [Neo4j graph concepts](https://neo4j.com/docs/getting-started/graph-database/) informed the node/relationship model. This app implements its own bounded traversal over an IndexedDB-backed property graph; it does **not** run Neo4j or Cypher. IndexedDB is an object database, not a dedicated graph database product. [IndexedDB transactions and object stores](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB) provide the storage mechanism. This is a real graph representation and graph search; no claim is made that a graph database server was deployed.

## One source through import, storage, retrieval and generation

1. **Import:** read five approved original notes and their manifest origin, version, permission, preparation date and location. Notes keep stable IDs and versioned chunk IDs. The build validates every curated edge's exact supporting passage; changed evidence stops the build for review instead of silently preserving an old fact.
2. **Representation:** create labeled nodes and twelve directed typed relationships. For example, `member — ADMIN_STATUS → 403` has route `GET /api/admin`, source AR-01, chunk AR-01-v1-01 and its exact evidence. `administrator — DOWNGRADED_TO → member` has the same-session/next-request qualification from AR-04.
3. **Storage:** the published release-3 JSON bootstraps IndexedDB database `animated-realms-graph`, schema 1, with notes/nodes/edges/meta object stores. Repeating the identical import reuses records. Changed release contents replace all four stores in one transaction, removing stale facts. Source versions come from the manifest. Browser site-data clearing or eviction can remove the database; the next online request rebuilds it from the published snapshot.
4. **Retrieval:** parse one of a limited set of account intents, then follow typed edges by their endpoints. The direct member question follows `member — ADMIN_STATUS → 403`, retrieving AR-01. The downgrade question traverses AR-04 then AR-01. Missing either supporting source prevents generation. Paths and chunk IDs are visible.
5. **Model:** resolve the role/intent through the graph and show the normalized question before sending the retrieved passages to real FLAN-T5 Small using Transformers.js 3.7.2, q8/WASM, at most 48 new tokens and deterministic decoding. A source/path value is shown separately from model output. An excerpt is displayed only if it occurs in the retrieved passages and contains the traversed value. This narrow check reduces wrong-role status outputs; it is not a general semantic proof.
6. **Citation:** open each versioned chunk link to its passage and follow the original evidence link. The multi-source answer needs both AR-04 and AR-01.

## Actual deterministic comparison

Run `npm run build`, `node check-release.mjs`, `node check-graph.mjs`, and `python check_baseline.py`.

| Same development question | Expected evidence | Previous keyword retrieval | Graph retrieval |
| --- | --- | --- | --- |
| Member GET /api/admin | AR-01 | AR-01 | AR-01 |
| Ended session, reopen private area | AR-02 | None | AR-02 |
| Administrator becomes member, next request | AR-04 and AR-01 | AR-01 only | AR-04 and AR-01 |
| Minimum signup password length | AR-05 | AR-05 | AR-05 |
| Accepted billing credit cards | None; abstain | None | None |

Observed expected-evidence coverage: keyword **3/5**, graph **5/5**, including correct abstention. These questions informed the parser and schema; this is development-set evidence, not general accuracy. This test measures retrieval, not model answer accuracy. Graph tests also remove each required relationship source, alter supporting text, change a manifest version, repeat imports, and reject a conflicting HTTP status output. [Executable checks](https://github.com/Sathvik-Alla/is373-rag-research/blob/main/check-graph.mjs).

## Current live verification

Live graph-model generation and IndexedDB persistence are checked separately from deterministic tests. The earlier keyword-release browser test generated HTTP 403 and declined the billing-price question; it is historical evidence, not a graph-release test. The first hosted graph release was checked by Codex on December 9, 2026 Eastern (December 10 UTC), runtime merge `3576d4e`. The direct member question generated **HTTP 403.** and showed AR-01-v1-01. The graph imported 5 notes, 12 nodes and 8 relationships, then reported unchanged-record reuse after a reload. Billing retrieved no path and skipped generation. The downgrade question returned both AR-04 and AR-01, but the initial model excerpt failed verification; the paraphrase and password examples also withheld output. These were model failures, not retrieval successes counted as generated answers.

That check led to a follow-up: normalize the model question after graph resolution (resolve the downgraded role to member before asking about that role's status), show that question, and expose rejected model output under an explanatory disclosure. The normalized question does not contain the expected answer value. The retrieved passages and citations stay visible. **Follow-up hosted check, runtime merge `b293877`:** the same downgrade question generated **HTTP 403.** after the graph resolved the role to member and showed the normalized question. Both source passages/links remained visible; AR-04's citation page opened and also contained AR-01. Billing still retrieved no path and skipped generation. The dashboard paraphrase retrieved AR-02 but generated `a).`, which was withheld. The password question retrieved AR-05 and value 15 characters but generated `0`, which was withheld. These two failures remain model limitations. The default direct member question and the normalized downgrade example are the checked generation demonstrations. [Machine-readable technical observations](live-checks.json).

In release 2, browser persistence was observed through a full page reload: the graph reported unchanged-record reuse with 5 notes, 12 nodes and 8 edges. This is browser storage persistence, not a server-database restart test. These checks were performed by Codex, not Jakai; his latest retest remains pending.

## Peer change and pending follow-up

[Issue #5](https://github.com/Sathvik-Alla/is373-rag-research/issues/5) transcribes the earlier Discord review and links the labeling fix and recorded retry. It is a record by Sathvik with Codex assistance, not a new post or approval by Jakai. He previously identified AR-01-v1-01 and the billing no-match result after the source-label change. The graph change is newer and awaits his retest; automated checks do not replace it.

## Scope, operations and help

Questions and graph lookups stay in the browser; public note/model downloads still contact their hosts. No application API key or remote import/admin endpoint is exposed. Publishing corpus changes requires repository access. The 300-character input cap and one-active-inference guard limit the UI; there is no server rate limiter because inference is local. Storage-disabled browsers report an error rather than silently switching to an untested mode. First model load requires network and device memory; no per-answer model API fee is configured. GitHub Pages and device resources have limits. The model identifier is not pinned to an immutable model commit.

The curated graph and intent parser support a few account-rule patterns, not unrestricted questions or automatic knowledge extraction. Extra qualifiers can be misunderstood; users must inspect cited evidence. A billing policy, effective date or pricing document would be needed to answer billing questions. The graph does not invent one.

Sathvik supplied project context, original Studio 2 observations and peer reports. Codex assisted graph/storage/model implementation, documentation and technical tests. The in-class explanation and latest peer retest remain human work. The Linux group guide is a separate project with its own evidence.
