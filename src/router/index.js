import {
    createRouter,
    createWebHashHistory
    // createWebHistory
} from 'vue-router'
import Layout from '@/Layout/index.vue'

export const routes = [
    {
        path: '/login',
        name: 'Login',
        meta: {title: '登录', icon: 'Login'},
        component: () => import('@/views/Login/index.vue'),
        hidden: true
    },
    {
        path: '/',
        name: '',
        redirect: '/partCategory',
        component: Layout,
        meta: {title: '配件管理', icon: 'Menu'},
        children: [
            {
                path: 'partCategory',
                name: 'partCategory',
                component: () => import('../views/PartCategory/index.vue'),
                meta: {title: '配件分类', icon: 'Help'}
            }, {
                path: 'part',
                name: 'part',
                component: () => import('../views/Part/index.vue'),
                meta: {title: '配件列表', icon: 'Help'}
            },{
                path: 'partDault',
                name: 'partDault',
                component: () => import('../views/PartDault/index.vue'),
                meta: {title: '配件故障', icon: 'Help'}
            }, {
                path: 'partSupplier',
                name: 'partSupplier',
                component: () => import('../views/PartSupplier/index.vue'),
                meta: {title: '配件供应商', icon: 'Help'}
            }, {
                path: 'po',
                name: 'po',
                component: () => import('../views/Po/index.vue'),
                meta: {title: '配件订单', icon: 'Help'}
            }, {
                path: 'detailPo',
                name: 'detailPo',
                hidden: true,
                component: () => import('../views/Po/Po.vue'),
                meta: {title: '采购单详情', icon: 'Help'}
            }, {
                path: 'poCreate',
                name: 'poCreate',
                hidden: true,
                component: () => import('../views/Po/Order.vue'),
                meta: {title: '创建采购单', icon: 'Help'}
            }
        ]
    },
    {
        path: '/',
        name: '',
        redirect: '/',
        component: Layout,
        meta: {title: '售后管理', icon: 'Menu'},
        children: [
            {
                path: 'labour',
                name: 'labour',
                component: () => import('../views/Labour/index.vue'),
                meta: {title: '工时配置', icon: 'Help'}
            }, {
                path: 'sa',
                name: 'sa',
                component: () => import('../views/Sa/index.vue'),
                meta: {title: '活动管理', icon: 'Help'}
            }, {
                path: 'createSa',
                name: 'createSa',
                hidden: true,
                component: () => import('../views/Sa/Sa.vue'),
                meta: {title: '添加活动', icon: 'Help'}
            }, {
                path: 'editeSa',
                name: 'editeSa',
                hidden: true,
                component: () => import('../views/Sa/Sa.vue'),
                meta: {title: '编辑活动', icon: 'Help'}
            }, {
                path: 'co',
                name: 'co',
                component: () => import('../views/Co/index.vue'),
                meta: {title: '索赔订单', icon: 'Help'}
            }, {
                path: 'detailCo',
                name: 'detailCo',
                hidden: true,
                component: () => import('../views/Co/Co.vue'),
                meta: {title: '订单详情', icon: 'Help'}
            }
        ]
    },
    {
        path: '/',
        name: '',
        redirect: '/',
        component: Layout,
        meta: {title: '维保管理', icon: 'Menu'},
        children: [
            {
                path: 'mrNotify',
                name: 'mrNotify',
                component: () => import('../views/MrNotify/index.vue'),
                meta: {title: '维保提醒', icon: 'Help'}
            }, {
                path: 'mrConfig',
                name: 'mrConfig',
                component: () => import('../views/MrConfig/index.vue'),
                meta: {title: '维保设置', icon: 'Help'}
            }, {
                path: 'mos',
                name: 'mos',
                component: () => import('../views/Mo/index.vue'),
                meta: {title: '维保订单', icon: 'Help'}
            }, {
                path: 'detailMo',
                name: 'detailMo',
                component: () => import('../views/Mo/Mo.vue'),
                hidden: true,
                meta: {title: '维保单详情', icon: 'Help'}
            },{
                path: 'moCreate',
                name: 'moCreate',
                component: () => import('../views/Mo/MoCreate.vue'),
                hidden: true,
                meta: {title: '维保单', icon: 'Help'}
            }
        ]
    } ,
    {
        path: '/',
        name: '',
        redirect: '/',
        component: Layout,
        meta: {title: '系统管理', icon: 'Menu'},
        children: [
            {
                path: 'log',
                name: 'log',
                component: () => import('../views/Log/index.vue'),
                meta: {title: '日志查看', icon: 'Help'}
            }, {
                path: 'sql',
                name: 'sql',
                component: () => import('../views/SQL/index.vue'),
                meta: {title: 'SQL查看', icon: 'Help'}
            }, {
                path: 'json',
                name: 'json',
                component: () => import('../views/JSON/index.vue'),
                meta: {title: 'JSON查看', icon: 'Help'}
            }
        ]
    }

]
const router = createRouter({
    // 内部提供了 history 模式的实现。为了简单起见，我们在这里使用 hash 模式。
    history: createWebHashHistory(),
    // history: createWebHistory(import.meta.env.BASE_URL),
    routes // `routes: routes` 的缩写
})

export default router