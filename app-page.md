---
title: Animated Realms Graph Access Guide
sidebar: false
---

<script setup>
import RagDemo from '../.vitepress/theme/RagDemo.vue'
</script>

# Animated Realms Access Guide

Ask about account rules in the Studio 2 demo. Try **Role downgrade** to see two sources work together, or ask in your own words.

<ClientOnly><RagDemo /></ClientOnly>

## How the AI answers

1. **Understand the question.** The guide first looks for a known account rule. If the wording is unfamiliar, MiniLM compares your question with 26 example phrasings using embeddings. Select a suggestion to confirm the intended question.
2. **Follow the graph.** The browser imports five versioned notes and twelve relationships into IndexedDB. For a new account, [AR-03](sources.md#ar-03) gives the starting role. [AR-01](sources.md#ar-01) then gives that role’s admin response.
3. **Generate an excerpt.** FLAN-T5 Small reads the matched passages and a focused question. For a downgrade, the graph resolves the new role before the model answers the status question.
4. **Check the answer.** A short excerpt must contain the expected value and match the cited text. Conflicting HTTP codes fail the check. An excerpt can still miss context, so read the original passage.
5. **Recognize missing evidence.** Billing and password resets have no supporting notes. The guide skips generation and explains the gap.

## Try a quick comparison

- **Visitor, member or administrator?** Compare 401, 403 and 200 for the same admin endpoint.
- **First request or downgrade?** Both lead to 403, but follow different paths.
- **Sign out or revisit the dashboard?** Compare what happens to the session with where the browser redirects.

## Browser requirements

Allow IndexedDB and internet access for the first model downloads. Both models run in your browser. Turn off suggestions to skip MiniLM. Recent questions are kept in memory on this page. Use examples instead of real credentials.

[Open stored graph snapshot](rag-index.json) · [Permitted sources](sources.md) · [Current release, comparison and limits](release.md).

[Project article](https://sathvik-alla.github.io/is373-career-research/rag-article.html) · [Both final products](https://sathvik-alla.github.io/is373-career-research/final-products.html) · [Code](https://github.com/Sathvik-Alla/is373-rag-research) · [Peer issue #5](https://github.com/Sathvik-Alla/is373-rag-research/issues/5)
