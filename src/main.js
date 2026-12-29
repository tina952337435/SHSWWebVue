import { createApp } from 'vue'
import { createPinia } from 'pinia'

// 开发环境：老系统页面（经 Vite 反代 iframe 嵌入）需要登录 token，
// 内网域 localStorage 隔离导致读不到，这里用环境变量自动注入到本域 localStorage。
// 仅在开发模式且配置了 VITE_SWZZ_TOKEN 时生效；生产部署走同域登录态，无需此段。
if (import.meta.env.DEV && import.meta.env.VITE_SWZZ_TOKEN) {
  localStorage.setItem('token', import.meta.env.VITE_SWZZ_TOKEN)
}

import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import zhCn from 'element-plus/es/locale/lang/zh-cn'

import App from './App.vue'
import router from './router'
import './styles/common.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(ElementPlus, { locale: zhCn })

app.mount('#app')
