import { ref, watch } from 'vue'

const row = ref({ name: 'a' })
const filter = ref({ q: '' })
watch([row, filter], () => console.log('update'), { deep: 1, flush: 'sync' })
row.value.name = 'b'

const count = ref(0)
watch(count, value => {
  console.log(value)
  if (value === 1) count.value++
}, { once: true, flush: 'sync' })
count.value++
