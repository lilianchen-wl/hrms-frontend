import { createApp } from 'vue'
import { createPinia } from 'pinia'
import {
  create,
  NMessageProvider,
  NDialogProvider,
  NNotificationProvider,
  NConfigProvider,
  type GlobalThemeOverrides,
} from 'naive-ui'
import App from './App.vue'
import router from './router'
import './assets/styles/main.css'

// Create Naive UI instance with components
const naive = create({
  components: [NMessageProvider, NDialogProvider, NNotificationProvider, NConfigProvider],
})

// Theme overrides
const themeOverrides: GlobalThemeOverrides = {
  common: {
    primaryColor: '#18A0A0',
    primaryColorHover: '#1ABBBB',
    primaryColorPressed: '#148080',
    primaryColorSuppl: '#18A0A0',
  },
  Button: {
    colorPrimary: '#18A0A0',
    colorHoverPrimary: '#1ABBBB',
    colorPressedPrimary: '#148080',
    colorFocusPrimary: '#18A0A0',
  },
  Menu: {
    itemTextColorActiveHorizontal: '#18A0A0',
    itemTextColorActiveHover: '#18A0A0',
    itemTextColorActive: '#18A0A0',
    itemIconColorActiveHorizontal: '#18A0A0',
    itemIconColorActiveHover: '#18A0A0',
    itemIconColorActive: '#18A0A0',
  },
}

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)
app.use(naive)

// Provide theme overrides globally
app.provide('themeOverrides', themeOverrides)

app.mount('#app')
