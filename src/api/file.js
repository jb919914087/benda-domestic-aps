import request from "./request";

export const uploadFile = async (data) => {
    return await request({
        url: "/file/upload",
        method: "post",
        headers: {
            "Content-Type": "multipart/form-data",
        },
        data,
    })
}
export const needSubmitFile = async (uploadRefs) => {
    let need = false
    for (const up of uploadRefs) {
        if (!up.value.uploadFiles) continue
        let needUpload = false
        for (const file of up.value.uploadFiles) {
            if (file.status === "ready") {
                needUpload = true
                break
            }
        }
        if (needUpload) await up.value.submit()
        need ||= needUpload
    }
    if (need) ElMessage.success("请等待上传完毕！")
    return need
}

export const uploadFile2 = async (params, category, listRef) => {
    const formData = new FormData();
    formData.append('file', params.file);
    formData.append('category', category);
    const {data} = await uploadFile(formData);
    listRef.value.push({url: data, name: '下载预览'})
}

export const removeFile2 = (file, listRef) => {
    if (!file.url) return
    const list = []
    for (const o of listRef.value) {
        if (o.url !== file.url) {
            list.push(o)
        }
    }
    listRef.value = list
}
export const previewFile2 = (file) => {
    console.log('previewFile2', file)
    window.open(file.url)
}

export const setImageList = (toListRef, src) => {
    toListRef.value = []
    if (!src) return
    const urls = src.split(',')
    for (const url of urls) {
        toListRef.value.push({url: url, name: '下载预览'})
    }
}
export const getImageList = (imageListRef) => {
    let urls = ""
    for (const d of imageListRef.value) {
        urls += d.url + ","
    }
    if (urls.length === 0) return null
    urls = urls.substring(0, urls.length - 1)
    return urls
}