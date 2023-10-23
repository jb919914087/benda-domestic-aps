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
        redirect: '/help',
        component: Layout,
        meta: { title: '账户', icon: 'Menu' },
        children: [
            {
                path: 'help',
                name: 'Help',
                component: () => import('../views/Help/index.vue'),
                meta: { title: '帮助中心', icon: 'Help' }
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
