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

export const uploadFile2 = async (params, category, listRef) => {
    console.log('params', params)
    const formData = new FormData();
    formData.append('file', params.file);
    formData.append('category', category);
    const {data} = await uploadFile(formData);
    listRef.value.push({url: data, name: '下载预览'})
}

export const removeFile2 = async (file, listRef) => {
    if (!file.url) return
    const list = []
    for (const o of listRef.value) {
        if (o.url !== file.url) {
            list.push(o)
        }
    }
    listRef.value = list
}
export const previewFile2 = async (file) => {
    console.log('previewFile2', file)
    window.open(file.url)
}
