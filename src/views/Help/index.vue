<script setup>
import {getByType, list} from '@/api/protocol'

import {onMounted, ref} from 'vue'

const helpRef = ref({})

const get = async () => {
  const help = await getByType(5)
  helpRef.value = help.data.content
}


onMounted(async () => {
  get()
})

</script>
<template>
  <div v-html="helpRef"></div>
</template>