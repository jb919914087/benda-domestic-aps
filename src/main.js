import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import './styles/common.less'
import './styles/motion.less'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import { createPinia } from 'pinia'
import {handleShowDebugInfo} from '@line-copy/common';

const pinia = createPinia()
// 自动引入所有icon
const app = createApp(App)
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

app.config.globalProperties.handleShowDebugInfo = handleShowDebugInfo

app.use(router)
    .use(pinia)
    .mount('#app')