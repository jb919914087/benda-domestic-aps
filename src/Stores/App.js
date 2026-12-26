import {defineStore} from 'pinia'

export const useAppStore = defineStore('app', {
    state: () => {
        return {
            // 左侧导航展开状态
            isCollapse: false,
            // 是否在indms中
            indms: false,
            // 进行中的请求数（request.js 写入，ApsTopProgress 订阅）
            pending: 0,
            // 需要整页锁定的在途请求数（第一批以外页面的旧锁屏语义，ApsRequestShield 订阅）
            shieldPending: 0,
            // 长时间未返回的在途请求数（诊断显示用，不影响锁屏与结算）
            shieldStuck: 0
        }
    },
    actions: {
        setIndms(dms) {
            this.indms = dms
        },
        setPending(n) {
            this.pending = n > 0 ? n : 0
        },
        setShieldPending(n) {
            this.shieldPending = n > 0 ? n : 0
        },
        setShieldStuck(n) {
            this.shieldStuck = n > 0 ? n : 0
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