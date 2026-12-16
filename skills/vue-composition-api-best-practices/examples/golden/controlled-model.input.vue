<script setup lang="ts">
const props = defineProps<{ modelValue?: string, defaultValue?: string }>()
const emit = defineEmits<{ change: [value: string], 'update:modelValue': [value: string] }>()
import { useControlledValue } from './control'
const { value, set } = useControlledValue(props, emit)
</script>

<template>
  <button type="button" @click="set('next')">{{ value }}</button>
</template>
