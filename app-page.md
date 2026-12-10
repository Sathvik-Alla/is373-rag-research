---
title: Animated Realms Graph Access Guide
sidebar: false
---

<script setup>
import RagDemo from '../.vitepress/theme/RagDemo.vue'
</script>

# Animated Realms Graph Access Guide

Ask about account rules. The guide follows source-backed graph relationships, loads their passages, then runs FLAN-T5 Small in your browser. First use downloads model files and needs browser database storage.

<ClientOnly><RagDemo /></ClientOnly>

## Try these questions

- What HTTP status code does a signed-in member receive when requesting GET /api/admin?
- After an administrator becomes a member, what status should the existing session see on the next GET /api/admin request?
- I ended my session. Where does the private area send me if I reopen it?
- What minimum password length does signup require?
- How much does the annual billing plan cost?

The downgrade question needs AR-04 and AR-01. Billing is unsupported and skips generation. A graph path value is retrieved data, not a model-generated answer. The model may still fail to provide a verified excerpt.

## Import record

Five approved versioned notes and eight relationships are imported into browser IndexedDB. The status reports record counts and whether the unchanged release was reused. [Open stored graph snapshot](rag-index.json) · [Permitted sources](sources.md) · [Current release, comparison and limits](release.md).

[Project article](https://sathvik-alla.github.io/is373-career-research/rag-article.html) · [Both final products](https://sathvik-alla.github.io/is373-career-research/final-products.html) · [Code](https://github.com/Sathvik-Alla/is373-rag-research) · [Peer issue #5](https://github.com/Sathvik-Alla/is373-rag-research/issues/5)
