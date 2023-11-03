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
        component: () => import('@/Views/Login/index.vue'),
        hidden: true
    },
    {
        path: '/',
        name: '',
        redirect: '/PartCategory',
        component: Layout,
        meta: {title: '配件管理', icon: 'Menu'},
        children: [
            {
                path: 'PartCategory',
                name: 'PartCategory',
                component: () => import('../views/PartCategory/index.vue'),
                meta: {title: '配件分类', icon: 'Help'}
            }, {
                path: 'Part',
                name: 'Part',
                component: () => import('../views/Part/index.vue'),
                meta: {title: '配件列表', icon: 'Help'}
            }, {
                path: 'help3',
                name: 'Help3',
                component: () => import('../views/Help/index.vue'),
                meta: {title: '配件订单', icon: 'Help'}
            }, {
                path: 'help4',
                name: 'Help4',
                hidden: true,
                component: () => import('../views/Help/index.vue'),
                meta: {title: '订单详情', icon: 'Help'}
            }
        ]
    },
    {
        path: '/',
        name: '',
        redirect: '/Labour',
        component: Layout,
        meta: {title: '售后管理', icon: 'Menu'},
        children: [
            {
                path: 'Labour',
                name: 'Labour',
                component: () => import('../views/Labour/index.vue'),
                meta: {title: '工时配置', icon: 'Help'}
            }, {
                path: 'Sa',
                name: 'Sa',
                component: () => import('../views/Sa/index.vue'),
                meta: {title: '活动管理', icon: 'Help'}
            }, {
                path: 'CreateSa',
                name: 'CreateSa',
                hidden: true,
                component: () => import('../views/Sa/Sa.vue'),
                meta: {title: '添加活动', icon: 'Help'}
            }, {
                path: 'EditeSa',
                name: 'EditeSa',
                hidden: true,
                component: () => import('../views/Sa/Sa.vue'),
                meta: {title: '编辑活动', icon: 'Help'}
            }, {
                path: 'bhelp3',
                name: 'bHelp3',
                component: () => import('../views/Help/index.vue'),
                meta: {title: '索赔订单', icon: 'Help'}
            }, {
                path: 'bhelp3',
                name: 'bHelp3',
                hidden: true,
                component: () => import('../views/Help/index.vue'),
                meta: {title: '订单详情', icon: 'Help'}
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
