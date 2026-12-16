<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useSessionStore } from './session'

const session = useSessionStore()
const width = ref(0)
function measure() { width.value = window.innerWidth }
onMounted(() => {
  measure()
  window.addEventListener('resize', measure)
})
const emit = defineEmits<{ open: [id: string] }>()
const props = defineProps<{ id: string }>()
</script>

<template>
  <button v-if="session.ready" @click="emit('open', props.id)">{{ width }}</button>
</template>
