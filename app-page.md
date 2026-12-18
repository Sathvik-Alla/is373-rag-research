---
title: Animated Realms Graph Access Guide
sidebar: false
---

<script setup>
import RagDemo from '../.vitepress/theme/RagDemo.vue'
</script>

# Animated Realms Access Guide

Ask about sign-in, passwords or admin access. Compare the generated answer with the original notes. The first question that needs a model downloads FLAN-T5 Small. Allow browser storage for the graph.

<ClientOnly><RagDemo /></ClientOnly>

## What the guide can answer

The guide follows relationships across five account notes. A role change uses two notes. A billing question has no supporting policy, so the guide skips generation. If a model answer fails verification, you can still inspect the sources.

## Import record

Five approved versioned notes and eight relationships are imported into browser IndexedDB. The status reports record counts and whether the unchanged release was reused. [Open stored graph snapshot](rag-index.json) · [Permitted sources](sources.md) · [Current release, comparison and limits](release.md).

[Project article](https://sathvik-alla.github.io/is373-career-research/rag-article.html) · [Both final products](https://sathvik-alla.github.io/is373-career-research/final-products.html) · [Code](https://github.com/Sathvik-Alla/is373-rag-research) · [Peer issue #5](https://github.com/Sathvik-Alla/is373-rag-research/issues/5)
