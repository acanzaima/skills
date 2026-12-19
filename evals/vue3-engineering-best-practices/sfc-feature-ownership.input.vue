<script setup lang="ts">
import { computed, ref } from 'vue'

type Attachment = { id: string, name: string, bytes: number }

const props = defineProps<{ files: readonly Attachment[] }>()

const { images } = useAttachments()
const { previewId, preview } = usePreview()

function useAttachments() {
  const images = computed(() => props.files.filter(file => /\.(jpg|png)$/i.test(file.name)))
  return { images }
}

function usePreview() {
  const previewId = ref<string>()

  function preview(id: string) {
    previewId.value = id
  }

  return { previewId, preview }
}
</script>

<template>
  <button v-for="image in images" :key="image.id" type="button" @click="preview(image.id)">
    {{ image.name }}
  </button>
  <p v-if="previewId">Previewing {{ previewId }}</p>
</template>
