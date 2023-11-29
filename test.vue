<template>
  <div style="width: 500px">
    <el-form
        :model="ruleForm"
        :rules="rules"
        label-width="100px"
        ref="ruleForm"
    >
      <el-form-item label="书籍推荐" prop="bookRecList">
        <div style="display: flex; margin-bottom: 10px">
          <el-button type="primary" @click="ruleForm.bookRecList.push('')">添加书籍</el-button>
        </div>
      </el-form-item>
      <div v-for="(item, index) in ruleForm.bookRecList" :key="index">
        <!-- rules也可以直接赋值规则, 如：
          :rules="[
            { required: true, message: '书籍名称不能为空', trigger: 'change' },
            { min: 1, max: 10, message: '长度在 1 到 10 个字符', trigger: 'change'}
            ]"
         -->

        <el-form-item :prop="`bookRecList[${index}]`" :rules="rules.book">
          <el-input
              placeholder="请输入内容"
              v-model="ruleForm.bookRecList[index]"
          >
            <span slot="suffix"> {{ item.length }}/10 </span>
          </el-input>
        </el-form-item>


        <el-form-item   v-for='(item,index) in dailyUseRecordForm.details' :label=" '食材'+(index+1) "  :key="index">
          <el-form-item label='名称' :prop="`details[${index}].foodName`" :rules='dailyUseRecordRules.foodName'>
            <el-input v-model="item.foodName" autocomplete="off" style="width:130px;" :placeholder=dailyUseRecordMessage.name :disabled="true">	 </el-input>
            <el-button  icon="el-icon-search" @click='searchDialogOpen(index)'></el-button>
          </el-form-item>
          <el-form-item label='规格'>
            <el-input   v-model="item.spec  :placeholder=dailyUseRecordMessage.spec  :disabled="true"></el-input >
          </el-form-item>
          <el-form-item label='数量' :prop="`details[${index}].num`" :rules='dailyUseRecordRules.num'>
            <el-input v-model="item.num" autocomplete="off" style="width:130px;" :placeholder=dailyUseRecordMessage.num clearable></el-input>
          </el-form-item>
          <el-form-item label='单价' :prop="`details[${index}].price`" :rules='dailyUseRecordRules.price'>
            <el-input v-model="item.price" autocomplete="off" style="width:130px;" :placeholder=dailyUseRecordMessage.price clearable></el-input>
            <span>元</span><span  v-show="item.spec === '' ? false : true" >/{{item.spec}}</span>
          </el-form-item>
          <el-form-item style="display:inline-block;">
            <el-button icon='el-icon-delete' @click="delFoodDetail(index)"></el-button>
          </el-form-item>
          <el-form-item style="display:inline-block;" v-if="index === Number(dailyUseRecordForm.details.length)-1">
            <el-button icon='el-icon-plus' @click="addFoodDetail"></el-button>
          </el-form-item>
        </el-form-item>


      </div>
    </el-form>
  </div>
</template>

<script>
export default {
  data() {


    const validBookRecList = (rule, value, callback) => {
      if (value.length < 1) {
        callback(new Error("至少推荐一个书籍"));
      } else {
        callback();
      }
    };
    const validBook = (rule, value, callback) => {
      console.log(rule);
      if (value === "" || value === null) {
        callback(new Error("请输入书籍名称"));
      } else {
        if (value.length > 10) {
          callback(new Error("书籍名称长度不超过10"));
        }
        callback();
      }
    };
    return {
      dailyUseRecordRules:{//台账信息表单验证规则
        gysName:[
          { required: true, message: '请输入供应商名称', trigger: 'blur' },
          { min: 2, max: 10, message: '长度在 2 到 10 个字符', trigger: 'blur' },

        ],
        date: [
          { required: true, message: '请选择日期', trigger: 'blur' },
          // { type: 'date', required: true, message: '请选择日期', trigger: 'change' }
        ],
        foodName:[//食材名称
          { required: true, message: '请选择食材', trigger: 'blur' },
          { min: 2, max: 10, message: '长度在 2 到 10 个字符', trigger: 'change' },
        ],
        num:[
          { required: true, message: '请输入数量', trigger: 'blur' },
          {
            required: false,
            pattern: /(^[1-9]\d*$)/,
            message: '数量格式有误',
            trigger: 'blur'
          }
        ],
        price:[
          { required: true, message: '请输入价格', trigger: 'blur' },
          {
            required: false,
            pattern: /(^[1-9]\d*(\.\d{1,2})?$)|(^0(\.\d{1,2})?$)/,
            message: '价格格式有误',
            trigger: 'blur'
          }
        ]
      },


      ruleForm: {
        bookRecList: [""],
      },
      rules: {
        bookRecList: { validator: validBookRecList, trigger: "change" },
        book: { validator: validBook, trigger: "change" },
      },
    };
  },
};
</script>

