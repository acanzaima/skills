import { ref, watch, type Ref } from 'vue'

export function useRoom(room: Ref<string>, send: (id: string, text: string) => void) {
  const text = ref('')
  watch(room, id => {
    watch(text, value => send(id, value))
  }, { immediate: true })
  return text
}
