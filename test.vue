<template>
  <div>

    <el-select @change="analysischange" v-model="analysiss">
      <el-option
          v-for="item in analysis"
          :key="item.value"
          :label="item.label"
          :value="item.value"
      >
      </el-option> </el-select
    >
  </div>
</template>
<script>
export default {
  data() {
    return {
      analysis: [
        {
          value: "1分析",
          label: "1分析",
        },
        {
          value: "2分析",
          label: "2分析",
        },
        {
          value: "3分析",
          label: "3分析",
        },
      ],
      analysiss: "1分析",
      olval: "", //输入框一开始的数据
    };
  },
  watch: {
    // 监听输入框内容
    analysiss(val, olval) {
      console.log(val, olval, "监听");
      this.olval = olval;
    },
  },
  methods: {
    // 对比分析下拉框
    analysischange(val) {
      this.$confirm("切换分析类型后系统将清空当前分析结果, 是否继续?", "提示", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
      })
          .then(() => {
            this.$message({
              type: "success",
              message: "切换成功!",
            });

          })
          .catch(() => {
            this.$message({
              type: "info",
              message: "已取消切换",
            });
            //将监听到的旧值赋给点击的值
            this.analysiss = this.olval;
          });
      console.log(val, "对比分析下拉框");
    },

  },

  mounted() {

  },
};
</script>

<style scoped>

</style>

