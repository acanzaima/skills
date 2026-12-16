<script setup lang="ts">
import { ref } from 'vue'
import { useRows } from './rows'

const page = ref(1)
const props = defineProps<{ org: string }>()
const { rows, refresh } = useRows(() => [props.org, page.value])
defineExpose({ refresh })
</script>

<template>
  <button type="button" @click="page++">Next</button>
  <p>{{ rows.length }}</p>
</template>
