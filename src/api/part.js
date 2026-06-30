import request from "./request";

export const pageQueryPartCategory = async (params) => {
    return await request({
        url: "/part/pageQueryPartCategory",
        method: "get",
        params,
    })
}
export const exportPartCategory = async (params) => {
    return await request({
        url: "/part/exportPartCategory",
        method: "get",
        params,
        responseType: 'blob'
    })
}

export const importPartCategoryTemplate = async (params) => {
    return await request({
        url: "/part/importPartCategoryTemplate",
        method: "get",
        params,
        responseType: 'blob'
    })
}
 
export const importePartCategory = async (data) => {
    return await request({
        url: "/part/importePartCategory",
        method: "post",
        headers: {
            "Content-Type": "multipart/form-data",
        },
        data,
    })
}

export const updatePartCategory = async (data) => {
    return await request({
        url: "/part/updatePartCategory",
        method: "post",
        data,
    })
}
export const updatePartCategoryDiagram = async (data) => {
    return await request({
        url: "/part/updatePartCategoryDiagram",
        method: "post",
        data,
    })
}

export const pageQueryPart = async (params) => {
    return await request({
        url: "/part/pageQueryPart",
        method: "get",
        params,
    })
}
export const updatePart = async (data) => {
    return await request({
        url: "/part/updatePart",
        method: "post",
        data,
    })
}
export const updateParts = async (data) => {
    return await request({
        url: "/part/updateParts",
        method: "post",
        data,
    })
}
export const updateRelation = async (data) => {
    return await request({
        url: "/part/updateRelation",
        method: "post",
        data,
    })
}
export const updatePartLabours = async (data) => {
    return await request({
        url: "/part/updatePartLabours",
        method: "post",
        data,
    })
}
export const pageQueryPartSupplier = async (params) => {
    return await request({
        url: "/part/pageQueryPartSupplier",
        method: "get",
        params,
    })
}
export const updatePartSupplier = async (data) => {
    return await request({
        url: "/part/updatePartSupplier",
        method: "post",
        data,
    })
}
export const pageQueryPartDault = async (params) => {
    return await request({
        url: "/part/pageQueryPartDault",
        method: "get",
        params,
    })
}
export const updatePartDault = async (data) => {
    return await request({
        url: "/part/updatePartDault",
        method: "post",
        data,
    })
}
