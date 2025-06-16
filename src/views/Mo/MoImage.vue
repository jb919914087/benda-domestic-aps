<script setup>
import {hasPermission, PermissionConstants} from '@/api/Constants'
import {nextTick, ref} from 'vue';
import {useRouter} from "vue-router";


const router = useRouter()

const has = (c) => hasPermission(c)
const p = PermissionConstants
const tableData = ref([])
const picList = ref([])
const showViewer = ref(false)
const showDialog = ref(false)
const video = ref({})
const videoPlayer = ref({})


const setTableData = (data) => {
  if(data === undefined || data === null || data.length === 0) return
  tableData.value = []
  for (const d of data) {
    tableData.value.push(d)
  }
}

const show = (url) => {
  // window.open(url, '_blank')
  showViewer.value = true
  picList.value = []
  picList.value.push(url)
  for (const d of tableData.value) {
    if (d.url !== url) {
      picList.value.push(d.url)
    }
  }
}
const showVideo = (obj) => {
  video.value = obj
  showDialog.value = true
  nextTick(() => {
    videoPlayer.value.play()
  })
}
const closeVideo = () => {
  videoPlayer.value.pause()
  showDialog.value = false
  video.value = {}
}


defineExpose({
  setTableData
});

</script>
<template>
  <el-row>
    <el-col
        v-for="(o,index) in tableData"
        :key="o"
        :span="4"
        :offset="index > 0 ? 1 : 0"
    >
      <el-card>
        <img v-if="o.url.includes('.jpg') || o.url.includes('.png')" :src="o.url" class="image" :body-style="{ padding: '0px'}" @click="show(o.url)"/>
        <video v-else :auto-play="false" :src="o.url" class="image" @click="showVideo(o)"></video>
        <div style="padding: 14px">{{ o.name }}</div>
      </el-card>
    </el-col>
  </el-row>
  <el-image-viewer v-if="showViewer" @close=" showViewer = false " :url-list="picList"/>


  <el-dialog    :model-value="showDialog"
             @update:modelValue="$emit('update:showDialog', $event)" :title="video.name" width="800px"
             :before-close="closeVideo"
             :fullscreen="false"
             :closeOnClickModal="false">
    <div style="display: flex;justify-content: center;width: 100%">
      <video ref="videoPlayer" :src="video.url" style="margin: auto;  height: 100%;object-fit: cover;"></video>
    </div>
  </el-dialog>

</template>
<style>


.image {
  width: 100%;
  display: block;
}
</style>