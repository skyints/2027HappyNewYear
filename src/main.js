import { createApp } from 'vue'
import App from './App.vue'
import './style.css'

createApp(App).mount('#app')

// 启动成功即清除「自动强刷」标记，供下一次版本切换自愈使用
try {
  sessionStorage.removeItem('ny2027_reload_once')
} catch (_) {
  // 隐私模式下忽略
}
