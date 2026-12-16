<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCartStore } from './cart'

const cart = useCartStore()
const pending = ref(false)
async function submit() {
  pending.value = true
  await cart.submit(props.id)
  pending.value = false
}
const props = defineProps<{ id: string }>()
const label = computed(() => cart.label(props.id))
</script>

<template>
  <button :disabled="pending" @click="submit">{{ label }}</button>
</template>
