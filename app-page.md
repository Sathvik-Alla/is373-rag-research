---
title: Animated Realms Access Guide
sidebar: false
---

<script setup>
import RagDemo from '../.vitepress/theme/RagDemo.vue'
</script>

# Animated Realms Access Guide

Ask about account and permission rules. The guide searches five versioned notes and gives the highest-scoring passage to FLAN-T5 Small. Generation runs in your browser. The first run needs a network connection to download model files.

<ClientOnly><RagDemo /></ClientOnly>

## Import record

The build imports the five original demo notes in the [source manifest](sources.md#source-manifest). It stores one chunk per note in the [published index](./rag-index.json), with a document ID and a versioned chunk ID. The example question should retrieve [AR-01](sources.md#ar-01), stored as AR-01-v1-01.

## Build scope

The guide uses keyword overlap and one passage per answer. It shows the model’s answer only when the words appear together in the retrieved passage. If the model output fails that check, the app keeps the passage visible for inspection. Matching text can still answer the wrong part of a question. Paraphrases can miss relevant notes, and questions requiring multiple sources are outside this version’s scope.

[Technical research](research.md) · [Evaluation and baseline](evaluation.md) · [Repository](https://github.com/Sathvik-Alla/is373-rag-research)


## Project article and demonstration

[Read the source-to-answer article](https://sathvik-alla.github.io/is373-career-research/rag-article.html) for the implemented keyword choice, permitted source trace, peer change and retry, and model limits. [Both final products](https://sathvik-alla.github.io/is373-career-research/final-products.html).

Try the member-access question above and open AR-01. Then ask “How much does the annual billing plan cost?” The notes contain no price; the app should report no matching passage and skip generation. A passage match or matching excerpt alone does not guarantee that it answers the question.
