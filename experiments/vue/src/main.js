import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { publicUrl } from './utils/public-assets'

const stylesheet = document.createElement('link')
stylesheet.rel = 'stylesheet'
stylesheet.href = publicUrl('assets/css/site.css')
document.head.append(stylesheet)

const app = createApp(App)
app.use(router)
app.mount('#app')
