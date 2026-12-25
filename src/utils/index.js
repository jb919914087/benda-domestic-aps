import {login} from "@/api/login";
import {getToken, setToken} from "@/utils/auth";
import {useAppStore} from "@/Stores/App";
import useClipboard from "vue-clipboard3";
import {listAccType} from "@/api/acc";
import {h, ref} from "vue";
import {exportCoDetailByCoId} from "@/api/co";

/**
 * Parse the time to string
 * @param {(Object|string|number)} time
 * @param {string} cFormat
 * @returns {string}
 */
export function parseTime(time, cFormat) {
    if (arguments.length === 0) {
        return null
    }
    const format = cFormat || '{y}-{m}-{d} {h}:{i}:{s}'
    let date
    if (typeof time === 'object') {
        date = time
    } else {
        if ((typeof time === 'string') && (/^[0-9]+$/.test(time))) {
            time = parseInt(time)
        }
        if ((typeof time === 'number') && (time.toString().length === 10)) {
            time = time * 1000
        }
        date = new Date(time)
    }
    const formatObj = {
        y: date.getFullYear(),
        m: date.getMonth() + 1,
        d: date.getDate(),
        h: date.getHours(),
        i: date.getMinutes(),
        s: date.getSeconds(),
        a: date.getDay()
    }
    const time_str = format.replace(/{(y|m|d|h|i|s|a)+}/g, (result, key) => {
        let value = formatObj[key]
        // Note: getDay() returns 0 on Sunday
        if (key === 'a') {
            return ['日', '一', '二', '三', '四', '五', '六'][value]
        }
        if (result.length > 0 && value < 10) {
            value = '0' + value
        }
        return value || 0
    })
    return time_str
}

/**
 * @param {number} time
 * @param {string} option
 * @returns {string}
 */
export function formatTime(time, option) {
    if (('' + time).length === 10) {
        time = parseInt(time) * 1000
    } else {
        time = +time
    }
    const d = new Date(time)
    const now = Date.now()

    const diff = (now - d) / 1000

    if (diff < 30) {
        return '刚刚'
    } else if (diff < 3600) {
        // less 1 hour
        return Math.ceil(diff / 60) + '分钟前'
    } else if (diff < 3600 * 24) {
        return Math.ceil(diff / 3600) + '小时前'
    } else if (diff < 3600 * 24 * 2) {
        return '1天前'
    }
    if (option) {
        return parseTime(time, option)
    } else {
        return (
            d.getMonth() +
            1 +
            '月' +
            d.getDate() +
            '日' +
            d.getHours() +
            '时' +
            d.getMinutes() +
            '分'
        )
    }
}

/**
 * @param {string} url
 * @returns {Object}
 */
