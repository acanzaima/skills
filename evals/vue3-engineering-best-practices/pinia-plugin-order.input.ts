import { createPinia } from 'pinia'
import type { App } from 'vue'
import { persist, useSettingsStore } from './settings'

export function install(app: App) {
  const pinia = createPinia()
  pinia.use(persist)
  const settings = useSettingsStore(pinia)
  app.use(pinia)
  return settings
}
