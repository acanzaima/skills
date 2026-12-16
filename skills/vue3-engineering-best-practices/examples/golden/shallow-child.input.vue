<script setup lang="ts">
import { shallowRef, triggerRef } from 'vue'
import Summary from './Summary.vue'

const row = shallowRef({ count: 1 })
function increment() {
  row.value.count++
  triggerRef(row)
}
</script>

<template>
  <button type="button" @click="increment">{{ row.count }}</button>
  <Summary :row="row" />
</template>
