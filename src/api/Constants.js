import {permissions} from "@/utils/auth";

export const Constants = {}

export const PermissionConstants = {

    /**理赔-更新三包时间*/
    updateWarrantyDate: "service:co:updateWarrantyDate",

    /**理赔-理赔单列表查询*/
    pageQueryCo: "service:co:pageQueryCo",

    /**理赔-审核*/
    coAudit: "service:co:coAudit",

    /**理赔-取消*/
    coCancel: "service:co:coCancel",

    /**理赔-理赔单导出*/
    exportCo: "service:co:exportCo",

    /**理赔-理赔单明细导出*/
    exportCoDetails: "service:co:exportCoDetails",


    /**理赔-单个理赔单明细导出*/
    exportCoDetailByCoId: "service:co:exportCoDetailByCoId",


    /**理赔-签收*/
    coSign: "service:co:coSign",

    /**理赔-理赔单详情*/
    getCoDto: "service:co:getCoDto",

    /**理赔-是否可以提交理赔单据*/
    submitCan: "service:co:submitCan",

    /**理赔-我的理赔单列表查询*/
    pageQueryMyCo: "service:co:pageQueryMyCo",

    /**理赔-车架号查询*/
    pageQueryVin: "service:co:pageQueryVin",

    /**理赔-活动配件查询*/
    pageQuerySaPart: "service:co:pageQuerySaPart",

    /**理赔-提交理赔单据*/
    submitCoDto: "service:co:submitCoDto",

    /**理赔-物流：增加、更新、软删除*/
    updateShipment: "service:co:updateShipment",

    /**理赔-补充门店*/
    updateRepaymentPlan: "service:co:updateRepaymentPlan",

    /**理赔-更新理赔单*/
    updateCo: "service:co:updateCo",

    /**理赔-理赔单列表查询*/
    pageSumCo: "service:co:pageSumCo",

    /**理赔-我的理赔单详情*/
    getMyCoDto: "service:co:getMyCoDto",

    /**理赔-活动工时查询*/
    pageQuerySaLabour: "service:co:pageQuerySaLabour",

    /**工时-工时明细：增加、更新、软删除*/
    updateLabourDetial: "service:labour:updateLabourDetial",

    /**工时-工时明细获取*/
    getLabourDetailList: "service:labour:getLabourDetailList",

    /**工时-工时列表查询*/
    pageQueryLabour: "service:labour:pageQueryLabour",

    /**工时-工时更新：增加、更新、软删除*/
    updateLabour: "service:labour:updateLabour",

    /**配件-配件分类：增加、更新、软删除*/
    updatePartCategory: "accessory:part:updatePartCategory",
    importPartCategory: "accessory:part:importPartCategory",
    exportPartCategory: "accessory:part:exportPartCategory",
   

    /**配件-配件分类列表查询*/
    pageQueryPartCategory: "accessory:part:pageQueryPartCategory",

    /**配件-配件：增加、更新、软删除*/
    updatePart: "accessory:part:updatePart",

    /**配件-配件列表查询*/
    pageQueryPart: "accessory:part:pageQueryPart",

    /**配件-配件打印*/
    printPart: "accessory:part:printPart",

    /** 配件-配件供应商：增加、更新、软删除 */
    updatePartSupplier: "accessory:partSupplier:updatePartSupplier",

    /** 配件-配件故障：增加、更新、软删除 */
    updatePartDault: "accessory:partDault:updatePartDault",

    /**配件-配件单物流单发货列表*/
    getPoShipmentDetails: "accessory:po:getPoShipmentDetails",

    /**配件-配件单发货明细导出*/
    exportPoShipmentDetails: "accessory:po:exportPoShipmentDetails",

    /**配件-配件单数量查询*/
    pageSumPo: "accessory:po:pageSumPo",

    /**配件-我的配件单列表*/
    myPos: "accessory:po:myPos",

    /**配件-发货*/
    poDelivery: "accessory:po:poDelivery",

    /**配件-打印面单*/
    poPrintFaceOrder: "accessory:po:poPrintFaceOrder",

    /**配件-更新物流单号*/
    updatePoShipment: "accessory:po:updatePoShipment",

    /**配件-审核*/
    poAudit: "accessory:po:poAudit",

    /**配件-配件详情获取*/
    getPoDto: "accessory:po:getPoDto",

    /**配件-取消*/
    poCancel: "accessory:po:poCancel",

    /**配件-配件单导出*/
    exportPo: "accessory:po:exportPo",

    /**配件-配件单所有明细导出*/
    exportPoDetails: "accessory:po:exportPoDetails",

    /**配件-配件列表查询*/
    pageQueryPo: "accessory:po:pageQueryPo",

    /**配件-我的配件单物流单发货列表*/
    myPoShipmentDetails: "accessory:po:myPoShipmentDetails",

    /**配件-我的采购单配件打印*/
    printPoPart: "accessory:po:printPart",


    /**活动-工时详情列表查询*/
    pageQueryLabourDetailDtos: "service:sa:pageQueryLabourDetailDtos",

    /**活动-配件详情列表查询*/
    pageQueryPartDtos: "service:sa:pageQueryPartDtos",

    /**活动-活动列表查询*/
    pageQuerySa: "service:sa:pageQuerySa",

    /**活动-活动：增加、更新、软删除*/
    updateSa: "service:sa:updateSa",

    /**活动-活动详情获取*/
    getSaDto: "service:sa:getSaDto",
    /**
     * 配件-采购创建
     */
    poCreate: "accessory:po:poCreate",

    /**
     * 维保强制更新
     */
    updateFourceMo: "mr:mos:updateFourceMo",

}
export const hasPermission = (p) => {
    if (!p || typeof p !== 'string') return false
    const target = p.trim()
    if (!target) return false
    const all = permissions()
    if (!all) return false
    const entries = Array.isArray(all) ? all : (typeof all === 'string' ? [all] : [])
    for (const per of entries) {
        if (typeof per !== 'string') continue
        if (per.trim() === target) return true
        if (per.includes(',')) {
            for (const token of per.split(',')) {
                if (token.trim() === target) return true
            }
        }
    }
    return false
}