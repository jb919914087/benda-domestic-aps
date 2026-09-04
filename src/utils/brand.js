// 品牌字典（配件 / 配件分类 等查询共用）
// 1：奔达 2：柠檬 3：四轮车 0：不限制
import {getBrand} from "@/utils/auth.js";

const brand = getBrand()

let brands = [
    {value: 999, label: '无权限'},
]
if (brand === "0") {
    brands = [
        {value: 1, label: '奔达'},
        {value: 2, label: '柠檬'},
        {value: 3, label: '四轮车'},
        {value: 0, label: '不限制'},
    ]
}
if (brand === "1") {
    brands = [{value: 1, label: '奔达'}]
}
if (brand === "2") {
    brands = [{value: 2, label: '柠檬'}]
}
if (brand === "3") {
    brands = [{value: 3, label: '四轮车'}]
}

export const BRAND_OPTIONS = [
    ...brands
]

// 完整品牌标签映射（用于表格/详情展示，不受当前登录品牌限制）
export const BRAND_MAP = {
    0: '不限制',
    1: '奔达',
    2: '柠檬',
    3: '四轮车',
}

export const getBrandLabel = (v) => BRAND_MAP[v] ?? ''
