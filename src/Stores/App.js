import {defineStore} from 'pinia'

export const useAppStore = defineStore('app', {
    state: () => {
        return {
            // 左侧导航展开状态
            isCollapse: false,
            // 是否在indms中
            indms: false,
            // 进行中的请求数（request.js 写入，ApsTopProgress 订阅）
            pending: 0
        }
    },
    actions: {
        setIndms(dms) {
            this.indms = dms
        },
        setPending(n) {
            this.pending = n > 0 ? n : 0
        },
        setCollapse(status) {
            if (status === undefined) {
                this.isCollapse = !this.isCollapse
            } else {
                this.isCollapse = status
            }
        }
    }
})