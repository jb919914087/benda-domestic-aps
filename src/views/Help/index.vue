<script setup>
import {onMounted, ref} from 'vue'

const helpRef = ref({})

const get = async () => {

  helpRef.value = "help.data.content"
}


onMounted(async () => {
  get()
})

</script>
<template>
  <div v-html="helpRef"></div>
</template>