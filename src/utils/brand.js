// 品牌字典（配件 / 配件分类 等查询共用）
// 1：奔达 2：柠檬 3：特种车 4：发动机 0：不限制
import {getBrand} from "@/utils/auth.js";
import {getBrands} from "@/api/brand.js";

// 品牌源数据（与后端 /brand/list 返回结构一致：{id, name, logo}）
// 作为同步兜底，保证模块加载即可用，避免顶层 await 触发构建报错
const ALL_BRANDS = [
    {id: 1, name: '奔达', logo: ''},
    {id: 2, name: '柠檬', logo: ''},
    {id: 3, name: '特种车', logo: ''},
    {id: 4, name: '发动机', logo: ''},
]

// 按登录品牌过滤可见品牌列表（未命中时回退全量）
export const filterBrandsByLogin = (list, loginBrand) => {
    if (loginBrand === "1") {
        return list.filter(b => b.id === 1)
    } else if (loginBrand === "2") {
        return list.filter(b => b.id === 2)
    } else if (loginBrand === "3") {
        return list.filter(b => b.id === 3)
    } else if (loginBrand === "4") {
        return list.filter(b => b.id === 4)
    }
    return list
}

const brand = getBrand()

// 按当前登录品牌过滤（无权限 / 未命中时回退到全量）
let brands = filterBrandsByLogin(ALL_BRANDS, brand)

// 下拉选项（live binding，可被后台刷新覆盖）
export let BRAND_OPTIONS = brands

// 完整品牌标签映射（用于表格/详情展示，不受当前登录品牌限制）
export let BRAND_MAP = {
    0: '不限制',
    ...Object.fromEntries(ALL_BRANDS.map(b => [b.id, b.name]))
}

export const getBrandLabel = (v) => BRAND_MAP[v] ?? ''

// 后台从接口刷新真实数据，覆盖静态兜底（不阻塞模块加载，无顶层 await）
getBrands().then(res => {
    const all = (res?.data ?? [])
    if (!all.length) return
    BRAND_MAP = {
        0: '不限制',
        ...Object.fromEntries(all.map(b => [b.id, b.name]))
    }
    BRAND_OPTIONS = filterBrandsByLogin(all, brand)
}).catch(() => {
    // 刷新失败时保留静态兜底
})
