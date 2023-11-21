import {defineStore} from 'pinia'

export const useAppStore = defineStore('app', {
    state: () => {
        return {
            // 左侧导航展开状态
            isCollapse: false,
            // 是否在indms中
            indms: false
        }
    },
    actions: {
        setIndms(dms) {
            this.indms = dms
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