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
        meta: { title: '登录', icon: 'Login'  },
        component: () => import('@/Views/Login/index.vue'),
        hidden: true
    },
    {
        path: '/',
        name: '/',
        redirect: '/order',
        component: Layout,
        meta: { title: '预售', icon: 'Menu' },
        children: [
            {
                path: 'manage',
                name: 'PreManage',
                component: () => import('../views/Manage/index.vue'),
                meta: { title: '预售管理', icon: 'Management' }
            },
            {
                path: 'order',
                name: 'PreOrder',
                component: () => import('../views/Order/index.vue'),
                meta: { title: '预售订单', icon: 'List' }
            },
            {
                path: 'Promote',
                name: 'PromoteOrder',
                component: () => import('../views/Promote/index.vue'),
                meta: { title: '推广订单', icon: 'List' }
            },
            {
                path: 'protocol',
                name: 'PreProtocol',
                component: () => import('../views/Protocol/index.vue'),
                meta: { title: '协议管理', icon: 'Stamp' }
            },
            {
                path: 'drive',
                name: 'Drive',
                component: () => import('../views/Drive/index.vue'),
                meta: { title: '试驾管理', icon: 'Stamp' }
            },
            {
                path: 'advisor',
                name: 'Advisor',
                component: () => import('../views/Advisor/index.vue'),
                meta: { title: '服务顾问', icon: 'Stamp' }
            },
            {
                path: 'help',
                name: 'Help',
                component: () => import('../views/Help/index.vue'),
                meta: { title: '帮助中心', icon: 'Help' }
            }
        ]
    }
    // {
    //     path: '/',
    //     name: '/',
    //     component: Layout,
    //     redirect: '/home',
    //     meta: { title: '首页', icon: 'Odometer'  },
    //     children: [
    //         {
    //             path: 'home',
    //             name: 'Home',
    //             component: () => import('../Views/Home/index.vue'),
    //             meta: { title: '数据总览', icon: 'Histogram'}
    //         }
    //     ]
    // },
    // {
    //     path: '/system',
    //     name: 'System',
    //     component: Layout,
    //     meta: { title: '系统管理', icon: 'Setting' },
    //     children: [
    //         {
    //             path: 'info',
    //             name: 'Info',
    //             component: () => import('../Views/System/info.vue'),
    //             meta: { title: '系统信息', icon: 'Monitor' }
    //         },
    //         {
    //             path: 'contact',
    //             name: 'Contact',
    //             component: () => import('../Views/System/contact.vue'),
    //             meta: { title: '联系我们', icon: 'Phone' }
    //         }
    //     ]
    // }
]
const router = createRouter({
    // 内部提供了 history 模式的实现。为了简单起见，我们在这里使用 hash 模式。
    history: createWebHashHistory(),
    // history: createWebHistory(import.meta.env.BASE_URL),
    routes // `routes: routes` 的缩写
})

export default router