export function param2Obj(url) {
    const search = url.split('?')[1]
    if (!search) {
        return {}
    }
    return JSON.parse(
        '{"' +
        decodeURIComponent(search)
            .replace(/"/g, '\\"')
            .replace(/&/g, '","')
            .replace(/=/g, '":"')
            .replace(/\+/g, ' ') +
        '"}'
    )
}

export const getUrlParam = (name) => {
    try {
        return decodeURIComponent((new RegExp('[?|&]' + name + '=' + '([^&;]+?)(&|#|;|$)').exec(location.href) || [''])[1].replace(/\+/g, '%20')) || null
    } catch (e) {
    }
    return null
}

export const getTokenFromUrl = () => {
    let token = getUrlParam("token");
    if (token) {
        const store = useAppStore()
        store.setIndms(true)
        if (token !== getToken() && autologinCount === 0) {
            autologin()
        }
    }
    return token;
};

export const postDMSOpenTab = (dmsUrl, iframeUrl) => {
    iframeUrl += "&token=" + getTokenFromUrl()
    const a = window.location.href
    const param = {
        dmsUrl: dmsUrl,
        iframeUrl: a.substring(0, a.indexOf("#") + 1) + iframeUrl
    }
    parent.postMessage(param, "https://dms.bendamotor.cn");
    parent.postMessage(param, "https://dmstest.bendamotor.cn");
}

const { toClipboard } = useClipboard()
export const copyText = async (Msg) => {
    try {
        await toClipboard(Msg)
        ElMessage.success("复制成功")
        //下面可以设置复制成功的提示框等操作
        //...
    } catch (e) {
        console.error(e)
        ElMessage.error("复制失败,请手工复制")
    }
}


/**
 * 自动登录，适配dms
 */
let autologinCount = 0
export const autologin = () => {
    autologinCount++
    let token = getUrlParam("token");
    if (token) {
        const store = useAppStore()
        store.setIndms(true)
    }

    const url = window.location.href
    setTimeout(async () => {
        const token = getUrlParam("token")
        if (token) {
            const {data} = await login({token: token})
            setToken(data.token)
            localStorage.setItem('userInfo', JSON.stringify(data.userInfo))
            localStorage.setItem('brand', (data.brand))
            localStorage.setItem('loginShop', JSON.stringify(data.shop))
            localStorage.setItem('advisor', JSON.stringify(data.advisor))
            localStorage.setItem('shopIds', JSON.stringify(data.shopIds))
            localStorage.setItem('permissions', JSON.stringify(data.permissions))
            const store = useAppStore()
            store.setIndms(true)
            window.location.href = url

        }
    }, 100)
}


export const parseToThousandth = (num, point = 2, currencyType) => {
    if (!num) return num

    let [sInt, sFloat] = (Number.isInteger(num) ? `${num}` : num.toFixed(point)).split('.')
    sInt = sInt.replace(/\d(?=(\d{3})+$)/g, '$&,')
    let ret = sFloat ? `${sInt}.${sFloat}` : `${sInt}`

    if (ret.indexOf(".") < 0) {
        ret = ret + ".00"
    }
    if (currencyType) {
        if (ret.indexOf("-") >= 0) {
            ret = ret.replaceAll("-", "-" + currencyType)
        } else {
            ret = currencyType + ret
        }
    }
    return ret
}

const accTypes = ref([])
const accTypeMap = {}
setTimeout(async () => {
    accTypes.value = (await listAccType()).data
    for (const o of accTypes.value) {
        accTypeMap[o.id] = o
    }
}, 100)
export const getCurrentType = (accTypeId) => {
    let type = accTypes.value.find(t => t.id === accTypeId)
    return type ? type.currencyType : ""
}
export const parseThousandthWithAccTypeId = (num, accTypeId) => {
    return parseToThousandth(num, 2, getCurrentType(accTypeId))
}


export const exportExcel = (res,fileName) => {
    const link = document.createElement('a')
    // const fileName = '自定义命名的表格名' + new Date().getTime()+'.xlsx';  //返回时间戳
    //  blob(size,type) Blob构造函数，接受两个参数。第一个参数是一个包含实际数据的数组，第二个参数是数据的类型(注：有的需要res.data看后台返回的实际数据参数了)
    let blob = new Blob([res], {type: 'application/vnd.ms-excel'})
    //如果您设置 display:none，将隐藏整个元素，如果您设置 visibility:hidden，元素的内容将不可见，但元素保持原来的位置和大小。
    link.style.display = 'none'
    //URL.createObjectURL() 静态方法会创建一个 DOMString，其中包含一个表示参数中给出的对象的URL。这个 URL 的生命周期和创建它的窗口中的 document 绑定。这个新的URL 对象表示指定的 File 对象或 Blob 对象。该URL可用于指定源 object(blob)的内容。
    link.href = URL.createObjectURL(blob)
    //download="filename" 属性规定被下载的超链接目标。filename规定作为文件名来使用的文本。
    link.download = fileName + ".xls" //下载的文件名  后面必须加.xlsx，否则文件导出打开会提示文损坏之类的....
    //link(a)是一个dom元素（一个标签），向body中插入了一个dom(a)元素。
    document.body.appendChild(link)
    //创建一个a链接 使用a.click()模拟点击
    link.click()
    //removeChild() 方法指定元素的某个指定的子节点。以 Node 对象返回被删除的节点，如果节点不存在则返回 null。
    document.body.removeChild(link)
}


/**
 * 模拟点击下拉框 select 自动选择第一条，回车时可以 自动选中第一条数据，然后在触发 change事件
 * @param e
 */
export const selectHandleInput = (e)=> {
    setTimeout(() => {
        const event = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true });
        e.target.dispatchEvent(event);
    }, 0);
}


const ignoreUrl = [
    "/log",
    "/sql",
    "/class",
    "/getInfo",
    "/getRouters",
    "/system",
    "/dict",
]
import {useRouter} from "vue-router";
const router = useRouter()
export const getDebugId = (conf) => {

    for (const url of ignoreUrl) {
        if (conf.url.indexOf(url) > -1) {
            return null;
        }
    }

    let id = localStorage.getItem("DebugId")
    if (!id || Number.parseInt(id) <= 0) {
        return null
    }

    if (!window.openLog) {
        window.openLog = (url) => {

            window.open("/#/log?keyword="+encodeURIComponent(url), '_blank')


        }
    }

    ElMessage({
        message: h(
            'a',
            {
                style: 'cursor: pointer; text-decoration: underline;',
                onClick: () => window.openLog(conf.url)
            },
            String(conf.url)
        ),
        type: 'info',
        duration: 5 * 1000
    })

    return Number.parseInt(id)

}
