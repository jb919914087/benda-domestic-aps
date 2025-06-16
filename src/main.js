import { createApp } from 'vue'
import App from './App.vue'
import router from './Router'
import './Styles/common.less'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import { createPinia } from 'pinia'

// import handleShowDebugInfo from '@line-copy/common/showDebugInfo';
// handleShowDebugInfo({})

const pinia = createPinia()



// 自动引入所有icon
const app = createApp(App)
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

app.use(router).use(pinia).mount('#app')