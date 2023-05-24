<script setup>
    import { reactive, toRefs, computed } from 'vue'
    import { useRoute, useRouter } from 'vue-router'
    import { useAppStore } from '@/Stores/App'
    const route = useRoute()
    const router = useRouter()
    const state = reactive({
        circleUrl: 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'
    })
    const { circleUrl } = toRefs(state)
    const action = () => {
        const store = useAppStore()
        store.setCollapse()
    }
    const isCollapse = computed(() => useAppStore().isCollapse)
    const handleCommand = (command) => {
        switch (command) {
            case 'logout':
                router.push({
                    name: 'Login'
                })
                break;
            default:
                break;
        }
    }
</script>
<template>
    <el-header>
        <div class="head">
            <div class="head-bread">
                <el-icon size="22px" class="iconClass" :class="{ rotat: isCollapse }" @click="action">
                    <Fold />
                </el-icon>
                <el-breadcrumb separator="/">
                    <el-breadcrumb-item v-for="item in route.matched" :key="item.name" :to="{ path: item.path }">{{ item.meta.title }}</el-breadcrumb-item>
                </el-breadcrumb>
            </div>
            <div>
                <el-dropdown @command="handleCommand">
                    <el-avatar :size="30" :src="circleUrl" />
                    <template #dropdown>
                        <el-dropdown-menu>
<!--                            <el-dropdown-item command="userInfo">用户信息</el-dropdown-item>-->
<!--                            <el-dropdown-item command="shop">门店信息</el-dropdown-item>-->
                            <el-dropdown-item command="logout">退出</el-dropdown-item>
                        </el-dropdown-menu>
                    </template>
                </el-dropdown>
            </div>
        </div>
    </el-header>
</template>
<style lang="less" scoped>
.el-header {
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.12), 0 0 6px rgba(0, 0, 0, 0.04)
}
.head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    height: 100%;
    &-bread {
        display: flex;
        align-items: center;
        .el-breadcrumb {
            margin-left: 15px;
        }
        .iconClass {
            transform: rotate(0deg);
            transition: all .8s;
            cursor: pointer;
        }
        .rotat {
            transform: rotate(180deg);
        }
    }
}
</style>
