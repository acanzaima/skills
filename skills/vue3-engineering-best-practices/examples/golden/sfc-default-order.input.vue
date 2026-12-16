<script setup lang="ts">
import { computed, inject, provide, ref } from 'vue'
import { useCartStore, useCurrency, taxKey, totalKey } from './cart'

const discount = ref(0)
const cart = useCartStore()
function reset() { discount.value = 0 }
const { format } = useCurrency()
const props = defineProps<{ price: number }>()
const quantity = defineModel<number>({ required: true })
const tax = inject(taxKey, 0)
const total = computed(() => props.price * quantity.value * (1 + tax) - discount.value)
defineExpose({ reset })
function submit() {
  cart.add(total.value)
  emit('checkout', total.value)
}
provide(totalKey, total)
const emit = defineEmits<{ checkout: [amount: number] }>()
</script>

<template>
  <input v-model.number="discount" type="number" />
  <button type="button" @click="submit">{{ format(total) }}</button>
</template>
