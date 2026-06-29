<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  vinDto: {
    type: Object,
    default: () => ({})
  }
})

const emit = defineEmits(['update:modelValue'])

const dialogVisible = ref(false)

watch(() => props.modelValue, (val) => {
  dialogVisible.value = val
})

watch(dialogVisible, (val) => {
  emit('update:modelValue', val)
})
</script>

<template>
  <el-dialog v-model="dialogVisible" title="车辆档案" width="800px" :close-on-click-modal="false">
    <el-form status-icon class="vin-form">
      <el-row>
        <el-col :span="12">
          <el-form-item label="车架号：">{{ vinDto.vin }}</el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="发动机号：">{{ vinDto.engineNo }}</el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="12">
          <el-form-item label="车型名称：">{{ vinDto.motorName }}</el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="车型颜色：">{{ vinDto.motorColor }}</el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="12">
          <el-form-item label="车型状态：">{{ vinDto.motorStatus }}</el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="车主姓名：">{{ vinDto.ownerName }}</el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="12">
          <el-form-item label="车主电话：">{{ vinDto.ownerPhone }}</el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="售出门店：">{{ vinDto.sellingStoreName }}</el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="12">
          <el-form-item label="售出经销商：">{{ vinDto.sellingDistributorName }}</el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="售出时间：">{{
            vinDto.sellingTime ? vinDto.sellingTime.replaceAll('T', ' ') : ''
          }}</el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="12">
          <el-form-item label="三包有效期开始：">{{
            vinDto.warrantyStartDate ? vinDto.warrantyStartDate.replaceAll('T', ' ').replaceAll(" 00:00:00", " ") : ''
          }}</el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="三包有效期结束：">{{
            vinDto.warrantyEndDate ? vinDto.warrantyEndDate.replaceAll('T', ' ').replaceAll(" 00:00:00", " ") : ''
          }}</el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="24">
          <el-form-item label="备注：">{{ vinDto.remarks }}</el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" @click="dialogVisible = false">关闭</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<style lang="less" scoped>
.vin-form {
  padding: 10px 20px;
}

.dialog-footer {
  display: flex;
  justify-content: center;
}
</style>
