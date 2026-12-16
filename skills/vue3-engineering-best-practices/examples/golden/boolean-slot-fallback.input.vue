<script setup lang="ts">
const props = defineProps<{ content?: string | number | false | null }>()
</script>

<template>
  <slot v-if="props.content === undefined" />
  <span v-else-if="props.content !== false && props.content !== null">{{ props.content }}</span>
</template>
