import { defineStore } from 'pinia'
export const useAppStore = defineStore('app', {
    state: () => {
        return {
            // 左侧导航展开状态
            isCollapse: false
        }
    },
    actions: {
        setCollapse(status) {
            if (status === undefined) {
                this.isCollapse = !this.isCollapse
            } else {
                this.isCollapse = status
            }
        }
    }
})