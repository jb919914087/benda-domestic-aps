<script>
import {nextTick, reactive, ref} from 'vue'
import {hasPermission, PermissionConstants} from "@/api/Constants";
import {updatePartCategory, updatePartCategoryDiagram} from "@/api/part";
import {setImageList} from "@/api/file";

export default {
  props: ['showDialog'],
  emits: ['update:showDialog', 'refresh'],
  setup(props, {emit}) {
    const ruleFormRef = ref(null)
    const ruleForm = ref({list: []})
    const rules = reactive({
      num: [
        {required: true, message: '请输入序号', trigger: 'blur'},
        {
          required: false,
          pattern: /(^\d+$)/,
          message: '数量格式有误',
          trigger: 'blur'
        }
      ],
    })
    const addCount = ref(1)

    const has = (c) => hasPermission(c)
    const p = PermissionConstants
    const diagramImageList = ref([])
    const diagramImageIndex = ref(0)
    const category = ref()
    const initData = (data) => {
      addCount.value = 1
      nextTick(() => {
        resetForm(ruleFormRef.value)
        if (!data.diagramImageList) {
          ElMessage.error("请设置图解图")
          return
        }
        category.value = data
        ruleForm.value = {list: data.list}
        setImageList(diagramImageList, data.diagramImageList)
      })
    }

    const submitForm = async (formEl) => {
      if (!formEl) return
      formEl.validate(async (valid) => {
        if (valid) {
          console.log(ruleForm.value.list)
          const {message} = await updatePartCategoryDiagram(JSON.stringify(ruleForm.value.list))
          ElMessage.success(message)
          handleClose()
          emit('refresh')
        }
      })

    }

    const resetForm = (formEl) => {
      if (!formEl) return
      formEl.resetFields()
    }

    // 关闭
    const handleClose = () => {
      ruleForm.value = {list: []}
      category.value = {}
      setImageList(diagramImageList, null)
      resetForm(ruleFormRef.value)
      emit('update:showDialog', false)
    }

    const addDiagram = () => {
      for (let i = 0; i < addCount.value; i++) {
        let num = 1
        if (ruleForm.value.list.length > 0) {
          num = Number.parseInt(ruleForm.value.list[ruleForm.value.list.length - 1].num) + 1
        }
        ruleForm.value.list.push({
          categoryId: category.value.id,
          index: diagramImageIndex.value,
          num: num++,
          left: 100,
          top: 100,
        })
      }
    }

    const delDiagram = (item) => {
      item.deleted = true;
    }
    const restDiagram = (item) => {
      item.deleted = false;
    }
    const locateDiagram = (item) => {
      item.select = !item.select;
    }

    const mousedown = (event, target) => {
      if (event.target.localName !== "div") {
        return
      }
      //记录按下鼠标的时候鼠标指针到页面的距离
      let startX = event.pageX;
      let startY = event.pageY;
      let img = event.target;
      //引入信号量
      let x = img.style.left ? img.style.left.substring(0, img.style.left.length - 2) : 0;
      let y = img.style.top ? img.style.top.substring(0, img.style.top.length - 2) : 0;
      let deltaX = 0, deltaY = 0;
      //按下鼠标的时候
      document.onmousemove = function (event) {

        // console.log(x, startX, event.pageX, (event.pageX - startX))

        //计算当前鼠标的位置和按下鼠标的时候的变化量！
        deltaX = event.pageX - startX;
        deltaY = event.pageY - startY;
        //验收，保证元素在容器内
        // if (deltaX > 400 - x) {
        //   deltaX = 400 - x;
        // } else if (deltaX < -x) {
        //   deltaX = -x;
        // }
        // if (deltaY > 400 - y) {
        //   deltaY = 400 - y;
        // } else if (deltaY < -y) {
        //   deltaY = -y;
        // }
        //让left值变化，就是信号量与变化量的代数和
        img.style.left = (Number.parseInt(x) + deltaX) + "px";
        img.style.top = (Number.parseInt(y) + deltaY) + "px";
        console.log(' img.style.left', img.style.left)

        target.left = (Number.parseInt(x) + deltaX);
        target.top = (Number.parseInt(y) + deltaY);
        console.log('target.left', target.left)
        return false;
      }
      return false;
    }

    const mouseup = () => {
      //鼠标指针抬起的时候做的事情
      document.onmouseup = function () {
        //这里是重点：当鼠标抬起的时候，要设置新的信号量值！
        // x = x + deltaX;
        // y = y + deltaY;
        //为了防止bug，用户在空白区域点击，我们一次拖拽完成之后，让变化量恢复为0
        // deltaX = 0;
        // deltaY = 0;
        //剥夺监听
        document.onmousemove = null;
      }
    }

    return {
      has, p,

      addCount,

      addDiagram,
      delDiagram,
      restDiagram,
      locateDiagram,
      diagramImageList,
      diagramImageIndex,

      mousedown,
      mouseup,

      initData,
      handleClose,
      ruleFormRef,
      ruleForm,
      submitForm,
      resetForm,
      rules
    }
  },
}
</script>
<template>
  <el-dialog
             :model-value="showDialog"
             @update:modelValue="$emit('update:showDialog', $event)"
             :title="ruleForm.id ? '编辑图解':'编辑图解'"
             :before-close="handleClose"
             :fullscreen="true"
             :closeOnClickModal="false">

    <el-button-group>
      <el-button v-for="( img , index ) in diagramImageList" :type="diagramImageIndex === index ?'primary':''" @click="diagramImageIndex = index">
        第{{ index + 1 }}个图解图
      </el-button>
    </el-button-group>

    <div class="elForm">
      <div class="diagram">
        <img class="diagramImage" :src="diagramImageList && diagramImageList[diagramImageIndex] ? diagramImageList[diagramImageIndex].url:''" onmousedown="return false;" onmouseup="return false;">
        <blockquote v-for="item in ruleForm.list">
          <div class="markImage"
               :class="item.deleted?'deleted':(item.select?'select':'')"
               @mousedown="mousedown($event,item)" @mouseup="mouseup"
               :style="{left:item.left+'px',top:item.top+'px'}"
               v-if="item.index === diagramImageIndex"
          >
          <span onmousedown="return false;" onmouseup="return false;">
          {{ item.num }}
          </span>
          </div>
        </blockquote>
      </div>
      <div>
        <el-input v-model="addCount" title="数量" style="margin-left: 10px;width: 100px;"/>
        <el-button icon="Plus" @click="addDiagram()" title="添加" style="margin-left: 10px"></el-button>
      </div>
      <el-form ref="ruleFormRef" :model="ruleForm" :rules="rules" status-icon>
        <div v-for="(item, index) in  ruleForm.list">
          <el-form-item label="" :prop="`list[${index}].num`" :rules='rules.num' v-if="item.index === diagramImageIndex">
            &nbsp;&nbsp;&nbsp;&nbsp;
            <el-input v-model="item.num" title="序号"/>
            &nbsp;&nbsp;
            <span style="width: 80px">{{ item.left + "," + item.top }}</span>
            &nbsp;&nbsp;
            <el-button icon="aim" @click="locateDiagram(item)" title="定位"></el-button>
            &nbsp;&nbsp;
            <el-button icon="Delete" @click="delDiagram(item)" title="删除" v-if="!item.deleted"></el-button>
            <el-button icon="RefreshLeft" @click="restDiagram(item)" title="恢复" v-if="item.deleted"></el-button>
          </el-form-item>
        </div>
      </el-form>
    </div>
    <template #footer>
            <span class="dialog-footer" v-if="has(p.updatePartCategory)">
                <el-button icon="RefreshRight" @click="handleClose()">关闭</el-button>
                <el-button type="primary" icon="Position" @click="submitForm(ruleFormRef)">提交</el-button>
            </span>
    </template>
  </el-dialog>
</template>
<style lang="less" scoped>
.el-button-group {
  margin: 0px 30px 5px 30px;
}

.elForm {
  padding: 0px 30px;
  display: flex;
  align-items: center;

}

.el-form {
  height: 650px;
  width: 500px;
  overflow: auto;
  border: rgba(101, 88, 88) solid 1px;
  border-radius: 5px;
  margin-left: 10px;
  padding: 5px;
}

.el-input {
  width: 100px;
}

.diagram {
  width: 100%;
  height: 650px;
  overflow: auto;
  position: relative;
  border: rgba(101, 88, 88) solid 1px;
  border-radius: 5px;
  padding: 5px;
}


.markImage {
  width: 50px;
  height: 50px;
  border-radius: 50px;
  border: rgba(234, 54, 54, 0) solid 5px;
  background-color: rgba(234, 54, 54, 0.5);
  position: absolute;
  left: 0;
  top: 0;
  font-size: 1.3em;
  font-weight: 800;
  color: rgb(33, 140, 5);
}

.markImage > span {
  display: inline-block;
  position: relative;
  width: 100px;
  left: -100px;
  text-align: right;
}

.select {
  border: #ff0000 solid 5px;
}

.deleted {
  border: #0051ff solid 5px;
}

</style>