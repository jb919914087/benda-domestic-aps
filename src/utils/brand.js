// 品牌字典（配件 / 配件分类 等查询共用）
// 1：奔达 2：柠檬 3：四轮车 0：不限制
import {getBrand} from "@/utils/auth.js";
import {getBrands} from "@/api/brand.js";
// allBrands 结构：{id, name, logo}，规范化为 {id, name, logo, value, label} 兼容两种用法
const allBrands = (await getBrands()).data.map(b => ({...b, value: b.id, label: b.name}))

const brand = getBrand()
let brands = [
    {value: 999, label: '无权限', id: 999, name: '无权限'},
]
if (brand === "0") {
    brands = allBrands
}
if (brand === "1") {
    brands = allBrands
    brands = brands.filter(b => b.id === 1)
}
if (brand === "2") {
    brands = allBrands
    brands =  brands.filter(b => b.id === 2)
}
if (brand === "3") {
    brands = allBrands
    brands =  brands.filter(b => b.id === 3)
}

export const BRAND_OPTIONS = [
    ...brands
]

// 完整品牌标签映射（用于表格/详情展示，不受当前登录品牌限制）
export const BRAND_MAP = {
    0: '不限制',
    ...Object.fromEntries(allBrands.map(b => [b.id, b.name]))
}

export const getBrandLabel = (v) => BRAND_MAP[v] ?? ''
