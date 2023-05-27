<script setup>
import { list } from '@/api/protocol'
import Edit from './Components/editProtocol.vue'
import { ref, reactive, onMounted } from 'vue'
// const searchRef = ref(null)
const searchForm = reactive({})
const typeMap = {
    0: '用户隐私协议',
    1: '锁单协议',
    2: '预售协议',
    3: '定速巡航系统使用说明'
}

const multipleTableRef = ref(null)
const tableData = ref([])
const multipleSelection = ref([])

const EditRef = ref(null)

// const paging = reactive({
//     curPage: 1,
//     pageSize: 10,
//     total: 0
// })

const showDialog = ref(false)

// 列表请求
const getList = async () => {
    // 接口请求
    const { data } = await list({
        ...searchForm
    })
    console.log('列表数据', data)
    tableData.value = data || []
}

// const search = () => {
//     paging.curPage = 1
//     // 发起搜索
//     getList()
// }
// const reset = () => {
//     // 重置表单
//     searchRef.value.resetFields()
//     search()
// }

const selectionChange = (val) => {
    multipleSelection.value = val
}

// 当前页变化
// const currentChange = () => {
//     getList()
// }

// 每页显示条数变化
// const sizeChange = () => {
//     getList()
// }

const operEdit = (row) => {
    EditRef.value.getDetail(row)
}

onMounted(() => {
    getList()
})
</script>
<template>
    <!-- <div class="searchbar">
        <el-form ref="searchRef" :inline="true" :model="searchForm">
            <el-form-item label="名称" prop="name">
                <el-input v-model="searchForm.name" placeholder="请输入" />
            </el-form-item>
            <el-form-item>
                <el-button type="primary" icon="search" @click="search">筛选</el-button>
                <el-button type="primary" icon="RefreshRight" @click="reset">重置</el-button>
            </el-form-item>
        </el-form>
    </div> -->

    <div class="toolbar">
        <el-button type="primary" icon="plus"
            @click="showDialog = true">新增</el-button>
        <!-- <el-button type="primary" icon="Bottom">导入</el-button>
        <el-button type="primary" icon="Top">导出</el-button> -->
        <!-- <el-dropdown @command="handleCommand">
            <el-button>
                批量操作<el-icon class="el-icon--right"><arrow-down /></el-icon>
            </el-button>
            <template #dropdown>
                <el-dropdown-menu>
                    <el-dropdown-item command="del">删除</el-dropdown-item>
                    <el-dropdown-item command="export">导出</el-dropdown-item>
                </el-dropdown-menu>
            </template>
        </el-dropdown> -->
    </div>

    <div class="tablebar">
        <el-table ref="multipleTableRef" :data="tableData" border @selection-change="selectionChange">
            <el-table-column type="selection" width="55" align="center" />
            <el-table-column label="ID" prop="id" />
            <el-table-column label="协议类型">
                <template #default="scope">
                    {{ typeMap[scope.row.type] }}
                </template>
            </el-table-column>
            <el-table-column label="名称" prop="name" />
            <el-table-column label="操作">
                <template #default="scope">
                    <el-button-group size="small">
                        <el-button type="primary" icon="Edit" @click="operEdit(scope.row)">编辑查看</el-button>
                    </el-button-group>
                </template>
            </el-table-column>
        </el-table>
    </div>

    <!-- <div class="paging">
        <el-pagination v-model:current-page="paging.curPage" v-model:page-size="paging.pageSize" background
            :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next, jumper" :total="paging.total"
            @current-change="currentChange" @size-change="sizeChange" />
    </div> -->

<!-- 新增/编辑 -->
<Edit ref="EditRef" v-model:showDialog="showDialog" @refresh="getList" /></template>