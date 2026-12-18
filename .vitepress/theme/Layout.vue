<script setup>
import {ref} from 'vue'
import {useData,withBase} from 'vitepress'
const {frontmatter}=useData()
const open=ref(false)
const links=[['Ask','/app.html'],['Sources','/sources.html'],['Research','/research.html'],['Evaluation','/release.html'],['Portfolio ↗','https://sathvik-alla.github.io/is373-career-research/']]
</script>
<template>
<a href="#main" class="skip">Skip to content</a>
<header class="bar" @keydown.esc="open=false">
<div class="wrap row"><a class="brand" :href="withBase('/')" @click="open=false"><b>SA</b>Access Guide</a>
<button class="menu" :aria-expanded="open" @click="open=!open">{{ open?'Close ×':'Menu ☰' }}</button>
<nav class="vp-raw" :class="{open}" aria-label="Main"><a v-for="[label,url] in links" :key="label" :href="withBase(url)" @click="open=false">{{label}}</a></nav></div>
</header>
<main id="main" :class="frontmatter.landing?'':'vp-doc paper'"><Content /></main>
<aside class="wrap archive" aria-label="Technical research">
<a v-for="item in ['Overview','Comparison','Architecture','Evaluation']" :key="item" :href="withBase('/'+item.toLowerCase()+'.html')">{{item==='Evaluation'?'Earlier evaluation':item}}</a>
</aside>
<footer class="wrap row"><span>Sathvik Alla · NJIT</span><a href="#main">Back to top ↑</a></footer>
</template>
