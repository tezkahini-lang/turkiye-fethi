import {createApp} from 'vue'
import '../css/ui-scale.css'
import '../css/app.css'
import '../css/atlas.css'
import {initUiScale} from './game/uiScale'
import App from './App.vue'

initUiScale()
createApp(App).mount('#app')
