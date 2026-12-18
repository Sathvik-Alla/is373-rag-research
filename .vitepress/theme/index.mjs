import DefaultTheme from 'vitepress/theme'
import ResearchHome from './ResearchHome.vue'
import Layout from './Layout.vue'
import './modern.css'

export default {
  extends: DefaultTheme, Layout,
  enhanceApp({ app }) {
    app.component('ResearchHome', ResearchHome)
  },
}
